# App Store Connect — Tonight: The Secret Society

## Rejection 2 Dec 2026 (build 1.0 (13)) — what changed
- **1.1 Objectionable Content (keywords):** keywords replaced (see Product page). Description line about "sex educators" reworded. Extended review is now on: keep every resubmission clean.
- **2.3.6 Accurate Metadata:** App Information › Age Rating › In-App Controls › Age Assurance and Parental Controls set to **None** (the app has neither). Rating stays 18+.
- **Description rewritten** so it only promises what exists: panic button, plan sharing / check-in timer, icon disguise, hide-from-contacts and mutual private-photo unlock were removed (none were built). "Real people only, no fake profiles" became "Verified members" because of the demo profiles.
- **Review notes rewritten:** the old notes said the example profiles were "clearly labelled" and "cannot be messaged for real". Not true: they are five demo accounts with AI photos that like you back, and the app does not label them. The notes now say so.
- **Build 14 code changes:** spicy photos removed from the Lounge; screenshot blocking on; test buttons and "test build" text removed; onboarding switches that did nothing (contacts, flip-to-hide, quiet notifications, Face ID) replaced by honest info rows; intro film off (`SHOW_INTRO_FILM` in App.js); intents/boundaries renamed (Regular FWB → Something regular, Threesomes → Open to a third, Group & orgies → Open to more, Kink & play → Exploring together, Couples & threesomes → Couples welcome, Kink-friendly → Open-minded; database rows renamed too); Kinks profile field hidden; guides in Kink basics, Positions, Pleasure, Groups & couples and the sexting guide hidden (`HIDDEN_GUIDE_CATS` in data.js); Lounge topic and group Kink 101 → Exploring / Exploring Together.

## Status (23 Nov 2026)
Done in App Store Connect (app ID 6838305613, bundle ID com.fortunas.tonight, SKU tonight-ios-001):
- App record created: **Tonight: The Secret Society**, English (U.S.), full user access
- Subtitle "Take the vow. Meet tonight." · Lifestyle / Social Networking · content rights: third-party content, rights held
- Age rating questionnaire saved → **18+** (dating: yes; graphic sexual content: none — see decision below)
- Version 1.0: promotional text, description, keywords, support URL https://fortunas.nl/tonight/support, copyright "2026 Fortunas"
- App Privacy: privacy policy https://fortunas.nl/tonight/privacy; the answers in App Store Connect are out of date: update them from the “App Privacy” list below, then press Publish.
- Pages live: fortunas.nl/tonight/privacy · /terms · /rules (the Tonight Code) · /support

Still to do (you):
- App Review contact: first/last name + phone (email info@fortunas.nl); demo account; paste the review notes below
- Publish the App Privacy answers once the build matches them
- Screenshots and app icon; subscriptions (skipped for now); a build

Decision: **no explicit media on iOS.** Private photos are suggestive at most, checked by automated moderation; nudity is not allowed anywhere in the iOS app (App Store guideline 1.1.4).

---


Status: DRAFT, values marked ⚠ need your decision before the app record is created.

## App record (permanent once created)

| Field | Proposed | Notes |
| --- | --- | --- |
| Platform | iOS | |
| Name (max 30) | ⚠ **Tonight: Adult Dating** | "Tonight" alone is almost certainly taken. Name must be unique on the App Store. |
| Primary language | English (U.S.) | Add Dutch later as a localisation. |
| Bundle ID | ⚠ **com.fortunas.tonight** | Matches com.fortunas.passportbros / com.fortunas.timewell. Must be registered under Certificates, Identifiers & Profiles first (I can do that too). |
| SKU | tonight-ios-001 | Internal only, never shown. |
| User access | Full access | |

## Product page

**Subtitle (max 30):** Verified. Consent-first. Real.

**Promotional text (max 170):**
Every face is live-verified, you set your boundaries up front, and you only meet people who want the same thing tonight. No bots, no games.

**Description (max 4000):**

Tonight is a dating app for adults who know what they want — and want it to feel safe, respectful and fun.

REAL PEOPLE ONLY
Everyone passes a live selfie check before they can see anyone. No bots, no catfish, no fake profiles.

SAY WHAT YOU WANT
Set your intentions and your boundaries — yes, maybe or no — before you match. We only show you people who fit. Your no's stay private.

GO LIVE TONIGHT
Free tonight? Go live for a few hours and see who else is available right now, nearby. When your window ends, you disappear.

FROM CHAT TO PLAN
Matches stay open for 48 hours. Make a plan together and it stays. No endless small talk, no ghosting.

CONSENT BUILT IN
Every photo arrives blurred until you choose to see it. Private photos only unlock when you both agree, and either of you can switch it off any time.

SAFETY THAT'S FREE FOR EVERYONE
Share your plan with a friend, set a check-in timer, fake a call, or hit the panic button. Ward, our watchdog, has your back. Real people review every report.

DISCRETION BY DEFAULT
Disguise the app icon, get quiet notifications, lock with Face ID, and hide from your contacts. Your location is rounded, never exact. Screenshots of profiles and chats come out blank.

THE LOUNGE & GUIDES
Join a respectful community under an alias, ask questions anonymously, and learn from guides on dating, communication and consent.

BUILT WITH OUR MEMBERS
Vote on ideas and suggest your own — we build what you ask for.

TONIGHT PLUS (optional)
Unlimited live windows, travel mode and incognito. Safety features and seeing who likes you are always free.

Tonight is for adults 18+ only. Everyone agrees to the Tonight Code before joining.

Subscription details: payment is charged to your Apple ID at confirmation of purchase. Subscriptions renew automatically unless cancelled at least 24 hours before the end of the current period. Manage or cancel in your App Store account settings.
Terms: ⚠ [TERMS URL] · Privacy: ⚠ [PRIVACY URL]

**Keywords (max 100, comma-separated, no spaces):**
dating,singles,date,match,verified,safe,nearby,local,chat,romance,relationship,social,vow,members
(97 characters, live in App Store Connect since 2 Dec 2026 after the 1.1 rejection. The old live list had hookup, casual, flirt, fwb, couples, adult. Never put those back. Live description also says "nothing sent uninvited" instead of "nothing explicit uninvited".)

**What's New (first version):** First release.

## App information

| Field | Proposed |
| --- | --- |
| Primary category | Lifestyle |
| Secondary category | Social Networking |
| Content rights | Contains third-party content (user photos & messages) — Yes, you have rights/moderation |
| Age rating | 18+ (see questionnaire below) |
| Support URL | ⚠ [SUPPORT URL] |
| Marketing URL | optional |
| Privacy Policy URL | ⚠ [PRIVACY URL] (required) |
| Copyright | ⚠ 2026 Fortuna |

### Age rating questionnaire (proposed answers)
- Mature or suggestive themes: Frequent/Intense
- Sexual content or nudity: Infrequent/Mild (photos blurred by default; explicit media only by mutual opt-in — see review risk below)
- Profanity or crude humour: Infrequent/Mild
- Alcohol, tobacco or drug use: Infrequent/Mild (drink plans)
- Violence, horror, gambling, medical: None
- User-generated content: Yes · Messaging/chat: Yes · Unrestricted web access: No
- Result: 18+

### App Privacy ("nutrition label") — checked against the app on 25 Nov 2026
All data is **linked to the user**, used for **App Functionality** only, and **not used for tracking**. No ads, no analytics SDK, no crash reporter, no in-app purchases yet.
- Contact info › **Name** (profile first name) · **Email address** (optional: only if you keep your account with email)
- Location › **Coarse location** (the city you type; no GPS)
- Sensitive info › **Sexual orientation / sex life** (optional profile details, boundaries, turn-ons) · **Biometric data** (face check selfie: compared once via AWS Rekognition, then deleted; face masks run on the phone)
- User content › **Photos or videos** (profile photos, Lounge photos) · **Other user content** (bio, prompts, chat messages, Lounge posts and comments, reports) · **Customer support** (support chat)
- Identifiers › **User ID** (account ID; Sign in with Apple ID) · **Device ID** (push notification token)
- Not collected: phone number, precise location, contacts, browsing/search history, purchases, usage data, diagnostics, financial info, health.
When Tonight Plus (in-app purchases) goes live, add Purchases › Purchase history. If you add analytics or crash reporting, add Usage data / Diagnostics.

## In-app purchases (auto-renewable subscriptions)

Subscription group: **Tonight Plus**
| Reference name | Product ID | Duration | Price |
| --- | --- | --- | --- |
| Plus Weekly | com.fortunas.tonight.plus.weekly | 1 week | ⚠ [PRICE] |
| Plus Monthly | com.fortunas.tonight.plus.monthly | 1 month | ⚠ [PRICE] |
Display name: Tonight Plus · Description: Unlimited live windows, travel mode and incognito.

## App Review notes (in App Store Connect since 25 Nov 2026)
Tonight is an 18+ dating app. Every member verifies with a selfie that is matched against their profile photos. Photos in chat are blurred by default;
private-photo sharing requires both users to opt in. Users can report, block and mute from every profile, chat and
Lounge post; reports are reviewed by our team within 24 hours. Membership is by application and reviewed by hand; the demo account below is already accepted. To sign in: on the welcome screen tap “Sign in with email” (under “Already a member?”) and use the demo account (email apple.review@fortunas.nl, password in App Store Connect › App Review Information). Discover, Likes you, Chats and the Ideas board also show clearly labelled example profiles and chats, so new members see how the app works before they have matches; they are not real people and cannot be messaged for real.

## ⚠ App Review risk
Apple Guideline 1.1.4 rejects "overtly sexual or pornographic material". Feeld and Pure are on the App Store, so casual
dating is allowed, but explicit photo exchange is the risky part. Keep the store listing and screenshots free of
nudity and explicit wording, keep the moderation/report/block flows prominent (Guideline 1.2), and be ready to keep
explicit media off on iOS if Review objects.

## Launch checklist (status 24 Nov 2026)

Things that are deliberately "test mode" now and must change before submitting for review:

- [ ] `BLOCK_SCREENSHOTS` in App.js back to `true` (the store listing promises screenshots are blocked).
- [ ] Example people, chats, posts and ideas (src/data.js) show in the app on purpose (owner's choice, 25 Nov 2026). They're labelled as examples; App Review may ask about them, so mention them in the review notes. Likes you takes a `showExamples` prop to switch them off later.
- [ ] Remove "Restart onboarding (test build)" on Me and "Skip for this test build" on the Photos step.
- [x] Verification: only the real AWS Rekognition check counts; no simulated pass (offline or unavailable shows a retry message).
- [x] Sign-in: Sign in with Apple (from build 12). Settings › Your account ties the anonymous account to an Apple ID; Welcome › Sign in with Apple restores it on a new phone. Supabase: Apple provider on (client ID com.fortunas.tonight, users without email allowed), manual linking on.
- [x] Email + password: Settings › Your account › Use email and password (confirmation link), Welcome › Sign in with email, Forgot password (login link). Links open the app via tonight://auth (allowed in Supabase › Auth › URL Configuration).
- [ ] Own email service (SMTP) before launch: Supabase's built-in sender only delivers to team members and a few emails per hour. Set up e.g. Resend/Postmark under Auth › Emails › SMTP Settings; then the templates can be branded.
- [x] Apple token revocation (Guideline 5.1.1(v)): built (edge function apple-auth, table apple_tokens; key “Tonight Sign in with Apple”, Key ID 4HHHD338UA, Team 3YGU32C8C3). Secrets set and checked 25 Nov 2026 (Apple accepts the client secret).
- [x] Moderation: Settings › Team › Moderation (moderators only, `app.moderators`) lists every report with a 24-hour countdown; No violation / Remove post / Ban. Moderators get a push per new report. Banned accounts see "Account suspended" and vanish from Discover. Still to do: keep answering within 24 h (Guideline 1.2).
- [ ] Privacy label: the list under “App Privacy” above now matches the app (25 Nov 2026). Enter it in App Store Connect and press Publish.
- [x] Demo account for App Review: apple.review@fortunas.nl (profile “Sam”, accepted, verified, marked demo). Password only in App Store Connect › App Review Information, not in this repo. Change it after review.
- [ ] Membership review: new profiles wait for a moderator (Settings › Team › Moderation › Applications). The App Review demo account is already accepted; any other test account must be accepted first, or it gets stuck on "Your application is in". Say in the review notes that membership is reviewed by hand. The acceptance rate shown to applicants is the real one (from 30 decisions on); never show a made-up figure.
- [ ] Terms and privacy policy: drafts ready in docs/terms.html and docs/privacy.html. Fill in the [BRACKETS] (legal form, address, KvK, date), have them checked, upload as fortunas.nl/tonight/terms and /privacy. Pages at fortunas.nl/tonight/terms and /privacy describe: anonymous accounts, photo storage, face masks done on the phone, AWS face comparison (selfie deleted after the check), push notifications, account deletion.

Done and live: account deletion (Settings), report and block from profiles, chats and Lounge posts, unmatch, blurred photos released only after a match, explicit first-message filter, Face ID lock, push notifications with discreet previews, private settings table.
