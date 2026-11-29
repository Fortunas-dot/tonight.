"""v11 "The Art of It": six lessons from history about lovemaking as a craft (kiss, slow down, seduction, variety, inspiration, say what you want): the masked crew through art history (Egypt, Greece, Rome, India, Japan), then the
swipe, then Tonight. Script: scripts/script-v11-lessons.md. Art: art-v11/ (Nano Banana stills at 2K + Veo animations).
usage (from the ad folder): python scripts/build-v8-art.py   -> out/tonight-ad-v8-art.mp4
Voice: scripts/lines-v11-lessons.txt -> npm run vo -- scripts/lines-v11-lessons.txt vo-v11-lessons en-GB-SoniaNeural +0% -14Hz
Music: a soft piano synthesised here (minor through history, silence at the swipe, major for Tonight)."""
import os, subprocess, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

AD = Path(__file__).resolve().parent.parent
APP = AD.parent
FF = str(AD / 'node_modules/ffmpeg-static/ffmpeg.exe')
ART = AD / 'art-v11'
VO = AD / 'vo-v11-lessons'
WORK = AD / 'parts-v11'; WORK.mkdir(exist_ok=True)
APP_CUT = os.environ.get('APP_CUT') == '1'   # APP_CUT=1: the app's first-open film, without the App Store line
OUT = (APP / 'assets/intro-film.mp4') if APP_CUT else AD / 'out/tonight-ad-v11-lessons.mp4'
W, H, FPS, SR = 720, 1280, 24, 48000
F = 'C:/Windows/Fonts/'
SERIF = lambda s: ImageFont.truetype(F + 'georgia.ttf', s)
SERIF_I = lambda s: ImageFont.truetype(F + 'georgiai.ttf', s)
SERIF_B = lambda s: ImageFont.truetype(F + 'georgiab.ttf', s)
CREAM, GOLD, PINK = (244, 236, 220), (226, 190, 120), (255, 127, 181)
VOLEN = [6.24, 6.95, 8.72, 7.42, 6.91, 6.52, 5.44, 8.98, 2.04]
GRADE = 'eq=contrast=1.05:saturation=1.0,vignette=PI/4.5,noise=alls=9:allf=t+u'

def spaced(d, xy, text, font, fill, spacing=4, anchor_left=True):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill); x += d.textlength(ch, font=font) + spacing
    return x

def overlay(name, label=None, sub=None, big=None, sub_y=None, label_box=False):
    """Transparent PNG: museum label top-left, voice subtitle near the bottom, optional big centred words.
    label_box: a dark band behind the label, for busy backgrounds such as app screenshots."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if label:
        lines = label if isinstance(label, list) else [label]
        y = 120
        if label_box:
            d.rectangle([0, 0, W, y + 38 * len(lines) + 20], fill=(14, 12, 16, 235))
        d.line([(56, y - 18), (110, y - 18)], fill=GOLD + (255,), width=2)
        for i, l in enumerate(lines):
            f = SERIF(26 if i == 0 else 21)
            # soft shadow so it reads on bright frescoes
            for dx, dy in ((2, 2),):
                spaced(d, (56 + dx, y + dy), l.upper(), f, (0, 0, 0, 170), 3)
            spaced(d, (56, y), l.upper(), f, (CREAM if i == 0 else GOLD) + (255,), 3)
            y += 38
    if sub:
        lines = sub if isinstance(sub, list) else [sub]
        f = SERIF_I(32)
        for i, l in enumerate(lines):
            y = (sub_y if sub_y is not None else H - 250) + i * 46
            w = d.textlength(l, font=f)
            d.rectangle([W / 2 - w / 2 - 16, y - 6, W / 2 + w / 2 + 16, y + 42], fill=(0, 0, 0, 150))
            d.text((W / 2, y + 18), l, font=f, fill=CREAM + (255,), anchor='mm')
    if big:
        f = ImageFont.truetype(F + 'segoeuib.ttf', 64)   # has the arrow glyph
        for i, l in enumerate(big):
            d.text((W / 2, H / 2 - 40 + i * 84), l, font=f, fill=CREAM + (255,), anchor='mm')
    p = WORK / f'{name}.png'; im.save(p); return p

parts = []
def render(name, inputs, fc, dur):
    out = WORK / f'{len(parts):02d}-{name}.mp4'
    subprocess.run([FF, '-nostdin', '-v', 'error', '-y', *inputs, '-filter_complex', fc, '-map', '[v]', '-t', f'{dur:.3f}',
                    '-an', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', str(FPS), str(out)], check=True)
    parts.append((out, dur))

def clip(name, src, ss, dur, ov, extra='', fade=0.25):
    render(name, ['-ss', str(ss), '-t', f'{dur:.3f}', '-i', str(src), '-i', str(ov)],
           f'[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS},{extra}{GRADE},'
           f'{"fade=in:d="+str(fade) if fade else "null"}[c];[c][1:v]overlay[v]', dur)

def still(name, img, dur, ov, z0=1.0, z1=1.12, fx=0.5, fy=0.5, fade=0.25):
    """Slow zoom into an artwork (Ken Burns), towards the point (fx, fy)."""
    n = int(dur * FPS)
    zp = (f"zoompan=z='{z0}+({z1}-{z0})*on/{n}':x='(iw-iw/zoom)*{fx}':y='(ih-ih/zoom)*{fy}':d={n}:s={W}x{H}:fps={FPS}")
    render(name, ['-loop', '1', '-t', f'{dur:.3f}', '-i', str(img), '-i', str(ov)],
           f'[0:v]scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560,{zp},{GRADE}{f',fade=in:d={fade}' if fade else ''}[c];[c][1:v]overlay[v]', dur)

def screen(name, png, dur, frm, to, ov):
    render(name, ['-loop', '1', '-framerate', str(FPS), '-t', f'{dur:.3f}', '-i', str(png), '-i', str(ov)],
           f"[0:v]scale={W}:-2,crop={W}:{H}:0:'(ih-{H})*({frm}+({to}-{frm})*t/{dur})',{GRADE},fade=in:d=0.2[c];[c][1:v]overlay[v]", dur)

def card(name, dur, ov, color='0x0E0C10'):
    render(name, ['-f', 'lavfi', '-i', f'color=c={color}:s={W}x{H}:r={FPS}:d={dur:.3f}', '-i', str(ov)],
           f'[0:v]noise=alls=8:allf=t+u[c];[c][1:v]overlay[v]', dur)

# ---------------- timeline: lengths follow the voice
T = []
t = 0.0
def mark(i, lead):
    T.append((i, t + lead))

def bubbles(name, lines, sub):
    """Grey chat bubbles over the phone: today's 'hey / wyd / u up?'."""
    im = Image.open(overlay(name + '-base', sub=sub)).convert('RGBA'); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(F + 'segoeui.ttf', 44)
    y = 420
    for l in lines:
        w = d.textlength(l, font=f) + 60
        d.rounded_rectangle([90, y, 90 + w, y + 88], 44, fill=(58, 56, 60, 235))
        d.text((120, y + 44), l, font=f, fill=(240, 240, 240, 255), anchor='lm'); y += 112
    p = WORK / f'{name}.png'; im.save(p); return p

# hook: lips almost touching + what this film is about
mark(0, 0.5); d = 0.5 + VOLEN[0] + 0.5
ti = Image.new('RGBA', (W, H), (0, 0, 0, 0)); td = ImageDraw.Draw(ti)
for dx, dy, col, col2 in ((3, 3, (0, 0, 0, 200), (0, 0, 0, 200)), (0, 0, GOLD, CREAM)):
    td.text((W / 2 + dx, 250 + dy), 'THE ART OF IT', font=SERIF_B(72), fill=col, anchor='mm')
    td.text((W / 2 + dx, 318 + dy), 'six lessons from history', font=SERIF_I(34), fill=col2, anchor='mm')
f_ = SERIF_I(32)
for i, l in enumerate(['for two thousand years, lovers treated it as an art.', 'something you could learn… and get very good at.']):
    y = H - 250 + i * 46; w = td.textlength(l, font=f_)
    td.rectangle([W / 2 - w / 2 - 16, y - 6, W / 2 + w / 2 + 16, y + 42], fill=(0, 0, 0, 150))
    td.text((W / 2, y + 18), l, font=f_, fill=CREAM, anchor='mm')
tp = WORK / 'o-title.png'; ti.save(tp)
still('hook', ART / '0-hook.jpg', d, tp, 1.0, 1.15, 0.5, 0.45); t += d

lessons = [  # (voice line, image, label, subtitle, zoom to)
    (1, '1-kiss', ['Lesson 1 · the kiss', 'India · Kama Sutra'], ['the Kama Sutra describes dozens of kinds.', 'most people know one.'], (0.5, 0.45)),
    (2, '2-slow', ['Lesson 2 · slow down', 'China · the art of the bedchamber'], ['its first rule?', 'slow down.'], (0.5, 0.5)),
    (3, '3-seduction', ['Lesson 3 · seduction', 'Rome · Ovid, Ars Amatoria'], ['where to touch, what to whisper,', 'how to please.'], (0.5, 0.4)),
    (4, '4-variety', ['Lesson 4 · variety', 'Pompeii · 79 AD'], ['they painted every position they liked.', 'on the walls.'], (0.5, 0.45)),
    (5, '5-inspiration', ['Lesson 5 · inspiration', 'Japan · Edo period'], ['couples kept illustrated pillow books', 'by the bed.'], (0.5, 0.65)),
]
for i, img, label, sub, (fx, fy) in lessons:
    mark(i, 0.3); d = 0.3 + VOLEN[i] + 0.45
    still(img, ART / f'{img}.jpg', d, overlay(f'o-{img}', label, sub), 1.0, 1.22, fx, fy); t += d

# today: grey phone; 'hey', 'wyd', 'u up?' pop up as the voice says them, each with a ping
PINGS = []
lead = 0.4; mark(6, lead)
WORDS_AT = [3.12, 3.75, 4.93]                   # seconds into voice line 6
cuts = [0.0] + [lead + w for w in WORDS_AT] + [lead + VOLEN[6] + 0.5]
shown = [[], ['hey'], ['hey', 'wyd'], ['hey', 'wyd', 'u up?']]
subs = [['and today?', 'we skip every lesson.'], ['hey…'], ['…wyd…'], ['u up?']]
SLOW = 1.25
for k in range(4):
    d = cuts[k + 1] - cuts[k]
    clip(f'today{k}', AD / 'clips/02-phone.mp4', cuts[k] / SLOW, d, bubbles(f'o-today{k}', shown[k], subs[k]),
         extra=f'setpts={SLOW}*PTS,hue=s=0,eq=brightness=-0.08:contrast=1.2,', fade=0.25 if k == 0 else 0)
    if k: PINGS.append(t)
    t += d

# lesson 6: the app
mark(7, 0.3)
d1 = 3.6
screen('want', AD / 'screens/tight/04-boundaries-new.png', d1, 0.3, 1.0,
       overlay('o-want', ['Lesson 6 · say what you want', 'Tonight · today'], ['say what you want,', 'before you match.'], label_box=True)); t += d1
d2 = max(2.6, 0.3 + VOLEN[7] + 0.4 - d1)
screen('guides', AD / 'screens/tight/06-guides.png', d2, 0.05, 0.55,
       overlay('o-guides', None, ['and keep learning: positions, foreplay,', 'what to say in the moment.'])); t += d2
mark(8, 0.5); d = 3.8
icon = Image.open(APP / 'assets/icon.png').convert('RGB').crop((143, 143, 881, 881)).resize((300, 300), Image.LANCZOS)
lum = np.asarray(icon.convert('L'), np.float32)
end = Image.new('RGBA', (W, H), (0, 0, 0, 0)); end.paste(icon, ((W - 300) // 2, 380), Image.fromarray(np.clip((lum - 28) * 5, 0, 255).astype(np.uint8)))
ed = ImageDraw.Draw(end)
ed.text((W / 2, 790), 'tonight.', font=SERIF_B(66), fill=CREAM, anchor='mm')
ed.text((W / 2, 865), 'master the art.', font=SERIF_I(36), fill=GOLD, anchor='mm')
if not APP_CUT: ed.text((W / 2, 935), 'casual dating · on the App Store', font=SERIF(26), fill=PINK, anchor='mm')
ep = WORK / 'o-end.png'; end.save(ep)
card('end', d, ep); t += d
TOTAL = t
print('length', round(TOTAL, 2))
# safety check: voice lines must never overlap (two voices at once) and must fit in the film
cues = sorted((at, at + VOLEN[i], i) for i, at in T)
for (a0, a1, i), (b0, b1, j) in zip(cues, cues[1:]):
    assert a1 <= b0 + 0.01, f'voice line {i} ({a0:.2f}-{a1:.2f}s) overlaps line {j} (starts {b0:.2f}s)'
assert cues[-1][1] <= TOTAL, 'last voice line runs past the end'
print('voice cues:', ', '.join(f'{i}@{a0:.1f}s' for a0, a1, i in cues))

lst = WORK / 'list.txt'
lst.write_text('\n'.join(f"file '{p.as_posix()}'" for p, _ in parts))
pic = WORK / 'picture.mp4'
subprocess.run([FF, '-nostdin', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-c', 'copy', str(pic)], check=True)

# ---------------- music: MUSIC_STYLE below picks a slow sensual beat (default) or the soft piano
N = int(TOTAL * SR); music = np.zeros(N, np.float32)
def note(freq, start, dur=3.0, vel=0.25):
    i = int(start * SR); n = min(int(dur * SR), N - i)
    if n <= 0: return
    tt = np.arange(n) / SR
    tone = sum(np.sin(2 * np.pi * freq * k * tt) * (0.6 ** (k - 1)) for k in range(1, 6))
    env = (1 - np.exp(-tt / 0.006)) * np.exp(-tt / (0.9 + 200 / freq))
    music[i:i + n] += tone * env * vel
midi = lambda m: 440 * 2 ** ((m - 69) / 12)
MINOR = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]      # Am F C G
MAJOR = [[53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64]]      # F C G Am, warmer
history_end = [s for i, s in T if i == 6][0] - 0.5                   # music stops at "Today?"
tonight_start = [s for i, s in T if i == 7][0] - 0.3
bar = 2.4
def play(prog, t0, t1, base_vel):
    k, tt = 0, t0
    while tt < t1 - 0.3:
        ch = prog[k % len(prog)]
        note(midi(ch[0] - 12), tt, 3.5, base_vel * 1.1)                       # bass
        for j, m in enumerate(ch + [ch[1] + 12]):                               # slow arpeggio
            if tt + j * bar / 4 < t1 - 0.2: note(midi(m), tt + j * bar / 4, 2.6, base_vel * (0.8 if j else 1.0))
        k += 1; tt += bar
MUSIC_STYLE = 'beat'   # 'beat' = slow sensual downtempo groove, 'piano' = the soft piano of v8-v10

def groove(t0, t1, level):
    """A slow downtempo beat at 76 bpm: warm pad chords, sub bass, soft kick, rim on 2 and 4, swung hats,
    vinyl crackle. level 0..1 adds parts: <0.4 pad + bass only, then kick, then rim and hats."""
    from scipy.signal import butter, sosfilt
    rng = np.random.default_rng(5)
    beat = 60 / 76; bar = 4 * beat
    lp = lambda x, f: sosfilt(butter(2, f, 'lowpass', fs=SR, output='sos'), x)
    hp = lambda x, f: sosfilt(butter(2, f, 'highpass', fs=SR, output='sos'), x)
    def put(sig, at, g):
        i = int(at * SR); e = min(len(sig), int(t1 * SR) - i, N - i)
        if e > 0: music[i:i + e] += sig[:e] * g
    chords = [[57, 60, 64, 67, 71], [53, 57, 60, 64], [50, 53, 57, 60, 64], [52, 55, 59, 62]]   # Am9 Fmaj7 Dm9 Em7
    roots = [45, 41, 38, 40]
    n_bar = int(bar * SR); tb = np.arange(n_bar) / SR
    pad_env = np.minimum(1, tb / 0.8) * np.minimum(1, (bar - tb) / 0.4)
    kick_n = int(0.4 * SR); tk = np.arange(kick_n) / SR
    kick = np.sin(2 * np.pi * np.cumsum(45 + 80 * np.exp(-tk / 0.04)) / SR) * np.exp(-tk / 0.16)
    rim = hp(rng.standard_normal(int(0.12 * SR)), 1800) * np.exp(-np.arange(int(0.12 * SR)) / SR / 0.035)
    hat = hp(rng.standard_normal(int(0.05 * SR)), 7000) * np.exp(-np.arange(int(0.05 * SR)) / SR / 0.012)
    k, at = 0, t0
    while at < t1 - 0.2:
        ch, root = chords[k % 4], roots[k % 4]
        pad = np.zeros(n_bar)
        for m in ch:                                   # three slightly detuned voices per note = warm pad
            for det in (-0.12, 0, 0.12):
                f = midi(m + det)
                pad += sum(np.sin(2 * np.pi * f * h * tb + det * 7) / h ** 1.6 for h in (1, 2, 3))
        put(lp(pad * pad_env, 1400), at, 0.035)
        for hit, ln in ((0, 1.6), (2.5, 1.2)):         # sub bass on 1 and the 'and' of 3
            nb = int(ln * beat * SR); tt = np.arange(nb) / SR
            put((np.sin(2 * np.pi * midi(root) * tt) + 0.25 * np.sin(4 * np.pi * midi(root) * tt)) * np.minimum(1, tt / 0.02) * np.exp(-tt / 0.9), at + hit * beat, 0.28)
        if level >= 0.4:
            for b in (0, 2, 2.75): put(kick, at + b * beat, 0.6 if b != 2.75 else 0.35)
        if level >= 0.7:
            for b in (1, 3): put(rim, at + b * beat, 0.18)
            for e8 in range(8):
                put(hat, at + e8 * beat / 2 + (0.06 if e8 % 2 else 0), 0.03 if e8 % 2 else 0.05)
        k += 1; at += bar
    # vinyl crackle all the way through this stretch
    i0, i1 = int(t0 * SR), min(N, int(t1 * SR))
    clicks = (rng.random(i1 - i0) < 0.0004) * rng.standard_normal(i1 - i0)
    music[i0:i1] += hp(clicks, 2000) * 0.012

if MUSIC_STYLE == 'beat':
    lesson2 = [s for i, s in T if i == 2][0]
    groove(0.2, lesson2, 0.3)                      # hook + lesson 1: pad and bass only
    groove(lesson2, history_end, 0.8)              # from lesson 2: the full groove
    groove(tonight_start, TOTAL - 0.8, 1.0)        # Tonight: full
else:
    play(MINOR, 0.2, history_end, 0.16)
    play(MAJOR, tonight_start, TOTAL - 0.8, 0.18)
fade = np.ones(N); hs = int(history_end * SR); fade[hs:hs + int(0.12 * SR)] = np.linspace(1, 0, int(0.12 * SR)); fade[hs + int(0.12 * SR):int(tonight_start * SR)] = 0
music *= fade
for pt in PINGS:   # message pings on 'hey', 'wyd', 'u up?'
    i0 = int(pt * SR); n = int(0.35 * SR); tt = np.arange(n) / SR
    music[i0:i0 + n] += ((np.sin(2 * np.pi * 1318 * tt) + 0.6 * np.sin(2 * np.pi * 1976 * tt)) * np.exp(-12 * tt) * 0.35)[:max(0, N - i0)]
for delay, g in ((0.043, 0.3), (0.071, 0.22), (0.113, 0.15), (0.181, 0.1), (0.29, 0.06)):   # hall reverb
    d_ = int(delay * SR); music[d_:] += music[:-d_] * g
mw = WORK / 'music.wav'
with wave.open(str(mw), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(music / max(1e-6, np.abs(music).max()) * 0.8, -1, 1) * 32767).astype(np.int16).tobytes())

# ---------------- mix: music + room tone of the art clips + voice
inputs = ['-i', str(mw)]
chains = [f'[0:a]aformat=channel_layouts=stereo,volume=0.55[mu]']
for k, (i, at) in enumerate(T):
    inputs += ['-i', str(VO / f'{i:02d}.wav')]
    ms = int(at * 1000)
    chains.append(f'[{k + 1}:a]adelay={ms}|{ms},volume=2.0,aecho=0.85:0.6:45|90:0.14|0.07[v{k}]')
fc = ';'.join(chains) + ';[mu]' + ''.join(f'[v{k}]' for k in range(len(T))) + \
     f'amix=inputs={len(T) + 1}:normalize=0,atrim=0:{TOTAL:.3f},afade=out:st={TOTAL - 1.2:.2f}:d=1.2,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]'
audio = WORK / 'audio.wav'
subprocess.run([FF, '-nostdin', '-v', 'error', '-y', *inputs, '-filter_complex', fc, '-map', '[a]', '-ac', '2', str(audio)], check=True)
subprocess.run([FF, '-nostdin', '-v', 'error', '-y', '-i', str(pic), '-i', str(audio), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '28' if APP_CUT else '23', '-preset', 'slow', '-pix_fmt', 'yuv420p',   # final export: ~10x smaller than the work files
               
                '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', str(OUT)], check=True)
print('done', OUT)
