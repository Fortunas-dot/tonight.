import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import * as ScreenCapture from 'expo-screen-capture';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { BricolageGrotesque_500Medium, BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { C } from './src/theme';
import { IDEAS } from './src/data';
import { TabBar } from './src/ui';
import * as api from './src/backend';
import { applyNewestUpdate } from './src/version';
import { setErrorScreen } from './src/errorLog';

import { Account, Basics, Boundaries, Code, Discretion, Photos, Preview, Verify, Welcome } from './src/screens/Onboarding';
import { Badges, Chat, Chats, CodeView, GuideView, Ideas, Match, Me, Plan, Support, Likes } from './src/screens/Main';
import { Compose, GroupView, Lounge, PostView } from './src/screens/Lounge';
import { EditProfile } from './src/screens/ProfileFields';
import { DEFAULT_FILTERS } from './src/screens/DiscoverFilters';
import { Privacy, Settings } from './src/screens/Settings';
import { Moderation, Suspended } from './src/screens/Moderation';
import { UnderReview } from './src/screens/Review';
import { EmailSignIn, KeepWithEmail } from './src/screens/EmailAuth';
import { LockGate } from './src/screens/Lock';
import { Intro } from './src/screens/Intro';
import { IntroFilm } from './src/screens/IntroFilm';
import { FakeCall } from './src/screens/FakeCall';
import { DiscoverPage, ProfilePage } from './src/screens/DiscoverPage';
import { onNotificationTap, registerForPush } from './src/notifications';
import { appleToken, lastAppleCode } from './src/appleAuth';

// Profiles, photos and chats come out blank in screenshots (promised in the store listing).
const BLOCK_SCREENSHOTS = true;
// The brand film at the start of onboarding. Off for now (Dec 2026); set to true to bring it back.
const SHOW_INTRO_FILM = false;

SplashScreen.preventAutoHideAsync().catch(() => {});

const STORE = 'tonight.v1';
// 'account' (save it with Apple or email) comes right after the Code, so nobody ends up with an account they can't sign back into.
const FLOW = ['welcome', 'code', 'account', 'basics', 'photos', 'boundaries', 'verify', 'discretion', 'preview'];

export default function App() {
  const [fontsLoaded] = useFonts({
    BricolageGrotesque_500Medium,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [onboarded, setOnboarded] = useState(false);
  const [profile, setProfile] = useState({});
  const [tab, setTab] = useState('discover');
  const [stack, setStack] = useState([]);
  const [chats, setChats] = useState([]);
  const [ideas, setIdeas] = useState(IDEAS);
  const [online, setOnline] = useState(false);
  const [banned, setBanned] = useState(false);
  // Membership: null until known; the app opens up once a moderator accepts the application.
  const [review, setReview] = useState(null);
  const [reviewEdit, setReviewEdit] = useState(false);
  const [emailLogin, setEmailLogin] = useState(false);
  // Links from Tonight's emails (tonight://auth…): confirm an email or sign in. A screen waiting for one
  // (EmailAuth) moves on by itself; a link that opened the app cold signs in and brings the profile back.
  const linkState = useRef({ onboarded: false, waiting: false });
  const [deck, setDeck] = useState([]);
  const [likesYou, setLikesYou] = useState([]);
  const [feedKey, setFeedKey] = useState(0); // bump to reload the Lounge feed
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [intro, setIntro] = useState(true); // opening animation, once per launch
  const endIntro = useCallback(() => setIntro(false), []);
  // The brand film is the first step of onboarding: it plays (after the opening animation) whenever someone
  // starts onboarding, including "Restart onboarding". It never plays for someone who is already in.
  const [film, setFilm] = useState(SHOW_INTRO_FILM);
  const endFilm = useCallback(() => setFilm(false), []);
  const [ringing, setRinging] = useState(false); // the fake incoming call

  // Get a new OTA update in right away (restarts the app once when there is one).
  useEffect(() => {
    applyNewestUpdate();
  }, []);

  // Restore saved progress once.
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(STORE)
      .then((raw) => {
        if (!alive) return;
        if (raw) {
          const saved = JSON.parse(raw);
          setProfile(saved.profile || {});
          setOnboarded(!!saved.onboarded);
          if (saved.filters) setFilters({ ...DEFAULT_FILTERS, ...saved.filters });
        }
        setReady(true);
        // Backend: sign in, and restore the profile from Supabase if this device has none.
        api.ensureSession().then(async (id) => {
          if (!alive || !id) return;
          if (!raw) {
            const remote = await api.loadMyProfile();
            if (alive && remote?.onboarded) {
              setProfile(remote.profile);
              setOnboarded(true);
            }
          }
          // Swap expired photo links (they last a day) for fresh ones.
          if (raw) {
            const fresh = await api.refreshMyPhotos(JSON.parse(raw).profile || {});
            if (alive && fresh) setProfile((q) => ({ ...q, ...fresh }));
          }
          if (alive) setOnline(true);
        });
      })
      .catch(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORE, JSON.stringify({ profile, onboarded, filters })).catch(() => {});
  }, [ready, profile, onboarded, filters]);

  // Save the profile to Supabase a moment after it changes (uploads new photos too).
  useEffect(() => {
    if (!online || !profile.name) return;
    const t = setTimeout(async () => {
      const uploaded = await api.saveProfile(profile, onboarded);
      if (JSON.stringify(uploaded) !== JSON.stringify(profile.uploaded || {})) setProfile((p) => ({ ...p, uploaded }));
    }, 800);
    return () => clearTimeout(t);
  }, [online, profile, onboarded]);

  // Real people, matches and ideas once signed in and onboarded.
  // Red badges on the tab bar: chats with something unread, and new Lounge replies since you last looked.
  const unreadChats = chats.filter((c) => {
    if (!c.real) return false;
    const last = c.messages[c.messages.length - 1];
    if (!last) return !c.myRead; // a new match you haven't opened yet
    return !last.me && (!c.myRead || (last.at && Date.parse(last.at) > Date.parse(c.myRead)));
  }).length;
  const [loungeActivity, setLoungeActivity] = useState([]);
  const [loungeSeen, setLoungeSeen] = useState(null);
  const loungeNew = loungeSeen === null ? 0 : loungeActivity.filter((a) => Date.parse(a.createdAt) > Date.parse(loungeSeen)).length;
  useEffect(() => {
    AsyncStorage.getItem('tonight.loungeSeen')
      .then((v) => setLoungeSeen(v || '1970-01-01T00:00:00Z'))
      .catch(() => setLoungeSeen('1970-01-01T00:00:00Z'));
  }, []);
  // Opening the Lounge counts as seeing its new replies.
  useEffect(() => {
    if (tab !== 'lounge' || !loungeActivity.length) return;
    const newest = loungeActivity.reduce((m, a) => (!m || Date.parse(a.createdAt) > Date.parse(m) ? a.createdAt : m), '');
    if (newest && (!loungeSeen || Date.parse(newest) > Date.parse(loungeSeen))) {
      AsyncStorage.setItem('tonight.loungeSeen', newest).catch(() => {});
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoungeSeen(newest);
    }
  }, [tab, loungeActivity, loungeSeen]);
  // An open chat is read: keep the badge in step while you're in it.
  const openChatId = stack.length && stack[stack.length - 1].name === 'chat' ? stack[stack.length - 1].params?.id : null;
  // The screen that's open goes along with any error the app logs (dashboard › Errors).
  const topScreen = stack.length ? stack[stack.length - 1].name : null;
  useEffect(() => {
    setErrorScreen(!onboarded ? `onboarding ${step}` : topScreen ? `${tab} › ${topScreen}` : tab);
  }, [onboarded, step, tab, topScreen]);
  const openChatObj = openChatId ? chats.find((c) => c.id === openChatId) : null;
  const openChatCount = openChatObj ? openChatObj.messages.length : 0;
  useEffect(() => {
    if (!openChatObj?.real) return;
    const nowIso = new Date().toISOString();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChats((cs) => cs.map((c) => (c.id === openChatId ? { ...c, myRead: nowIso } : c)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openChatId, openChatCount]);

  const refresh = useCallback(async () => {
    const [d, l, c, i, a] = await Promise.all([api.loadDeck(profile), api.loadLikesYou(profile), api.loadChats(profile), api.loadIdeas(), api.loungeActivity()]);
    setLoungeActivity(a || []);
    setDeck(d);
    setLikesYou(l);
    setChats(c);
    if (i) setIdeas([...i, ...IDEAS]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.boundaries]);

  // Push notifications: ask once signed in and onboarded; a tap opens the right tab.
  useEffect(() => {
    if (!online || !onboarded) return undefined;
    registerForPush();
    return onNotificationTap((data) => {
      setStack([]);
      if (data.kind === 'review') api.myReview().then((r) => r && setReview(r));
      if (data.kind === 'support') {
        setTab('me');
        setStack([{ name: 'support' }]);
      } else if (data.kind === 'moderation') {
        setTab('me');
        setStack([{ name: 'moderation' }]);
      } else if (data.kind === 'likes') setTab('likes');
      else if (data.kind === 'lounge') setTab('lounge');
      else setTab('chats');
    });
  }, [online, onboarded]);

  // Presence for the team's dashboard: once on start, on coming back to the app, and every minute while it's open.
  useEffect(() => {
    if (!online) return undefined;
    api.ping();
    const timer = setInterval(() => AppState.currentState === 'active' && api.ping(), 60000);
    const sub = AppState.addEventListener('change', (state) => state === 'active' && api.ping());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [online]);

  useEffect(() => {
    if (!online) return;
    let alive = true;
    api.amIBanned().then((b) => alive && setBanned(b));
    return () => {
      alive = false;
    };
  }, [online]);

  useEffect(() => {
    linkState.current = { onboarded, waiting: emailLogin };
  }, [onboarded, emailLogin]);
  useEffect(() => {
    if (!online) return;
    const handle = async (url, cold) => {
      const r = await api.handleAuthLink(url);
      if (!r) return;
      if (r.error) Alert.alert('That link didn’t work', 'It may have expired. Ask for a new email and try again.');
      else if (cold && !linkState.current.onboarded && !linkState.current.waiting) {
        const remote = await api.loadMyProfile();
        if (remote?.onboarded) {
          setProfile(remote.profile);
          setOnboarded(true);
          setStep(0);
          setTab('discover');
        }
      }
    };
    Linking.getInitialURL()
      .then((u) => u && handle(u, true))
      .catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => handle(url, false));
    return () => sub.remove();
  }, [online]);

  // Membership status: on start, every minute while waiting, and when a decision notification comes in.
  const checkReview = useCallback(() => {
    api.myReview().then((r) => r && setReview(r));
  }, []);
  useEffect(() => {
    if (!online || !onboarded) return;
    checkReview();
    if (review && review.status === 'approved') return;
    const t = setInterval(checkReview, 60000);
    return () => clearInterval(t);
  }, [online, onboarded, review, checkReview]);

  useEffect(() => {
    if (!online || !onboarded) return;
    // refresh() only sets state after its network calls resolve.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    return api.subscribe({
      onMessage: (matchId, msg) => setChats((cs) => cs.map((c) => (c.matchId === matchId && !c.messages.some((m) => m.id === msg.id) ? { ...c, messages: [...c.messages, msg] } : c))),
      onMatch: () => refresh(),
      onComment: () => api.loungeActivity().then((a) => setLoungeActivity(a || [])),
      onPlan: (matchId, plan) => setChats((cs) => cs.map((c) => (c.matchId === matchId ? { ...c, plan } : c))),
      onState: (matchId, st) => setChats((cs) => cs.map((c) => (c.matchId === matchId ? { ...c, theirRead: st.readAt || c.theirRead, theirTyping: st.typingAt || c.theirTyping } : c))),
    });
  }, [online, onboarded, refresh]);

  // Back from the background: the phone may have dropped the live connection, so catch up on messages,
  // matches, likes and Lounge replies that came in meanwhile (they used to wait for the next app start).
  useEffect(() => {
    if (!online || !onboarded || Platform.OS === 'web') return undefined;
    let last = Date.now();
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || Date.now() - last < 15000) return;
      last = Date.now();
      refresh();
      checkReview();
    });
    return () => sub.remove();
  }, [online, onboarded, refresh, checkReview]);

  // Discretion: block screenshots / recordings and blur the app switcher preview.
  // Screenshots are allowed while testing; set BLOCK_SCREENSHOTS to true again before launch.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (BLOCK_SCREENSHOTS) {
      ScreenCapture.preventScreenCaptureAsync('tonight').catch(() => {});
      ScreenCapture.enableAppSwitcherProtectionAsync(0.6).catch(() => {});
    } else {
      ScreenCapture.allowScreenCaptureAsync('tonight').catch(() => {});
      ScreenCapture.disableAppSwitcherProtectionAsync().catch(() => {});
    }
  }, []);

  const onLayout = useCallback(() => {
    if (fontsLoaded && ready) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, ready]);

  if (!fontsLoaded || !ready) return null;
  if (banned) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Suspended />
      </SafeAreaProvider>
    );
  }
  if (onboarded && review && review.status !== 'approved') {
    return (
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: C.bg }} onLayout={onLayout}>
          <StatusBar style="light" />
          {reviewEdit ? (
            <EditProfile profile={profile} setProfile={setProfile} onBack={() => setReviewEdit(false)} />
          ) : (
            <UnderReview
              profile={profile}
              status={review.status}
              note={review.note}
              onEdit={() => setReviewEdit(true)}
              onRefresh={checkReview}
              onReapply={async () => {
                if (await api.reapply()) setReview({ status: 'pending', note: null });
              }}
            />
          )}
        </View>
      </SafeAreaProvider>
    );
  }

  const push = (name, params) => setStack((s) => [...s, { name, params }]);
  const pop = () => setStack((s) => s.slice(0, -1));
  const replaceTop = (name, params) => setStack((s) => [...s.slice(0, -1), { name, params }]);

  // Make or change the plan for a chat: saved for both of you, and announced in the chat.
  const savePlan = async (id, place, time) => {
    const chat = chats.find((c) => c.id === id);
    if (!chat) return false;
    if (chat.real && !(await api.savePlan(chat.matchId, place, time))) return false;
    const changed = !!chat.plan;
    setChats((cs) => cs.map((c) => (c.id === id ? { ...c, plan: { place, time } } : c)));
    sendMessage(id, { me: true, text: `${changed ? 'New plan' : 'Plan'}: ${place} at ${time}` });
    return true;
  };

  // "Cancel kindly": the message goes out and the plan is called off for both of you.
  const cancelPlan = async (id, text) => {
    const chat = chats.find((c) => c.id === id);
    if (!chat) return false;
    if (chat.real && chat.plan && !(await api.cancelPlan(chat.matchId))) return false;
    setChats((cs) => cs.map((c) => (c.id === id ? { ...c, plan: undefined } : c)));
    sendMessage(id, { me: true, text });
    return true;
  };

  const sendMessage = (id, msg) => {
    const chat = chats.find((c) => c.id === id);
    if (chat?.real && msg.me) {
      const tempId = `local-${Date.now()}`;
      setChats((cs) => cs.map((c) => (c.id === id ? { ...c, messages: [...c.messages, { ...msg, id: tempId, at: new Date().toISOString() }] } : c)));
      api.sendMessage(chat.matchId, msg.text).then((realId) => {
        // Failed (no signal, server error): keep it on screen marked as not sent, so it can be retried.
        setChats((cs) =>
          cs.map((c) =>
            c.id === id
              ? { ...c, messages: realId ? c.messages.filter((m) => m.id !== realId).map((m) => (m.id === tempId ? { ...m, id: realId } : m)) : c.messages.map((m) => (m.id === tempId ? { ...m, failed: true } : m)) }
              : c,
          ),
        );
      });
      return;
    }
    setChats((cs) => cs.map((c) => (c.id === id ? { ...c, messages: [...c.messages, msg] } : c)));
  };

  // Report / block: if it didn't reach the server, say so instead of pretending it worked.
  const reportPerson = async (person, reason) => {
    const ok = await api.report(person.id, reason);
    if (!ok) Alert.alert('Report not sent', 'Check your connection and try again. Your safety matters to us.');
    return ok;
  };
  const blockPerson = async (person) => {
    const ok = await api.block(person.id);
    if (!ok) Alert.alert('Couldn’t block', 'Check your connection and try again.');
    else refresh();
    return ok;
  };

  // Tap on a message that didn't go out: take it away and send it again.
  const retryMessage = (id, msgId) => {
    const chat = chats.find((c) => c.id === id);
    const msg = chat?.messages.find((m) => m.id === msgId);
    if (!msg) return;
    setChats((cs) => cs.map((c) => (c.id === id ? { ...c, messages: c.messages.filter((m) => m.id !== msgId) } : c)));
    sendMessage(id, { me: true, text: msg.text });
  };

  // Resolves to true when liking makes a match.
  const likeIt = async (person) => {
    if (person.real) {
      const matched = await api.like(person.id);
      setDeck((d) => d.filter((p) => p.id !== person.id));
      setLikesYou((l) => l.filter((p) => p.id !== person.id));
      if (matched) await refresh();
      return matched;
    }
    // Sample data: Lina and Sam already liked you, so liking them is a match.
    return person.id === 'lina' || person.id === 'sam';
  };

  const like = async (person) => {
    if (await likeIt(person)) push('match', { person });
  };

  // A ping: a like with an optional note. Throws { code: 'ping_limit' } past 3 a day, so the sheet can say so.
  // When it makes a match (they had liked you already), the backend sends the note as your first message.
  const pingIt = async (person, note) => {
    if (!person.real) return false;
    const matched = await api.like(person.id, { ping: true, note });
    setDeck((d) => d.filter((p) => p.id !== person.id));
    setLikesYou((l) => l.filter((p) => p.id !== person.id));
    if (matched) await refresh();
    return matched;
  };

  const openChat = (person, firstMessage) => {
    if (firstMessage) sendMessage(person.id, { me: true, text: firstMessage });
    setTab('chats');
    setStack([{ name: 'chat', params: { id: person.id } }]);
  };

  // Signed in on this phone with Apple or email: bring the profile back, or start onboarding on that login.
  const afterSignIn = async (what) => {
    const remote = await api.loadMyProfile();
    setEmailLogin(false);
    if (remote?.onboarded) {
      setProfile(remote.profile);
      setReview(null);
      setOnboarded(true);
      setStep(0);
      setStack([]);
      setTab('discover');
    } else if (remote?.profile) {
      // Signed up part of the way before: carry on from your own details, past the Code and saving the account.
      setProfile(remote.profile);
      setStep(FLOW.indexOf('basics'));
    } else {
      Alert.alert('Welcome', `There’s no profile on this ${what} yet. Set one up now; it stays tied to it.`);
      setStep(1);
    }
  };

  let screen;
  if (!onboarded && emailLogin) {
    screen = <EmailSignIn onBack={() => setEmailLogin(false)} onSignedIn={() => afterSignIn('email')} />;
  } else if (!onboarded && film && step === 0) {
    // The film is the screen itself, not an overlay: on iOS an overlay could end up behind the app (heard, not seen).
    // It waits for the opening animation to finish.
    screen = intro ? <View style={{ flex: 1, backgroundColor: C.bg }} /> : <IntroFilm onDone={endFilm} />;
  } else if (!onboarded) {
    const name = FLOW[step];
    const props = {
      profile,
      setProfile,
      next: () => {
        if (step === FLOW.length - 1) {
          // The application goes in now; the app opens up once it's accepted.
          setReview((r) => r || { status: 'pending', note: null });
          setOnboarded(true);
          setStep(0);
        } else setStep(step + 1);
      },
      back: () => setStep(Math.max(0, step - 1)),
      goTo: (name) => {
        const i = FLOW.indexOf(name);
        if (i >= 0) setStep(i);
      },
      // Welcome › "Sign in with Apple": bring back the account tied to that Apple ID.
      onRestore: async () => {
        let token;
        try {
          token = await appleToken();
        } catch {
          Alert.alert('Apple sign-in didn’t work', 'Please try again.');
          return;
        }
        if (!token) return;
        const id = await api.signInApple(token, lastAppleCode());
        if (!id) {
          Alert.alert('Couldn’t sign in', 'Check your connection and try again.');
          return;
        }
        await afterSignIn('Apple ID');
      },
      onEmail: () => setEmailLogin(true),
    };
    // Save your account › that Apple ID already has one: sign in with it instead.
    props.onSignIn = props.onRestore;
    const map = { welcome: Welcome, code: Code, account: Account, basics: Basics, photos: Photos, boundaries: Boundaries, verify: Verify, discretion: Discretion, preview: Preview };
    const Step = map[name];
    screen = <Step key={name} {...props} />;
  } else {
    const top = stack[stack.length - 1];
    if (top) {
      const p = top.params || {};
      const chat = chats.find((c) => c.id === p.id);
      switch (top.name) {
        case 'profile':
          screen = (
            <ProfilePage
              person={p.person}
              me={profile}
              showActions={!p.matched}
              onClose={pop}
              onLike={async (person) => {
                if (await likeIt(person)) replaceTop('match', { person });
                else pop();
              }}
              onPing={async (person, note) => {
                if (await pingIt(person, note)) replaceTop('match', { person });
                else pop();
              }}
              onPingsLeft={api.pingsLeft}
              onReport={(person) => person.real && reportPerson(person, 'Reported from profile')}
              onBlock={async (person) => {
                if (!person.real) return pop();
                if (await blockPerson(person)) pop();
              }}
            />
          );
          break;
        case 'match':
          screen = <Match person={p.person} me={profile} onClose={pop} onChat={openChat} />;
          break;
        case 'chat':
          screen = chat ? (
            <Chat
              onRetry={retryMessage}
              key={chat.id}
              chat={chat}
              live={!chat.plan && !chat.real}
              filterExplicit={profile.settings?.filterExplicit !== false}
              onSend={sendMessage}
              onBack={pop}
              onPlan={(id) => push('plan', { id })}
              onProfile={(person) => push('profile', { person, matched: true })}
            />
          ) : null;
          break;
        case 'plan':
          screen = chat ? (
            <Plan
              chat={chat}
              onBack={pop}
              onSend={sendMessage}
              onSavePlan={savePlan}
              onCancelPlan={cancelPlan}
              onFakeCall={() => setTimeout(() => setRinging(true), 20000)}
              onUnmatch={async (c, reported) => {
                if (c.real) {
                  if (reported && !(await reportPerson(c, 'Reported from chat'))) return;
                  if (!(await api.unmatch(c.matchId))) {
                    Alert.alert('Couldn’t unmatch', 'Check your connection and try again.');
                    return;
                  }
                }
                setChats((cs) => cs.filter((x) => x.id !== c.id));
                setStack([]);
                setTab('chats');
              }}
            />
          ) : null;
          break;
        case 'group':
          screen = <GroupView group={p.group} refreshKey={feedKey} onBack={pop} onOpenPost={(post) => push('post', { post })} onCompose={(group) => push('compose', { group })} />;
          break;
        case 'compose':
          screen = (
            <Compose
              group={p.group}
              onClose={pop}
              onPosted={() => {
                setFeedKey((k) => k + 1);
                pop();
              }}
            />
          );
          break;
        case 'post':
          screen = (
            <PostView
              key={p.post.id}
              post={p.post}
              onBack={() => {
                setFeedKey((k) => k + 1);
                pop();
              }}
            />
          );
          break;
        case 'badges':
          screen = <Badges profile={profile} onBack={pop} />;
          break;
        case 'guide':
          screen = <GuideView guide={p.guide} onBack={pop} profile={profile} setProfile={setProfile} />;
          break;
        case 'settings':
          screen = (
            <Settings
              profile={profile}
              setProfile={setProfile}
              go={(name) => push(name)}
              onBack={pop}
              onRestart={() => {
                setOnboarded(false);
                setFilm(SHOW_INTRO_FILM);
                setStep(0);
                setStack([]);
                setTab('discover');
              }}
              onDeleted={() => {
                // Also used for signing out: forget everything of this account on the phone, then start fresh.
                AsyncStorage.removeItem(STORE).catch(() => {});
                setReview(null);
                setProfile({});
                setOnboarded(false);
                setFilm(SHOW_INTRO_FILM);
                setStep(0);
                setStack([]);
                setTab('discover');
                setChats([]);
                setDeck([]);
                setLikesYou([]);
                setOnline(false);
                api.ensureSession().then((id) => id && setOnline(true));
              }}
            />
          );
          break;
        case 'editProfile':
          screen = <EditProfile profile={profile} setProfile={setProfile} onBack={pop} />;
          break;
        case 'keepEmail':
          screen = (
            <KeepWithEmail
              onBack={pop}
              onDone={(email) => {
                pop();
                Alert.alert('Your account is kept', `You can now sign in with ${email} and your password on any phone.`);
              }}
            />
          );
          break;
        case 'moderation':
          screen = <Moderation onBack={pop} onOpenSupport={(userId, title) => push('support', { userId, title })} />;
          break;
        case 'privacy':
          screen = <Privacy profile={profile} setProfile={setProfile} onBack={pop} />;
          break;
        case 'support':
          screen = <Support key={p.userId || 'me'} onBack={pop} userId={p.userId} title={p.title} />;
          break;
        case 'ideas':
          screen = <Ideas ideas={ideas} setIdeas={setIdeas} onPost={api.postIdea} onVote={api.voteIdea} onBack={pop} />;
          break;
        case 'code':
          screen = <CodeView onBack={pop} />;
          break;
        default:
          screen = null;
      }
    } else {
      const tabs = {
        discover: (
          <DiscoverPage
            deck={deck}
            profile={profile}
            filters={filters}
            onFilters={(f, show) => {
              setFilters(f);
              if (show && show.join() !== (profile.show || []).join()) setProfile((p) => ({ ...p, show }));
            }}
            onLike={like}
            onPing={async (person, note) => {
              if (await pingIt(person, note)) push('match', { person });
            }}
            onPingsLeft={api.pingsLeft}
            onReport={(person) => person.real && reportPerson(person, 'Reported from Discover')}
            onBlock={(person) => person.real && blockPerson(person)}
            onGoLive={(until) => setProfile((p) => ({ ...p, liveUntil: until }))}
          />
        ),
        likes: <Likes people={likesYou} blurAll={!!profile.settings?.blurAll} onOpen={(person) => push('profile', { person })} />,
        chats: <Chats chats={chats} filterExplicit={profile.settings?.filterExplicit !== false} onOpen={(id) => push('chat', { id })} />,
        lounge: <Lounge profile={profile} refreshKey={feedKey} onGuide={(guide) => push('guide', { guide })} onCompose={() => push('compose')} onGroup={(group) => push('group', { group })} onIdeas={() => push('ideas')} onOpenPost={(post) => push('post', { post })} />,
        me: (
          <Me
            profile={profile}
            go={(name) => push(name)}
            onRestart={() => {
              setOnboarded(false);
              setFilm(SHOW_INTRO_FILM);
              setStep(0);
              setStack([]);
              setTab('discover');
            }}
          />
        ),
      };
      screen = (
        <View style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>{tabs[tab]}</View>
          <TabBar tab={tab} onTab={setTab} badges={{ likes: likesYou.length, chats: unreadChats, lounge: tab === 'lounge' ? 0 : loungeNew }} />
        </View>
      );
    }
  }

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: C.bg }} onLayout={onLayout}>
        <StatusBar style="light" />
        <LockGate enabled={!!profile.settings?.faceLock}>{screen}</LockGate>
        {intro ? <Intro onDone={endIntro} /> : null}
        {ringing ? (
          <View style={StyleSheet.absoluteFill}>
            <FakeCall onEnd={() => setRinging(false)} />
          </View>
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}
