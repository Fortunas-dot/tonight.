# Tonight brand-film ads

Everything for the Instagram/TikTok ads (9:16) lives in this folder. The media files are
ignored by git (see `.gitignore`); the scripts and this README are not.

## Versions (in `out/`)

| File | What it is | Build |
|---|---|---|
| `tonight-ad-v2-artsy.mp4` | ~45 s mood film: fast cuts, grain, black-and-white flashes, one-word cards | `npm run build:artsy` |
| `tonight-ad-v3-clear.mp4` | ~51 s, same look plus real App Store screens and a script that explains the app | `npm run build:clear` |
| `tonight-ad-v4-uup.mp4` | ~27 s "u up?": a cringe chat from other apps (hey / wyd / u up? / unsolicited photo / unmatched), a flood of messages, silence, then "say what you want before you match" → boundaries → Lotte → logo. Drawn frame by frame in Python, no Flow clips | `python scripts/build-v4-uup.py` |
| `tonight-ad-v5-body.mp4` | ~32 s "What the body can do": a pink glow that breathes, synthesised breathing + heartbeat speeding up with one word per breath, a deadpan body documentary (600+ muscles, 2 m² of skin, "a fraction explored"), then What you're into, Guides and the logo. No Flow clips | `python scripts/build-v5-body.py` |
| `tonight-ad-v6-climax.mp4` | ~28 s "Come together": breathing only (no other effects) and a glow that build to a climax (21 breaths, words slow → YES.), white flash + rings + a long sighing breath; no word "sex" (Meta), "…wow.", then What you're into, Lotte, Guides and the logo. No Flow clips | `python scripts/build-v6-climax.py` |
| `tonight-ad-v7-split.mp4` | ~28 s "Two phones, one night": split screen, Lotte (top) and Daan (bottom) as realistic Flow clips (Veo 3.1 Lite, refs `flow-upload/lotte-night.jpg`, `daan-home.jpg`, `daan-night.jpg`; Veo Lite takes max 3 refs), timestamps 21:04 → 22:03, Discover + What you're into, then the bar door and the glasses. All 6 clips in `clips-v7/`. Clip 3: Flow put Daan beside her, so only her side is used (x_range); clip 6: only the glasses close-up (the masks became blindfolds) | `python scripts/build-v7-split.py` |
| `tonight-ad-v8-art.mp4` | ~48 s "The Art of Love": the masked crew drawn in Egyptian wall painting, Greek vase, Roman fresco, Indian miniature and Japanese woodblock style (Nano Banana stills, free; 4 animated with Veo), museum-label captions, then "…it was an art" → a grey swipe → the crew in a museum today → app → "make it an art again." Soft piano synthesised in the script. Script + facts: `scripts/script-v8-art.md`; art in `art-v8/` (the Veo museum clip and the start of the Rome clip are not used: artefacts) | `python scripts/build-v8-art.py` |
| `tonight-ad-v9-history.mp4` | ~58 s "A Short History of the Bedroom": the clearer follow-up to v8. Big gold title first, then five numbered chapters of masked lovers (Egypt papyrus, Greek drinking cup, Roman bed with ARS AMATORIA, Indian terrace bed, Japanese kimono), one plain fact each; "for four thousand years, pleasure was an art" → grey phone: "Today? We swipe. We type hey… wyd… u up? And nobody says what they actually want." with the bubbles popping up on the words, plus pings → Tonight → "say what you want in bed… before you match." All stills (Nano Banana, free) with slow zooms. Script + facts: `scripts/script-v9-history.md`; art in `art-v9/` | `python scripts/build-v9-history.py` |
| `tonight-ad-v10-pleasure.mp4` | ~65 s "A Short History of Pleasure": the pleasure/hedonism version (v9 felt too romantic). Hook: "In 186 BC, the Roman Senate banned a party. It had gotten… too wild." Chapters: Roman bacchanal, Pompeii bedroom fresco ("their favourite positions on the walls"), Athens symposium, Kama Sutra ("sixty-four ways to make love"), Japanese pillow pictures; then hey / wyd / u up?; then What you're into (threesomes, kink) and "bring back the party." Not for paid Meta ads. Script + facts: `scripts/script-v10-pleasure.md`; art in `art-v10/` | `python scripts/build-v10-pleasure.py` |
| `tonight-ad-v11-lessons.mp4` | ~68 s "The Art of It": six lessons from history about lovemaking as a craft (1 the kiss · Kama Sutra, 2 slow down · China's art of the bedchamber, 3 seduction · Ovid, 4 variety · Pompeii, 5 inspiration · Japanese pillow books), then "we skip every lesson: hey / wyd / u up?", then lesson 6 = the app (say what you want, Guides: positions, foreplay) and "master the art." Music: a synthesised slow downtempo beat (76 bpm; `MUSIC_STYLE` in the script switches back to the soft piano). Not for paid Meta ads. Script + facts: `scripts/script-v11-lessons.md`; art in `art-v11/` | `python scripts/build-v11-lessons.py` |

`scripts/build-v1-simple.mjs` is the first, plain cut (paths are outdated; kept for reference).

## Folder

- `clips/01…08-*.mp4`: the eight AI clips from Google Flow (720p, 8 s each, with Flow's own music).
  Shots 1–5 come from the Flow project on the first Google account, 6–8 from aymanelfilali19@gmail.com.
- `flow-upload/`: the character and mask images to upload to Flow as references.
- `vo-v1-ava/`, `vo-v2-artsy/`, `vo-v3-clear/`: voice lines `00.wav, 01.wav …`, one per line of the script.
- `scripts/lines-v2-artsy.txt`, `scripts/lines-v3-clear.txt`, `scripts/lines-v4-uup.txt`, `scripts/lines-v5-body.txt`, `scripts/lines-v6-climax.txt`: the spoken script, one line per file.
- App screens come from `../store/screenshots/iphone-6.9/`, the logo from `../assets/icon.png`.
- `screens/03-discover-lotte.png`: the Discover screenshot with demo profile Lotte (bunny mask, night-out photo)
  instead of Daan. Made by `python scripts/discover-woman.py [photo]`; pass another `assets/demo-raw/<name>/masked-N.png` to swap her.
- `screens/04-boundaries-new.png`: the store's "You set the boundaries." frame with the current "What are you after?"
  screen (When / What you're into). Made by `python scripts/make-boundaries.py` from `screens/src/after-full.png`,
  a capture of the app on web (`npx expo start --web`, onboarding step 5) at 440 css px shown 2x, stitched from 3 screenshots.

## Tools (installed here)

- `npm install` → ffmpeg + ffprobe (`node_modules/ffmpeg-static`).
- `python -m venv .venv` then `.venv/Scripts/pip install edge-tts` → free Microsoft neural voices.

## How to change things

- **Words on screen / cut order / timing**: edit the `groups` list in the build script and rebuild.
  Each group is one voice line over a run of segments: `c(clip, from, to, look)` (look = `color`, `bw`, `shift`),
  `screen(png, seconds, fromFrac, toFrac)`, `card([lines], seconds)`, `flash(seconds, color)`.
- **Voice**: edit the lines file, then
  `npm run vo -- scripts/lines-v3-clear.txt vo-v3-clear en-GB-SoniaNeural -15% -14Hz`
  and paste the printed lengths into `VOLEN` in the build script.
  To use a better voice (e.g. ElevenLabs), save each line as `00.wav, 01.wav …` in the vo folder,
  measure them and update `VOLEN`. Don't imitate a real person's voice.
- **Music**: the bed is the clips' own soundtracks crossfaded (`bedSrc`). Swap in a licensed track
  by replacing step 2 in the build script with that file.
- Loudness is normalised to -14 LUFS for Instagram.

## Notes

- The end cards say "now on the App Store": only run the ads once the app is live.
- Flow credits: ~10 per clip on Veo 3.1 Lite; they refill monthly.

## Image ads (`out/images/`)

`python scripts/build-images.py` (or `npm run build:images`) makes every concept in three sizes:
`-4x5` 1080x1350 (feed), `-9x16` 1080x1920 (Stories/Reels, top 260 px and bottom 340 px kept clear of Instagram's UI),
`-1x1` 1080x1080. Fonts are the app's own (Bricolage Grotesque, Inter, from the app's node_modules).

| Concept | Files |
|---|---|
| "u up?" chat → "Keep it casual. Just say what you want first." (+ carousel slide 2: "Tonight asks first." with the new What are you after? screen) | `1-uup-*`, `1-uup-slide2-*` |
| YES. MAYBE. NO. → "Casual dating. Your terms first." | `2-yes-maybe-no-*` |
| Lotte in the bunny mask → "No strings. Just tonight." | `3-mask-*` |
| Carousel: other apps (crossed out) → Tonight (ticks) | `4-before-*`, `4-after-*` |
| Split still of Lotte and Daan at 21:04 → "Free tonight. Keeping it casual." (frames from `clips-v7/`) | `5-split-*` |

No word "sex" anywhere (Meta). Every image says casual dating: in the headline or list, and under the logo ("casual dating · on the App Store", STORE_LINE in the script).

## Tight screenshots (`screens/tight/`)

The App Store screenshots have a big empty band between the store subtitle and the phone, and an empty top
inside the phone (the notch area). In a 9:16 video that reads as black space, so every video and image ad uses
tightened copies: `python scripts/tighten-screens.py` makes `screens/tight/<name>.png` (all 7 store screenshots
plus `03-discover-lotte` and `04-boundaries-new`) and `tight.json` (where the phone now starts).
Re-run it after changing any screenshot, then rebuild the videos. Knobs at the top of the script:
`GAP_AFTER_SUB` (space under the subtitle), `GAP_BEFORE_APP` (space above the app content).

## In-app first-open film

`APP_CUT=1 python scripts/build-v11-lessons.py` builds `../assets/intro-film.mp4`: the v11 film without the
"casual dating · on the App Store" line, smaller (crf 28, ~9 MB). The app plays it once, the first time it's
opened, right after the opening animation (`src/screens/IntroFilm.js`, flag `tonight.introFilmSeen` in
AsyncStorage), with Skip always visible. It uses `expo-video`, a native module: it only works in a new native
build, not via an OTA update. Rebuild the file after changing the v11 film, then make a new build.
