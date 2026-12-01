// The Lounge: a social feed (posts, photos, likes, comments) plus the Guides. Design: canvas artboards 15b–15d.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Image, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, GRAD } from '../theme';
import { Icon, Verified } from '../icons';
import { GUIDES, POSTS } from '../data';
import { Card, GradientButton, LiquidBg, Rise, Screen, Segmented, T, Toggle, success, tap } from '../ui';
import { GROUP_COVERS } from '../art';
import { MaskEditor } from './MaskEditor';
import { Grabber, useSwipeDown } from '../sheet';
import * as api from '../backend';

export const TOPICS = [
  { id: 'For you', icon: 'spark' },
  { id: 'Confidence', icon: 'flame' },
  { id: 'First times', icon: 'heart' },
  { id: 'Kink 101', icon: 'mask' },
  { id: 'Health', icon: 'shieldCheck' },
  { id: 'Date night', icon: 'eye' },
];
// The feed's topic row also has your saved posts at the end.
const FEED_TABS = [...TOPICS, { id: 'Saved', icon: 'bookmark' }];
const POST_TOPICS = TOPICS.slice(1)
  .map((t) => t.id)
  .concat('Stories');

/* ---------- small pieces ---------- */

const AV_GRADS = [
  ['#F0287A', '#FF8A3D'],
  ['#7B3CFF', '#3B7BFF'],
  ['#2BC48A', '#3B7BFF'],
  ['#F0287A', '#7B3CFF'],
  ['#E8B64C', '#F0287A'],
];
const hash = (s = '') => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const initials = (alias = '?') =>
  alias
    .replace(/[^A-Za-z_ .]/g, '')
    .split(/[_ .]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?';

export function AliasAvatar({ alias, size = 40 }) {
  const g = AV_GRADS[hash(alias) % AV_GRADS.length];
  return (
    <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <T c="#FFFFFF" style={{ fontFamily: F.bold, fontSize: Math.round(size * 0.33) }}>
        {initials(alias)}
      </T>
    </LinearGradient>
  );
}

export function timeAgo(iso) {
  if (!iso) return '';
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.round(h / 24);
  return d < 7 ? `${d}d` : new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short' });
}

function EducatorTag() {
  return (
    <View style={{ height: 20, paddingHorizontal: 7, borderRadius: 10, backgroundColor: '#111B33', justifyContent: 'center', marginLeft: 2 }}>
      <T c="#6FA8FF" style={{ fontFamily: F.bold, fontSize: 10 }}>
        EDUCATOR
      </T>
    </View>
  );
}

function PostHead({ post, onMore }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <AliasAvatar alias={post.alias} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <T style={{ fontFamily: F.semi, fontSize: 14 }} numberOfLines={1}>
            {post.alias}
          </T>
          {post.verified ? <Verified size={14} /> : null}
          {post.role === 'educator' ? <EducatorTag /> : null}
        </View>
        <T v="small" c={C.muted}>
          {post.topic} · {timeAgo(post.createdAt)}
        </T>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="More options" onPress={onMore} hitSlop={10} style={{ padding: 4 }}>
        <Icon name="dots" size={20} color={C.muted} />
      </Pressable>
    </View>
  );
}

function SpicyPhoto({ uri, style, revealed, onReveal }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={revealed ? 'Photo' : 'Spicy photo, tap to view'}
      onPress={onReveal}
      style={[{ borderRadius: 14, overflow: 'hidden', backgroundColor: C.surf2 }, style]}
    >
      <Image source={{ uri }} style={StyleSheet.absoluteFill} blurRadius={revealed ? 0 : 50} />
      {revealed ? null : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,14,22,0.35)', alignItems: 'center', justifyContent: 'center', gap: 6 }]}>
          <Icon name="eye" size={20} />
          <View style={{ height: 22, paddingHorizontal: 8, borderRadius: 11, backgroundColor: C.pink, justifyContent: 'center' }}>
            <T c="#FFFFFF" style={{ fontFamily: F.bold, fontSize: 10 }}>
              SPICY · TAP TO VIEW
            </T>
          </View>
        </View>
      )}
    </Pressable>
  );
}

/** A poll on a post: tap an option to vote; results show once you voted. */
function Poll({ post }) {
  const [poll, setPoll] = useState(post.poll);
  if (!poll) return null;
  const total = poll.counts.reduce((a, b) => a + b, 0);
  const vote = (i) => {
    tap();
    const prev = poll.mine;
    const next = prev === i ? null : i;
    const counts = poll.counts.map((c, j) => c - (j === prev ? 1 : 0) + (j === next ? 1 : 0));
    setPoll({ ...poll, counts, mine: next });
    if (post.real) api.votePoll(post.id, next);
  };
  const voted = poll.mine !== null && poll.mine !== undefined;
  return (
    <View style={{ gap: 6, marginTop: 10 }}>
      {poll.options.map((o, i) => {
        const pct = total ? Math.round((poll.counts[i] / total) * 100) : 0;
        const on = poll.mine === i;
        return (
          <Pressable
            key={o}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={voted ? `${o}, ${pct} percent` : `Vote ${o}`}
            onPress={() => vote(i)}
            style={[styles.pollOpt, on && { borderColor: C.pink }]}
          >
            {voted ? <View style={[styles.pollFill, { width: `${pct}%` }, on && { backgroundColor: 'rgba(240,40,122,0.22)' }]} /> : null}
            <T style={{ flex: 1, fontFamily: on ? F.semi : F.medium, fontSize: 14 }}>{o}</T>
            {voted ? (
              <T v="small" c={on ? C.pinkL : C.muted} style={{ fontFamily: F.semi }}>
                {pct}%
              </T>
            ) : null}
            {on ? <Icon name="check" size={14} color={C.pinkL} stroke={2.6} /> : null}
          </Pressable>
        );
      })}
      <T v="small" c={C.muted}>
        {total} {total === 1 ? 'vote' : 'votes'}
        {voted ? ' · tap again to change' : ''}
      </T>
    </View>
  );
}

/** Full screen: swipe through a post's photos. */
function PhotoViewer({ photos, start, onClose }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(start);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000000' }}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: start * width, y: 0 }}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {photos.map((u) => (
            <Image key={u} source={{ uri: u }} style={{ width, height }} resizeMode="contain" accessibilityLabel="Photo" />
          ))}
        </ScrollView>
        <Pressable accessibilityRole="button" accessibilityLabel="Close photos" onPress={onClose} hitSlop={12} style={[styles.viewerClose, { top: insets.top + 8 }]}>
          <Icon name="close" size={22} color="#FFFFFF" />
        </Pressable>
        {photos.length > 1 ? (
          <View style={[styles.viewerDots, { bottom: insets.bottom + 20 }]}>
            {photos.map((u, i) => (
              <View key={u} style={[styles.viewerDot, i === page && { backgroundColor: '#FFFFFF', width: 18 }]} />
            ))}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

/** A heart that pops up where you double-tapped a photo. */
function HeartBurst({ at }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [at, v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          alignItems: 'center',
          justifyContent: 'center',
          opacity: v.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1.15, 1] }) }],
        },
      ]}
    >
      <Icon name="heart" size={84} color="#FFFFFF" fill={C.pink} stroke={1.2} />
    </Animated.View>
  );
}

function Photos({ post, onLike }) {
  const [revealed, setRevealed] = useState(false);
  const [viewer, setViewer] = useState(null);
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const single = useRef(null);
  if (!post.photos?.length) return null;
  const two = post.photos.length > 1;
  const more = post.photos.length - 2;
  // One tap opens the photo, two quick taps like the post (like Instagram).
  const onPhoto = (i) => {
    // Runs on tap, not during render.
    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();
    if (now - lastTap.current < 280) {
      clearTimeout(single.current);
      lastTap.current = 0;
      setBurst((b) => b + 1);
      if (!post.liked) onLike?.();
      return;
    }
    lastTap.current = now;
    single.current = setTimeout(() => setViewer(i), 280);
  };
  return (
    <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
      {post.photos.slice(0, 2).map((u, i) =>
        post.spicy && !revealed ? (
          <SpicyPhoto key={u} uri={u} revealed={false} onReveal={() => setRevealed(true)} style={{ flex: 1, height: two ? 168 : 260 }} />
        ) : (
          <Pressable
            key={u}
            accessibilityRole="imagebutton"
            accessibilityLabel="Photo, double-tap to like"
            onPress={() => onPhoto(i)}
            style={{ flex: 1, height: two ? 168 : 260, borderRadius: 14, overflow: 'hidden', backgroundColor: C.surf2 }}
          >
            <Image source={{ uri: u }} style={StyleSheet.absoluteFill} />
            {i === 1 && more > 0 ? (
              <View style={styles.moreBadge}>
                <T style={{ fontFamily: F.display, fontSize: 22 }} c="#FFFFFF">
                  +{more}
                </T>
              </View>
            ) : null}
            {burst ? <HeartBurst at={burst} /> : null}
          </Pressable>
        ),
      )}
      {viewer !== null ? <PhotoViewer photos={post.photos} start={viewer} onClose={() => setViewer(null)} /> : null}
    </View>
  );
}

function Actions({ post, onLike, onComments, onSave }) {
  return (
    <View style={styles.actions}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Like, ${post.likes} likes`} accessibilityState={{ selected: post.liked }} onPress={onLike} style={styles.act}>
        <Icon name="heart" size={19} color={post.liked ? C.pink : C.muted} fill={post.liked ? C.pink : 'none'} />
        <T v="label" c={post.liked ? C.pinkL : C.muted}>
          {post.likes}
        </T>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`${post.comments} comments`} onPress={onComments} style={styles.act}>
        <Icon name="chat" size={19} color={C.muted} />
        <T v="label" c={C.muted}>
          {post.comments}
        </T>
      </Pressable>
      <View style={{ flex: 1 }} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={post.saved ? 'Saved, tap to remove' : 'Save for later'}
        accessibilityState={{ selected: !!post.saved }}
        onPress={onSave}
        style={styles.act}
      >
        <Icon name="bookmark" size={19} color={post.saved ? C.blueL : C.muted} fill={post.saved ? C.blueL : 'none'} />
      </Pressable>
    </View>
  );
}

const REPORT_REASONS = ['Harassment or hate', 'Selling or asking for money', 'Explicit without the spicy tag', 'Someone may be under 18', 'Fake or spam'];

function reportMenu(post) {
  Alert.alert('Report this post', 'What’s wrong with it? Our team reviews every report within 24 hours. The poster won’t know it was you.', [
    ...REPORT_REASONS.map((r) => ({
      text: r,
      onPress: () => {
        if (post.real) {
          api.reportPost(post.id, r).then((ok) => {
            if (!ok) return Alert.alert('Report not sent', 'Check your connection and try again.');
            success();
            Alert.alert('Thanks for reporting', 'We’ll take a look.');
          });
          return;
        }
        success();
        Alert.alert('Thanks for reporting', 'We’ll take a look.');
      },
    })),
    { text: 'Cancel', style: 'cancel' },
  ]);
}

function moreMenu(post, { onDelete }) {
  if (!post.mine) return reportMenu(post);
  Alert.alert('Your post', '', [
    { text: 'Delete post', style: 'destructive', onPress: onDelete },
    { text: 'Cancel', style: 'cancel' },
  ]);
}

export function PostCard({ post, onOpen, onLike, onDelete, onSave }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open post by ${post.alias}`} onPress={onOpen} style={styles.card}>
      <PostHead post={post} onMore={() => moreMenu(post, { onDelete })} />
      {post.title ? <T style={{ fontFamily: F.display, fontSize: 17, marginTop: 12 }}>{post.title}</T> : null}
      {post.body ? (
        <T c="#D9D2D6" numberOfLines={4} style={{ marginTop: post.title ? 6 : 10, fontSize: 14, lineHeight: 20 }}>
          {post.body}
        </T>
      ) : null}
      <Photos post={post} onLike={onLike} />
      <Poll post={post} />
      {post.expert ? (
        <View style={styles.expert}>
          <AliasAvatar alias={post.expert.alias} size={24} />
          <T v="small" c="#C9D6F2" style={{ flex: 1, lineHeight: 17 }} numberOfLines={2}>
            <T v="small" c="#6FA8FF" style={{ fontFamily: F.bold }}>
              {post.expert.alias}
            </T>{' '}
            replied: “{post.expert.body}”
          </T>
        </View>
      ) : null}
      <Actions post={post} onLike={onLike} onComments={onOpen} onSave={onSave} />
    </Pressable>
  );
}

const samplePosts = () =>
  POSTS.map((p, i) => ({
    id: p.id,
    real: false,
    alias: p.by,
    verified: true,
    topic: p.topic,
    title: p.title,
    body: '',
    photos: [],
    spicy: false,
    createdAt: new Date(Date.now() - (i + 1) * 3 * 3600 * 1000).toISOString(),
    likes: p.likes,
    comments: p.replies,
    liked: false,
  }));

/* ---------- Feed ---------- */

/** The bell: comments on your posts and replies to your comments. */
function ActivitySheet({ visible, onClose, onOpenPost }) {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState(null);
  const swipe = useSwipeDown(onClose);
  useEffect(() => {
    if (!visible) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(null);
    api.loungeActivity().then(setItems);
  }, [visible]);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close activity" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={onClose} />
      <Animated.View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }, swipe.style]}>
        <View {...swipe.handlers}>
          <Grabber />
          <T style={{ fontFamily: F.display, fontSize: 22, marginBottom: 6 }}>Activity</T>
        </View>
        <ScrollView style={{ maxHeight: 460 }}>
          {items === null ? (
            <T v="meta" c={C.muted} style={{ paddingVertical: 20 }}>
              Loading…
            </T>
          ) : items.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 30, gap: 6 }}>
              <Icon name="bell" size={26} color={C.muted} />
              <T style={{ fontFamily: F.semi }}>Nothing yet</T>
              <T v="small" c={C.muted} style={{ textAlign: 'center' }}>
                Replies to your posts and comments show up here.
              </T>
            </View>
          ) : (
            items.map((a, i) => (
              <Pressable
                key={`${a.postId}-${i}`}
                accessibilityRole="button"
                onPress={async () => {
                  const post = await api.loadPost(a.postId);
                  onClose();
                  if (post) onOpenPost(post);
                }}
                style={styles.activity}
              >
                <AliasAvatar alias={a.alias} size={36} />
                <View style={{ flex: 1 }}>
                  <T style={{ fontSize: 14, lineHeight: 19 }} numberOfLines={2}>
                    <T style={{ fontFamily: F.semi, fontSize: 14 }}>{a.alias}</T> {a.isReply ? 'replied to you' : 'commented'}: “{a.body}”
                  </T>
                  <T v="small" c={C.muted} numberOfLines={1}>
                    {a.postTitle} · {timeAgo(a.createdAt)}
                  </T>
                </View>
              </Pressable>
            ))
          )}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

/** The next Thursday 20:00 (the weekly Live Q&A). */
function nextQA() {
  const d = new Date();
  const add = (4 - d.getDay() + 7) % 7;
  d.setDate(d.getDate() + add);
  d.setHours(20, 0, 0, 0);
  if (d.getTime() < Date.now()) d.setDate(d.getDate() + 7);
  return d;
}

/** A local reminder 15 minutes before the Q&A. Resolves to true when scheduled. */
async function remindQA() {
  try {
    const N = await import('expo-notifications');
    let { status } = await N.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await N.requestPermissionsAsync());
    if (status !== 'granted') return false;
    const at = new Date(nextQA().getTime() - 15 * 60000);
    await N.scheduleNotificationAsync({
      content: { title: 'Live Q&A in 15 minutes', body: 'Ask a sex therapist anything, anonymously. In the Lounge.', data: { kind: 'lounge' } },
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: at },
    });
    return true;
  } catch {
    return false;
  }
}

export function Lounge({ onGuide, onOpenPost, onCompose, onGroup, onIdeas, profile, refreshKey }) {
  const [tab, setTab] = useState('feed');
  const [reminded, setReminded] = useState(false);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [activity, setActivity] = useState(false);
  const [topic, setTopic] = useState('For you');
  const [posts, setPosts] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const real = await api.loadFeed(topic);
    setPosts(real === null ? samplePosts().filter((p) => topic === 'For you' || p.topic === topic) : real);
  }, [topic]);

  useEffect(() => {
    // load() only sets state after the network call resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load, refreshKey]);

  const like = (p) => {
    tap();
    const on = !p.liked;
    setPosts((list) => list.map((x) => (x.id === p.id ? { ...x, liked: on, likes: x.likes + (on ? 1 : -1) } : x)));
    if (p.real) api.likePost(p.id, on);
  };
  const save = (p) => {
    tap();
    const on = !p.saved;
    setPosts((list) => (topic === 'Saved' && !on ? list.filter((x) => x.id !== p.id) : list.map((x) => (x.id === p.id ? { ...x, saved: on } : x))));
    if (p.real) api.savePost(p.id, on);
  };
  const remove = async (p) => {
    setPosts((list) => list.filter((x) => x.id !== p.id));
    await api.deletePost(p.id);
  };

  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LiquidBg />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={C.pink}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 52 }}>
          <T style={{ flex: 1, fontFamily: F.display, fontSize: 30, letterSpacing: -0.8 }}>The Lounge</T>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={searching ? 'Close search' : 'Search posts'}
            onPress={() => {
              tap();
              setSearching(!searching);
              setQuery('');
              setTab('feed');
            }}
            style={[styles.ib, searching && { backgroundColor: C.pinkBg }]}
          >
            <Icon name={searching ? 'close' : 'search'} size={20} color={searching ? C.pinkL : C.ink} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Activity"
            onPress={() => {
              tap();
              setActivity(true);
            }}
            style={styles.ib}
          >
            <Icon name="bell" size={20} />
          </Pressable>
        </View>
        {searching ? (
          <View style={[styles.search, { marginTop: 8 }]}>
            <Icon name="search" size={18} color={C.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              autoFocus
              placeholder="Search posts"
              placeholderTextColor={C.faint}
              style={{ flex: 1, color: C.ink, fontFamily: F.body, fontSize: 15 }}
              accessibilityLabel="Search posts"
              selectionColor={C.pink}
            />
          </View>
        ) : null}
        <ActivitySheet visible={activity} onClose={() => setActivity(false)} onOpenPost={onOpenPost} />
        <View style={{ marginTop: 6 }}>
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'feed', label: 'Feed', icon: 'chat' },
              { value: 'guides', label: 'Guides', icon: 'book' },
              { value: 'groups', label: 'Groups', icon: 'group' },
            ]}
          />
        </View>

        {tab === 'feed' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 2 }} style={{ marginTop: 14, marginHorizontal: -16 }}>
              <View style={{ width: 10 }} />
              {FEED_TABS.map((t) => {
                const on = topic === t.id;
                return (
                  <Pressable
                    key={t.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      tap();
                      setTopic(t.id);
                    }}
                    style={{ alignItems: 'center', gap: 6, width: 66 }}
                  >
                    {on ? (
                      <LinearGradient colors={[C.pink, C.blue]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.topicRing}>
                        <View style={[styles.topic, { borderWidth: 0, width: 52, height: 52, borderRadius: 26 }]}>
                          <Icon name={t.icon} size={22} />
                        </View>
                      </LinearGradient>
                    ) : (
                      <View style={styles.topic}>
                        <Icon name={t.icon} size={22} />
                      </View>
                    )}
                    <T v="small" c={on ? C.ink : C.muted} numberOfLines={1} style={{ fontFamily: on ? F.semi : F.medium, fontSize: 11 }}>
                      {t.id}
                    </T>
                  </Pressable>
                );
              })}
              <View style={{ width: 10 }} />
            </ScrollView>

            <Pressable accessibilityRole="button" accessibilityLabel="Write a post" onPress={onCompose} style={styles.composeBar}>
              {profile?.photos?.[0] ? (
                <Image source={{ uri: profile.photos[0] }} style={{ width: 36, height: 36, borderRadius: 18 }} blurRadius={profile.blurFace ? 20 : 0} />
              ) : (
                <AliasAvatar alias={profile?.name || 'You'} size={36} />
              )}
              <T c={C.muted} style={{ flex: 1 }}>
                Share something{profile?.name ? `, ${profile.name}` : ''}…
              </T>
              <View style={styles.composeIcon}>
                <Icon name="image" size={19} color={C.blueL} />
              </View>
            </Pressable>

            <LinearGradient
              colors={['rgba(240,40,122,0.16)', 'rgba(59,123,255,0.12)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.card, { borderColor: '#2E3A66', flexDirection: 'row', gap: 12, alignItems: 'center', paddingBottom: 12, paddingTop: 12 }]}
            >
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: C.pink, alignItems: 'center', justifyContent: 'center' }}>
                <T c="#FFFFFF" style={{ fontFamily: F.semi, fontSize: 10, lineHeight: 12 }}>
                  THU
                </T>
                <T c="#FFFFFF" style={{ fontFamily: F.display, fontSize: 17, lineHeight: 20 }}>
                  {nextQA().getDate()}
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <T c="#FF9EC8" style={{ fontFamily: F.bold, fontSize: 11 }}>
                  LIVE Q&A · 20:00
                </T>
                <T style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 19 }}>Ask a sex therapist anything, anonymously</T>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={reminded ? 'Reminder set' : 'Remind me'}
                onPress={async () => {
                  const ok = await remindQA();
                  if (ok) {
                    success();
                    setReminded(true);
                  } else Alert.alert('Turn on notifications', 'Allow notifications for Tonight to get a reminder.');
                }}
                style={{
                  height: 32,
                  paddingHorizontal: 12,
                  borderRadius: 16,
                  backgroundColor: reminded ? C.greenBg : C.ink,
                  justifyContent: 'center',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                {reminded ? <Icon name="check" size={13} color={C.green} stroke={2.6} /> : null}
                <T v="small" c={reminded ? C.green : C.bg} style={{ fontFamily: F.semi }}>
                  {reminded ? 'Reminder set' : 'Remind me'}
                </T>
              </Pressable>
            </LinearGradient>

            {onIdeas ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Ideas board: vote on what we build next" onPress={() => (tap(), onIdeas())} style={[styles.card, styles.ideasRow]}>
                <View style={styles.ideasIcon}>
                  <Icon name="bulb" size={20} color="#FFD27A" />
                </View>
                <View style={{ flex: 1 }}>
                  <T style={{ fontFamily: F.semi, fontSize: 14 }}>Ideas board</T>
                  <T v="small" c={C.muted}>
                    Suggest and vote on what we build next
                  </T>
                </View>
                <Icon name="chev" size={16} color={C.muted} stroke={2.2} />
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Events, coming soon"
              onPress={() => (tap(), Alert.alert('Events are coming soon', 'Parties, mixers and workshops near you. We will let you know when they open.'))}
              style={[styles.card, styles.ideasRow]}
            >
              <View style={[styles.ideasIcon, { backgroundColor: C.pinkBg }]}>
                <Icon name="glass" size={20} color={C.pinkL} />
              </View>
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: F.semi, fontSize: 14 }}>Events</T>
                <T v="small" c={C.muted}>
                  Parties, mixers and workshops near you
                </T>
              </View>
              <View style={{ height: 24, paddingHorizontal: 10, borderRadius: 12, backgroundColor: C.pinkBg, justifyContent: 'center' }}>
                <T c={C.pinkL} style={{ fontFamily: F.bold, fontSize: 11, letterSpacing: 0.6 }}>
                  SOON
                </T>
              </View>
            </Pressable>

            {posts === null ? (
              <T v="meta" c={C.muted} style={{ textAlign: 'center', marginTop: 30 }}>
                Loading the Lounge…
              </T>
            ) : posts.length === 0 ? (
              <Card style={{ marginTop: 14, alignItems: 'center', gap: 6, paddingVertical: 26 }}>
                <Icon name={topic === 'Saved' ? 'bookmark' : 'chat'} size={26} color={C.muted} />
                <T style={{ fontFamily: F.semi }}>{topic === 'Saved' ? 'Nothing saved yet' : `Nothing in ${topic} yet`}</T>
                <T v="small" c={C.muted} style={{ textAlign: 'center' }}>
                  {topic === 'Saved' ? 'Tap the bookmark on a post to keep it here. Only you can see what you save.' : 'Be the first to start the conversation.'}
                </T>
              </Card>
            ) : (
              posts
                .filter((p) => {
                  const q = query.trim().toLowerCase();
                  return !q || `${p.title || ''} ${p.body || ''} ${p.alias} ${p.topic}`.toLowerCase().includes(q);
                })
                .map((p, i) => (
                  <Rise key={p.id} delay={Math.min(i, 5) * 60}>
                    <PostCard
                      post={p}
                      onOpen={() => (p.real ? onOpenPost(p) : Alert.alert('Example post', 'Example posts are shown while you are offline.'))}
                      onLike={() => like(p)}
                      onSave={() => save(p)}
                      onDelete={() => remove(p)}
                    />
                  </Rise>
                ))
            )}
          </>
        ) : tab === 'groups' ? (
          <GroupsTab onGroup={onGroup} refreshKey={refreshKey} />
        ) : (
          <GuidesTab onGuide={onGuide} />
        )}
      </ScrollView>

      {tab === 'feed' ? (
        <Pressable accessibilityRole="button" accessibilityLabel="New post" onPress={onCompose} style={styles.fabWrap}>
          <LinearGradient colors={[C.pink, C.blue]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fab}>
            <Icon name="plus" size={26} color="#FFFFFF" stroke={2.6} />
          </LinearGradient>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ---------- Groups (canvas row 18) ---------- */

function GroupCover({ group, style }) {
  const src = group.photoUrl ? { uri: group.photoUrl } : GROUP_COVERS[group.cover];
  return src ? (
    <View style={[style, { overflow: 'hidden' }]}>
      <Image source={src} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors />
    </View>
  ) : (
    <LinearGradient colors={['#3B7BFF', '#7B3CFF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[style, { alignItems: 'center', justifyContent: 'center' }]}>
      <T style={{ fontFamily: F.displayX, fontSize: 18 }} c="#FFFFFF">
        {group.name.slice(0, 2)}
      </T>
    </LinearGradient>
  );
}

const membersLabel = (n) => `${n} ${n === 1 ? 'member' : 'members'}`;

// The fields of a group: photo, name and what it's about. Used to start a group and to edit one you started.
function GroupForm({ title, group, submitLabel, busyLabel, onSubmit, onCancel }) {
  const [name, setName] = useState(group?.name || '');
  const [about, setAbout] = useState(group?.about || '');
  // photo: undefined = keep what's there, null = removed, a uri = newly picked
  const [photo, setPhoto] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const shown = photo === undefined ? group?.photoUrl || null : photo;
  const ok = name.trim().length >= 3 && about.trim().length >= 5 && !busy;
  const pick = async () => {
    tap();
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!res.canceled && res.assets?.[0]) setPhoto(res.assets[0].uri);
  };
  const submit = async () => {
    if (!ok) return;
    setBusy(true);
    await onSubmit({ name: name.trim(), about: about.trim(), photoUri: photo });
    setBusy(false);
  };
  return (
    <Card style={{ gap: 10, marginBottom: 18 }}>
      <T style={{ fontFamily: F.semi, fontSize: 16 }}>{title}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={shown ? 'Change group photo' : 'Add a group photo'} onPress={pick} style={styles.groupPhotoPick}>
          {shown ? (
            <Image source={{ uri: shown }} style={StyleSheet.absoluteFill} />
          ) : (
            <>
              <Icon name="camera" size={22} color={C.pinkL} />
              <T v="small" c={C.muted} style={{ fontSize: 11, marginTop: 2 }}>
                Photo
              </T>
            </>
          )}
          {shown ? (
            <View style={styles.groupPhotoBadge}>
              <Icon name="pen" size={12} color="#FFFFFF" />
            </View>
          ) : null}
        </Pressable>
        <View style={{ flex: 1, gap: 4 }}>
          <T style={{ fontFamily: F.semi, fontSize: 14 }}>{shown ? 'Group photo' : 'Add a group photo'}</T>
          <T v="small" c={C.muted} style={{ lineHeight: 16 }}>
            Shown on the group’s cover and in the list. No nudity.
          </T>
          {shown ? (
            <Pressable accessibilityRole="button" onPress={() => setPhoto(null)} hitSlop={6}>
              <T v="small" c={C.pinkL} style={{ fontFamily: F.semi }}>
                Remove photo
              </T>
            </Pressable>
          ) : null}
        </View>
      </View>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Name, e.g. Rotterdam After Dark"
        placeholderTextColor={C.faint}
        maxLength={40}
        autoCapitalize="words"
        style={styles.groupInput}
        accessibilityLabel="Group name"
      />
      <TextInput
        value={about}
        onChangeText={setAbout}
        placeholder="What it’s about (one line)"
        placeholderTextColor={C.faint}
        maxLength={140}
        style={styles.groupInput}
        accessibilityLabel="What the group is about"
      />
      <T v="small" c={C.muted} style={{ lineHeight: 16 }}>
        Open to every member. The Tonight Code applies, and Ward can close groups that break it.
      </T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable accessibilityRole="button" onPress={onCancel} style={[styles.groupBtn, styles.groupBtnGhost]}>
          <T style={{ fontFamily: F.semi, fontSize: 14 }}>Cancel</T>
        </Pressable>
        <GradientButton title={busy ? busyLabel : submitLabel} height={44} disabled={!ok} onPress={submit} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

// Any member can start a group (up to 3) and becomes its first member.
function StartGroup({ onCreated }) {
  const [open, setOpen] = useState(false);
  const create = async ({ name, about, photoUri }) => {
    const r = await api.createGroup(name, about, photoUri || null);
    if (!r?.id) {
      Alert.alert('Couldn’t start the group', r?.error === 'limit' ? 'You can start up to 3 groups.' : 'Check your connection and try again.');
      return;
    }
    success();
    setOpen(false);
    onCreated?.(r.id);
  };
  if (!open) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          tap();
          setOpen(true);
        }}
        style={styles.startGroup}
      >
        <Icon name="plus" size={18} color={C.pinkL} stroke={2.4} />
        <T style={{ fontFamily: F.semi, flex: 1 }}>Start a group</T>
        <Icon name="chev" size={16} color={C.muted} />
      </Pressable>
    );
  }
  return <GroupForm title="Start a group" submitLabel="Start group" busyLabel="Starting…" onSubmit={create} onCancel={() => setOpen(false)} />;
}

function GroupsTab({ onGroup, refreshKey }) {
  const [groups, setGroups] = useState(null);
  const [busy, setBusy] = useState(null);
  const load = useCallback(() => api.loadGroups().then((g) => setGroups(g || [])), []);
  useEffect(() => {
    load();
  }, [load, refreshKey]);
  const join = async (g) => {
    tap();
    setBusy(g.id);
    if (await api.joinGroup(g.id, !g.joined)) {
      if (!g.joined) success();
      await load();
    }
    setBusy(null);
  };
  if (groups === null) {
    return (
      <T v="meta" c={C.muted} style={{ marginTop: 20 }}>
        Loading groups…
      </T>
    );
  }
  const mine = groups.filter((g) => g.joined);
  const rest = groups.filter((g) => !g.joined);
  return (
    <View style={{ marginTop: 16 }}>
      <StartGroup
        onCreated={async (id) => {
          const list = await api.loadGroups();
          setGroups(list || []);
          const made = (list || []).find((g) => g.id === id);
          if (made) onGroup?.(made);
        }}
      />
      {mine.length ? (
        <>
          <T v="small" c={C.muted} style={{ fontFamily: F.semi, letterSpacing: 2, fontSize: 11 }}>
            YOUR GROUPS
          </T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
            {mine.map((g) => (
              <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={`${g.name}, ${membersLabel(g.members)}`} onPress={() => onGroup?.(g)} style={styles.groupTile}>
                <GroupCover group={g} style={StyleSheet.absoluteFill} />
                <LinearGradient colors={['rgba(14,12,16,0)', 'rgba(14,12,16,0.92)']} style={styles.groupTileShade}>
                  <T style={{ fontFamily: F.bold, fontSize: 14 }} numberOfLines={1}>
                    {g.name}
                  </T>
                  <T v="small" c="#D9D2D6" style={{ fontSize: 11 }}>
                    {membersLabel(g.members)}
                  </T>
                </LinearGradient>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
      <T v="small" c={C.muted} style={{ fontFamily: F.semi, letterSpacing: 2, fontSize: 11, marginTop: mine.length ? 22 : 0 }}>
        {mine.length ? 'DISCOVER GROUPS' : 'GROUPS'}
      </T>
      <View style={{ gap: 10, marginTop: 10 }}>
        {rest.map((g) => (
          <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={g.name} onPress={() => onGroup?.(g)} style={styles.groupRow}>
            <GroupCover group={g} style={{ width: 56, height: 56, borderRadius: 14, overflow: 'hidden' }} />
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: F.semi, fontSize: 15 }}>{g.name}</T>
              <T v="small" c={C.muted} style={{ lineHeight: 16 }} numberOfLines={2}>
                {g.about} {membersLabel(g.members)}
              </T>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Join ${g.name}`} onPress={() => join(g)} disabled={busy === g.id} style={[styles.joinBtn, busy === g.id && { opacity: 0.5 }]}>
              <T c="#FFFFFF" style={{ fontFamily: F.semi, fontSize: 13 }}>
                Join
              </T>
            </Pressable>
          </Pressable>
        ))}
        {!rest.length && mine.length ? (
          <T v="small" c={C.muted}>
            You’re in every group. More are coming.
          </T>
        ) : null}
      </View>
      <View style={styles.groupNote}>
        <Icon name="shieldCheck" size={18} color={C.blueL} />
        <T v="small" c={C.safeInk} style={{ flex: 1, lineHeight: 17 }}>
          You post under your Lounge alias. Groups follow the Tonight Code, and Ward keeps watch.
        </T>
      </View>
    </View>
  );
}

export function GroupView({ group: start, onBack, onOpenPost, onCompose, refreshKey }) {
  const [group, setGroup] = useState(start);
  const [posts, setPosts] = useState(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const load = useCallback(
    () =>
      Promise.all([api.loadGroups(), api.loadFeed('For you', start.id)]).then(([list, feed]) => {
        const fresh = (list || []).find((g) => g.id === start.id);
        if (fresh) setGroup(fresh);
        setPosts(feed || []);
      }),
    [start.id],
  );
  useEffect(() => {
    load();
  }, [load, refreshKey]);
  const saveEdit = async (change) => {
    if (!(await api.updateGroup(group.id, change))) {
      Alert.alert('Couldn’t save the group', 'Check your connection and try again.');
      return;
    }
    success();
    setEditing(false);
    load();
  };
  const toggleJoin = async () => {
    tap();
    setBusy(true);
    if (await api.joinGroup(group.id, !group.joined)) {
      if (!group.joined) success();
      setGroup((g) => ({ ...g, joined: !g.joined, members: g.members + (g.joined ? -1 : 1) }));
    }
    setBusy(false);
  };
  const like = (p) => {
    tap();
    api.likePost(p.id, !p.liked);
    setPosts((ps) => ps.map((x) => (x.id === p.id ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) } : x)));
  };
  const save = (p) => {
    tap();
    api.savePost(p.id, !p.saved);
    setPosts((ps) => ps.map((x) => (x.id === p.id ? { ...x, saved: !x.saved } : x)));
  };
  const remove = (p) =>
    Alert.alert('Delete this post?', 'It’s removed for everyone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await api.deletePost(p.id);
          setPosts((ps) => ps.filter((x) => x.id !== p.id));
        },
      },
    ]);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <Screen scroll pad={0}>
      {/* The cover starts below the status bar (its top was hidden under the clock and back button) and keeps nearly
          its whole shape; the name and description sit under it, not over the drawing. */}
      <View style={{ height: insets.top + width * 0.7, marginTop: -(insets.top + 8), overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top: insets.top, left: 0, right: 0, bottom: 0 }}>
          <GroupCover group={group} style={StyleSheet.absoluteFill} />
        </View>
        <LinearGradient colors={[C.bg, 'rgba(14,12,16,0)', 'rgba(14,12,16,0)', C.bg]} locations={[0, 0.22, 0.75, 1]} style={StyleSheet.absoluteFill} />
      </View>
      <View style={{ paddingHorizontal: 20, marginTop: 4 }}>
        <T style={{ fontFamily: F.displayX, fontSize: 28, letterSpacing: -0.5 }}>{group.name}</T>
        <T v="meta" c="#D9D2D6">
          {group.about} · {membersLabel(group.members)}
        </T>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={onBack}
        hitSlop={8}
        style={{ position: 'absolute', top: insets.top + 6, left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(14,12,16,0.6)', alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="back" size={20} color="#FFFFFF" />
      </Pressable>
      {group.mine ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit group"
          onPress={() => {
            tap();
            setEditing((e) => !e);
          }}
          hitSlop={8}
          style={[styles.groupEditBtn, { top: insets.top + 6 }]}
        >
          <Icon name="pen" size={15} color="#FFFFFF" />
          <T c="#FFFFFF" style={{ fontFamily: F.semi, fontSize: 13 }}>
            Edit
          </T>
        </Pressable>
      ) : null}
      <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
        {editing ? <GroupForm title="Edit group" group={group} submitLabel="Save" busyLabel="Saving…" onSubmit={saveEdit} onCancel={() => setEditing(false)} /> : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable accessibilityRole="button" onPress={toggleJoin} disabled={busy} style={[styles.groupBtn, group.joined ? styles.groupBtnGhost : styles.groupBtnJoin, busy && { opacity: 0.5 }]}>
            <T style={{ fontFamily: F.semi, fontSize: 14 }} c="#FFFFFF">
              {group.joined ? 'Joined ✓' : 'Join group'}
            </T>
          </Pressable>
          {group.joined ? <GradientButton title="New post" height={44} onPress={() => onCompose?.(group)} style={{ flex: 1 }} /> : null}
        </View>
        <View style={{ marginTop: 16, gap: 10 }}>
          {posts === null ? (
            <T v="meta" c={C.muted}>
              Loading…
            </T>
          ) : posts.length ? (
            posts.map((p) => <PostCard key={p.id} post={p} onOpen={() => onOpenPost?.(p)} onLike={() => like(p)} onSave={() => save(p)} onDelete={() => remove(p)} />)
          ) : (
            <T v="meta" c={C.muted}>
              {group.joined ? 'No posts yet. Start the first conversation.' : 'No posts yet. Join to start the first conversation.'}
            </T>
          )}
          <View style={styles.groupNote}>
            <Icon name="shieldCheck" size={18} color={C.blueL} />
            <T v="small" c={C.safeInk} style={{ flex: 1, lineHeight: 17 }}>
              Group rules: the Tonight Code applies. No explicit photos, no selling, no outing anyone. Report anything off and Ward steps in.
            </T>
          </View>
        </View>
      </View>
      <View style={{ height: 30 }} />
    </Screen>
  );
}

/* ---------- Guides (canvas artboard 17) ---------- */

const CAT_STYLE = {
  'Talking & consent': { icon: 'chat', colors: ['#3B7BFF', '#7B3CFF'] },
  'Sexual health': { icon: 'shieldCheck', colors: ['#2BC48A', '#3B7BFF'] },
  Aftercare: { icon: 'heart', colors: ['#F0287A', '#FF8A3D'] },
  'First meet': { icon: 'pin', colors: ['#F0287A', '#7B3CFF'] },
  'Kink basics': { icon: 'flame', colors: ['#FF8A3D', '#F0287A'] },
  Safety: { icon: 'shield', colors: ['#3B7BFF', '#2BC48A'] },
  Confidence: { icon: 'spark', colors: ['#FFB23D', '#F0287A'] },
  Hosting: { icon: 'home', colors: ['#7B3CFF', '#3B7BFF'] },
  Positions: { icon: 'couple', colors: ['#F0287A', '#7B3CFF'] },
  'Casual & FWB': { icon: 'link', colors: ['#7B3CFF', '#F0287A'] },
  'Groups & couples': { icon: 'group', colors: ['#FF8A3D', '#7B3CFF'] },
  Pleasure: { icon: 'star', colors: ['#F0287A', '#FFB23D'] },
};
const catStyle = (cat) => CAT_STYLE[cat] || { icon: 'book', colors: [C.pink, C.blue] };

function GuidesTab({ onGuide }) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState(null);
  const cats = [...new Set(GUIDES.map((g) => g.cat))];
  const q = query.trim().toLowerCase();
  const list = GUIDES.filter((g) => (!cat || g.cat === cat) && (!q || g.title.toLowerCase().includes(q) || g.cat.toLowerCase().includes(q)));
  const featured = GUIDES[0];
  const fs = catStyle(featured.cat);
  return (
    <View>
      <View style={styles.search}>
        <Icon name="search" size={18} color={C.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Tips, health, aftercare…"
          placeholderTextColor={C.faint}
          style={{ flex: 1, color: C.ink, fontFamily: F.body, fontSize: 15 }}
          accessibilityLabel="Search guides"
          selectionColor={C.pink}
        />
        {query ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery('')} hitSlop={8}>
            <Icon name="close" size={14} color={C.muted} stroke={2.4} />
          </Pressable>
        ) : null}
      </View>

      {!q && !cat ? (
        <Rise>
          <Pressable accessibilityRole="button" accessibilityLabel={`Guide of the week: ${featured.title}`} onPress={() => onGuide(featured)}>
            <LinearGradient colors={['#4A1238', '#2A1A5A', '#14285A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.featured}>
              <View style={[styles.featuredGlow, { backgroundColor: fs.colors[0] }]} />
              {featured.art ? (
                <View style={styles.featuredArt}>
                  <Image source={featured.art} accessibilityLabel={featured.artLabel} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                </View>
              ) : null}
              <View style={styles.featuredBadge}>
                <Icon name="spark" size={12} color="#FFD27A" />
                <T c="#FFD27A" style={{ fontFamily: F.bold, fontSize: 10, letterSpacing: 0.6 }}>
                  GUIDE OF THE WEEK
                </T>
              </View>
              <T style={{ fontFamily: F.display, fontSize: 24, lineHeight: 29, marginTop: 14, maxWidth: '88%' }}>{featured.title}</T>
              <T v="small" c={C.ink2} style={{ marginTop: 6 }}>
                {featured.cat} · {featured.mins} min read
              </T>
              <View style={styles.readBtn}>
                <T v="label" c={C.bg}>
                  Start reading
                </T>
                <Icon name="chev" size={14} color={C.bg} stroke={2.4} />
              </View>
            </LinearGradient>
          </Pressable>
        </Rise>
      ) : null}

      <T style={{ fontFamily: F.display, fontSize: 17, marginTop: 20 }}>Browse by topic</T>
      <View style={styles.tiles}>
        {cats.map((c, i) => {
          const st = catStyle(c);
          const on = cat === c;
          const count = GUIDES.filter((g) => g.cat === c).length;
          return (
            <Rise key={c} delay={i * 50} style={{ width: '48.5%' }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  tap();
                  setCat(on ? null : c);
                }}
                style={[styles.tile, on && { borderColor: st.colors[0] }]}
              >
                <LinearGradient colors={st.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tileIcon}>
                  <Icon name={st.icon} size={18} color="#FFFFFF" />
                </LinearGradient>
                <View style={{ flex: 1 }}>
                  <T style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18 }} numberOfLines={2}>
                    {c}
                  </T>
                  <T v="small" c={C.muted}>
                    {count} {count === 1 ? 'guide' : 'guides'}
                  </T>
                </View>
                {on ? <Icon name="check" size={16} color={st.colors[0]} stroke={2.6} /> : null}
              </Pressable>
            </Rise>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 20 }}>
        <T style={{ fontFamily: F.display, fontSize: 17 }}>{cat || (q ? 'Results' : 'Popular this week')}</T>
        {cat ? (
          <Pressable accessibilityRole="button" onPress={() => setCat(null)} hitSlop={8}>
            <T v="small" c={C.pinkL} style={{ fontFamily: F.semi }}>
              Show all
            </T>
          </Pressable>
        ) : null}
      </View>
      {list.length === 0 ? (
        <T v="meta" c={C.muted} style={{ marginTop: 12 }}>
          No guides match “{query}”.
        </T>
      ) : (
        list.map((g, i) => {
          const st = catStyle(g.cat);
          return (
            <Rise key={g.id} delay={i * 50}>
              <Pressable accessibilityRole="button" onPress={() => onGuide(g)} style={[styles.guideRow, i === list.length - 1 && { borderBottomWidth: 0 }]}>
                {g.art ? (
                  <View style={styles.guideThumb}>
                    <Image source={g.art} accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                  </View>
                ) : (
                  <T style={{ fontFamily: F.displayX, fontSize: 20, width: 22, color: i % 2 ? C.blue : C.pink }}>{i + 1}</T>
                )}
                <View style={{ flex: 1 }}>
                  <T style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20 }}>{g.title}</T>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <Icon name={st.icon} size={13} color={st.colors[0]} />
                    <T v="small" c={C.muted}>
                      {g.cat} · {g.mins} min
                    </T>
                  </View>
                </View>
                <Icon name="chev" size={16} color={C.muted} />
              </Pressable>
            </Rise>
          );
        })
      )}
    </View>
  );
}

/* ---------- New post ---------- */

export function Compose({ onClose, onPosted, group }) {
  const [alias, setAlias] = useState(null);
  const [topic, setTopic] = useState('Confidence');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [photos, setPhotos] = useState([]);
  const [spicy, setSpicy] = useState(false);
  const [poll, setPoll] = useState(null); // null, or a list of option texts
  const [masking, setMasking] = useState(false);
  const [busy, setBusy] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    api.myAlias().then(setAlias);
  }, []);

  const add = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 4 - photos.length, quality: 0.8 });
    if (!res.canceled) setPhotos([...photos, ...res.assets.map((a) => a.uri)].slice(0, 4));
  };

  const pollOk = !poll || poll.filter((o) => o.trim()).length >= 2;
  const canPost = (title.trim() || body.trim() || photos.length) && pollOk && !busy;
  const post = async () => {
    if (!canPost) return;
    setBusy(true);
    const id = await api.createPost({ topic, title: title.trim(), body: body.trim(), photos, spicy, poll: poll ? poll.map((o) => o.trim()).filter(Boolean) : null, groupId: group?.id });
    setBusy(false);
    if (!id) {
      Alert.alert('Could not post', 'Check your connection and try again.');
      return;
    }
    success();
    onPosted(id);
  };

  if (masking && photos.length) {
    return (
      <MaskEditor
        photos={photos}
        start={0}
        onCancel={() => setMasking(false)}
        onDone={(results) => {
          if (results.length) {
            const next = [...photos];
            for (const r of results) next[r.index] = r.uri;
            setPhotos(next);
          }
          setMasking(false);
        }}
      />
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <LiquidBg />
      <View style={[styles.head, { paddingTop: insets.top + 4 }]}>
        <Pressable accessibilityRole="button" onPress={onClose} hitSlop={10}>
          <T c={C.muted} style={{ fontFamily: F.medium }}>
            Cancel
          </T>
        </Pressable>
        <T style={{ fontFamily: F.semi, fontSize: 16 }} numberOfLines={1}>
          {group ? `Post in ${group.name}` : 'New post'}
        </T>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !canPost }} onPress={post} disabled={!canPost}>
          <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.postBtn, !canPost && { opacity: 0.4 }]}>
            <T c="#FFFFFF" style={{ fontFamily: F.semi, fontSize: 14 }}>
              {busy ? 'Posting…' : 'Post'}
            </T>
          </LinearGradient>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
          <AliasAvatar alias={alias || '?'} />
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <T style={{ fontFamily: F.semi }}>{alias || '…'}</T>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="lock" size={12} color={C.blueL} />
              <T v="small" c={C.blueL}>
                Posting under your alias, never your name
              </T>
            </View>
          </View>
        </View>
        <T v="label" c={C.muted} style={{ marginTop: 20 }}>
          Topic
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {POST_TOPICS.map((t) => {
            const on = topic === t;
            return (
              <Pressable
                key={t}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  tap();
                  setTopic(t);
                }}
                style={[styles.pill, on && { backgroundColor: C.pink, borderColor: C.pink }]}
              >
                <T v="label" c={on ? '#FFFFFF' : C.ink} style={{ fontFamily: on ? F.semi : F.medium }}>
                  {t}
                </T>
              </Pressable>
            );
          })}
        </View>
        <TextInput value={title} onChangeText={setTitle} placeholder="Title (optional)" placeholderTextColor={C.faint} multiline maxLength={200} style={styles.titleInput} accessibilityLabel="Title" />
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder="What's on your mind?"
          placeholderTextColor={C.faint}
          multiline
          maxLength={5000}
          style={styles.bodyInput}
          accessibilityLabel="Your post"
        />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {photos.map((u, i) => (
            <View key={u} style={styles.thumb}>
              <Image source={{ uri: u }} style={StyleSheet.absoluteFill} blurRadius={spicy ? 25 : 0} />
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove photo ${i + 1}`} onPress={() => setPhotos(photos.filter((x) => x !== u))} hitSlop={6} style={styles.thumbX}>
                <Icon name="close" size={11} color={C.ink} stroke={3} />
              </Pressable>
            </View>
          ))}
          {photos.length < 4 ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Add photo" onPress={add} style={[styles.thumb, styles.thumbAdd]}>
              <Icon name="plus" size={22} color={C.muted} />
            </Pressable>
          ) : null}
        </View>
        {poll ? (
          <View style={styles.pollEdit}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <T style={{ flex: 1, fontFamily: F.semi }}>Poll</T>
              <Pressable accessibilityRole="button" onPress={() => setPoll(null)} hitSlop={8}>
                <T v="small" c={C.pinkL} style={{ fontFamily: F.semi }}>
                  Remove poll
                </T>
              </Pressable>
            </View>
            {poll.map((o, i) => (
              <TextInput
                key={i}
                value={o}
                onChangeText={(t) => setPoll(poll.map((x, j) => (j === i ? t.slice(0, 60) : x)))}
                placeholder={`Option ${i + 1}`}
                placeholderTextColor={C.faint}
                style={styles.pollInput}
                accessibilityLabel={`Poll option ${i + 1}`}
              />
            ))}
            {poll.length < 4 ? (
              <Pressable accessibilityRole="button" onPress={() => setPoll([...poll, ''])} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}>
                <Icon name="plus" size={14} color={C.pinkL} stroke={2.4} />
                <T v="small" c={C.pinkL} style={{ fontFamily: F.semi }}>
                  Add option
                </T>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        <View style={styles.optCard}>
          <View style={[styles.optRow, { borderBottomWidth: 1, borderBottomColor: C.line }]}>
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: F.medium }}>Spicy photo</T>
              <T v="small" c={C.muted}>
                Arrives blurred until someone taps it
              </T>
            </View>
            <Toggle value={spicy} onChange={setSpicy} label="Spicy photo" />
          </View>
          <View style={styles.optRow}>
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: F.medium }}>Hide faces in my photos</T>
              <T v="small" c={C.muted}>
                Put a mask on, placed automatically
              </T>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (!photos.length) {
                  Alert.alert('Add a photo first', 'Pick a photo, then choose a mask.');
                  return;
                }
                tap();
                setMasking(true);
              }}
            >
              <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.maskBtn}>
                <T v="small" c="#FFFFFF" style={{ fontFamily: F.semi }}>
                  Add mask
                </T>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </ScrollView>
      <View style={[styles.composeFoot, { paddingBottom: insets.bottom + 10 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Add photo" onPress={add} style={styles.ib}>
          <Icon name="image" size={20} color={C.blueL} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={poll ? 'Remove poll' : 'Add a poll'}
          onPress={() => {
            tap();
            setPoll(poll ? null : ['', '']);
          }}
          style={[styles.ib, poll && { backgroundColor: C.violetBg }]}
        >
          <Icon name="poll" size={20} color={C.violetL} stroke={2.2} />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Icon name="shieldCheck" size={14} color={C.blueL} />
        <T v="small" c={C.muted}>
          Ward checks every post
        </T>
      </View>
    </KeyboardAvoidingView>
  );
}

/* ---------- Post and comments ---------- */

function Comment({ c, reply, onLike, onReply }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 8, paddingLeft: reply ? 46 : 0 }}>
      <AliasAvatar alias={c.alias} size={reply ? 28 : 34} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={styles.bubble}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            <T style={{ fontFamily: F.semi, fontSize: 13 }}>{c.alias}</T>
            {c.verified ? <Verified size={13} /> : null}
            {c.role === 'educator' ? <EducatorTag /> : null}
            <T v="small" c={C.muted}>
              · {timeAgo(c.createdAt)}
            </T>
          </View>
          <T c="#E6DFE3" style={{ fontSize: 14, lineHeight: 20, marginTop: 3 }}>
            {c.body}
          </T>
        </View>
        <View style={{ flexDirection: 'row', gap: 16, marginTop: 4, marginLeft: 8, alignItems: 'center' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Like comment, ${c.likes} likes`} onPress={onLike} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="heart" size={15} color={c.liked ? C.pink : C.muted} fill={c.liked ? C.pink : 'none'} />
            <T v="small" c={C.muted}>
              {c.likes}
            </T>
          </Pressable>
          {!reply ? (
            <Pressable accessibilityRole="button" onPress={onReply} hitSlop={8}>
              <T v="small" c={C.muted} style={{ fontFamily: F.semi }}>
                Reply
              </T>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export function PostView({ post: initial, onBack }) {
  const insets = useSafeAreaInsets();
  const [post, setPost] = useState(initial);
  const [comments, setComments] = useState(null);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const [p, cs] = await Promise.all([api.loadPost(initial.id), api.loadComments(initial.id)]);
    if (p) setPost(p);
    setComments(cs);
  }, [initial.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const likePost = () => {
    tap();
    const on = !post.liked;
    setPost({ ...post, liked: on, likes: post.likes + (on ? 1 : -1) });
    api.likePost(post.id, on);
  };
  const likeComment = (c) => {
    tap();
    const on = !c.liked;
    setComments((cs) => cs.map((x) => (x.id === c.id ? { ...x, liked: on, likes: x.likes + (on ? 1 : -1) } : x)));
    api.likeComment(c.id, on);
  };
  const send = async () => {
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    const id = await api.addComment(post.id, t, replyTo?.id || null);
    setSending(false);
    if (!id) {
      Alert.alert('Could not comment', 'Check your connection and try again.');
      return;
    }
    tap();
    setText('');
    setReplyTo(null);
    setPost((p) => ({ ...p, comments: p.comments + 1 }));
    load();
  };

  const top = (comments || []).filter((c) => !c.parentId);
  const repliesOf = (id) => (comments || []).filter((c) => c.parentId === id);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <LiquidBg />
      <View style={[styles.head, { paddingTop: insets.top + 4, justifyContent: 'flex-start', gap: 6 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -12 }}>
          <Icon name="back" size={22} />
        </Pressable>
        <T style={{ fontFamily: F.semi, fontSize: 16 }}>Post</T>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <PostHead
          post={post}
          onMore={() =>
            moreMenu(post, {
              onDelete: async () => {
                await api.deletePost(post.id);
                onBack(true);
              },
            })
          }
        />
        {post.title ? <T style={{ fontFamily: F.display, fontSize: 21, marginTop: 12 }}>{post.title}</T> : null}
        {post.body ? (
          <T c="#D9D2D6" style={{ fontSize: 15, lineHeight: 22, marginTop: 8 }}>
            {post.body}
          </T>
        ) : null}
        <Photos post={post} />
        <Poll post={post} />
        <Actions post={post} onLike={likePost} onComments={() => {}} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
          <T style={{ fontFamily: F.semi }}>{post.comments === 1 ? '1 comment' : `${post.comments} comments`}</T>
          <T v="small" c={C.muted}>
            Oldest first
          </T>
        </View>
        {comments === null ? (
          <T v="meta" c={C.muted} style={{ marginTop: 16 }}>
            Loading comments…
          </T>
        ) : top.length === 0 ? (
          <T v="meta" c={C.muted} style={{ marginTop: 16 }}>
            No comments yet. Say something kind.
          </T>
        ) : (
          top.map((c) => (
            <View key={c.id}>
              <Comment c={c} onLike={() => likeComment(c)} onReply={() => setReplyTo(c)} />
              {repliesOf(c.id).map((r) => (
                <Comment key={r.id} c={r} reply onLike={() => likeComment(r)} />
              ))}
            </View>
          ))
        )}
      </ScrollView>
      <View style={[styles.commentBar, { paddingBottom: insets.bottom + 10 }]}>
        {replyTo ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <T v="small" c={C.muted} style={{ flex: 1 }}>
              Replying to {replyTo.alias}
            </T>
            <Pressable accessibilityRole="button" onPress={() => setReplyTo(null)} hitSlop={8}>
              <T v="small" c={C.pinkL} style={{ fontFamily: F.semi }}>
                Cancel
              </T>
            </Pressable>
          </View>
        ) : null}
        <View style={styles.commentPill}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Add a comment…"
            placeholderTextColor={C.faint}
            style={{ flex: 1, color: C.ink, fontFamily: F.body, fontSize: 15 }}
            multiline
            maxLength={2000}
            accessibilityLabel="Add a comment"
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={send} disabled={!text.trim() || sending}>
            <LinearGradient colors={[C.pink, C.blue]} style={[styles.send, (!text.trim() || sending) && { opacity: 0.4 }]}>
              <Icon name="send" size={16} color="#FFFFFF" stroke={2.2} />
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  ideasRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12, paddingBottom: 12 },
  ideasIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#2E2510', alignItems: 'center', justifyContent: 'center' },
  moreBadge: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(14,12,16,0.55)', alignItems: 'center', justifyContent: 'center' },
  viewerClose: { position: 'absolute', right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  viewerDots: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  viewerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.4)' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#2E2830',
    backgroundColor: C.surf3,
    paddingHorizontal: 16,
    marginTop: 14,
  },
  featured: { marginTop: 14, borderRadius: 24, padding: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  featuredArt: { alignSelf: 'stretch', aspectRatio: 4 / 3, borderRadius: 16, overflow: 'hidden', marginBottom: 14 },
  featuredGlow: { position: 'absolute', right: -60, top: -60, width: 180, height: 180, borderRadius: 90, opacity: 0.35 },
  featuredBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', height: 24, paddingHorizontal: 9, borderRadius: 12, backgroundColor: 'rgba(14,12,16,0.45)' },
  readBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', height: 38, paddingHorizontal: 16, borderRadius: 19, backgroundColor: C.ink, marginTop: 16 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 10 },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 72, padding: 12, borderRadius: 18, backgroundColor: '#151217', borderWidth: 1.5, borderColor: C.line },
  tileIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  guideRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  groupTile: { width: '48%', flexGrow: 1, height: 128, borderRadius: 20, overflow: 'hidden', backgroundColor: C.surf2 },
  groupTileShade: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingTop: 22, paddingBottom: 10 },
  groupRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18, backgroundColor: C.surf3, borderWidth: 1, borderColor: '#221E24' },
  joinBtn: { height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: C.pink, alignItems: 'center', justifyContent: 'center' },
  groupNote: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16, backgroundColor: 'rgba(59,123,255,0.10)', borderWidth: 1, borderColor: 'rgba(59,123,255,0.3)' },
  groupBtn: { flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  groupBtnJoin: { backgroundColor: C.pink },
  groupBtnGhost: { borderWidth: 1.5, borderColor: C.line2 },
  startGroup: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(240,40,122,0.5)', marginBottom: 18 },
  groupPhotoPick: { width: 72, height: 72, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(240,40,122,0.55)', backgroundColor: C.surf3, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  groupPhotoBadge: { position: 'absolute', right: 4, bottom: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(14,12,16,0.75)', alignItems: 'center', justifyContent: 'center' },
  groupEditBtn: { position: 'absolute', right: 16, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(14,12,16,0.6)', flexDirection: 'row', alignItems: 'center', gap: 6 },
  groupInput: { height: 46, borderRadius: 12, borderWidth: 1.5, borderColor: C.line2, backgroundColor: C.surf3, paddingHorizontal: 12, color: C.ink, fontFamily: F.body, fontSize: 15 },
  guideThumb: { width: 76, height: 50, borderRadius: 10, overflow: 'hidden', backgroundColor: C.surf2 },
  sheet: { backgroundColor: '#141116', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, borderWidth: 1, borderColor: C.line },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#3A3439', marginBottom: 12 },
  activity: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  pollOpt: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1.5, borderColor: '#3A3439', overflow: 'hidden' },
  pollFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.06)' },
  pollEdit: { marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: '#151217', borderWidth: 1, borderColor: C.line },
  pollInput: { height: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surf3, color: C.ink, paddingHorizontal: 12, fontFamily: F.body, fontSize: 15, marginBottom: 6 },
  ib: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.surf2, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#151217', borderWidth: 1, borderColor: C.line, borderRadius: 20, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 4, marginTop: 10 },
  actions: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: C.line, marginTop: 12 },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 42, paddingHorizontal: 8 },
  expert: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, padding: 8, borderRadius: 12, backgroundColor: '#111B33' },
  topic: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.surf2, borderWidth: 2, borderColor: '#2E2830', alignItems: 'center', justifyContent: 'center' },
  topicRing: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  composeBar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, padding: 10, paddingLeft: 12, backgroundColor: '#151217', borderWidth: 1, borderColor: C.line, borderRadius: 18 },
  composeIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: C.surf2, alignItems: 'center', justifyContent: 'center' },
  fabWrap: { position: 'absolute', right: 18, bottom: 22, borderRadius: 29, shadowColor: '#7B3CFF', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  fab: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 6 },
  postBtn: { height: 34, paddingHorizontal: 16, borderRadius: 17, justifyContent: 'center' },
  pill: { height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1.5, borderColor: '#3A3439', justifyContent: 'center' },
  titleInput: { marginTop: 18, color: C.ink, fontFamily: F.display, fontSize: 22, lineHeight: 28, padding: 0 },
  bodyInput: { marginTop: 10, minHeight: 90, color: '#D9D2D6', fontFamily: F.body, fontSize: 15, lineHeight: 22, padding: 0, textAlignVertical: 'top', marginBottom: 12 },
  thumb: { width: 92, height: 112, borderRadius: 14, overflow: 'hidden', backgroundColor: C.surf2 },
  thumbAdd: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#4A4148', backgroundColor: C.surf3, alignItems: 'center', justifyContent: 'center' },
  thumbX: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(14,12,16,0.75)', alignItems: 'center', justifyContent: 'center' },
  optCard: { marginTop: 16, backgroundColor: '#151217', borderWidth: 1, borderColor: C.line, borderRadius: 16 },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  maskBtn: { height: 34, paddingHorizontal: 12, borderRadius: 17, justifyContent: 'center' },
  composeFoot: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg },
  bubble: {
    backgroundColor: '#151217',
    borderWidth: 1,
    borderColor: C.line,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  commentBar: { paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg },
  commentPill: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 22, backgroundColor: C.surf2, paddingLeft: 14, paddingRight: 6, paddingVertical: 4 },
  send: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
