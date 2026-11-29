"""v10 "A Short History of Pleasure": hedonism through history (Roman bacchanal, Pompeii, symposium, Kama Sutra, pillow pictures): the masked crew through art history (Egypt, Greece, Rome, India, Japan), then the
swipe, then Tonight. Script: scripts/script-v10-pleasure.md. Art: art-v10/ (Nano Banana stills at 2K + Veo animations).
usage (from the ad folder): python scripts/build-v8-art.py   -> out/tonight-ad-v8-art.mp4
Voice: scripts/lines-v10-pleasure.txt -> npm run vo -- scripts/lines-v10-pleasure.txt vo-v10-pleasure en-GB-SoniaNeural -8% -14Hz
Music: a soft piano synthesised here (minor through history, silence at the swipe, major for Tonight)."""
import subprocess, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

AD = Path(__file__).resolve().parent.parent
APP = AD.parent
FF = str(AD / 'node_modules/ffmpeg-static/ffmpeg.exe')
ART = AD / 'art-v10'
VO = AD / 'vo-v10-pleasure'
WORK = AD / 'parts-v10'; WORK.mkdir(exist_ok=True)
OUT = AD / 'out/tonight-ad-v10-pleasure.mp4'
W, H, FPS, SR = 720, 1280, 24, 48000
F = 'C:/Windows/Fonts/'
SERIF = lambda s: ImageFont.truetype(F + 'georgia.ttf', s)
SERIF_I = lambda s: ImageFont.truetype(F + 'georgiai.ttf', s)
SERIF_B = lambda s: ImageFont.truetype(F + 'georgiab.ttf', s)
CREAM, GOLD, PINK = (244, 236, 220), (226, 190, 120), (255, 127, 181)
VOLEN = [6.36, 6.08, 6.05, 5.31, 5.06, 5.04, 4.45, 8.41, 7.49, 2.38]
GRADE = 'eq=contrast=1.05:saturation=1.0,vignette=PI/4.5,noise=alls=9:allf=t+u'

def spaced(d, xy, text, font, fill, spacing=4, anchor_left=True):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill); x += d.textlength(ch, font=font) + spacing
    return x

def overlay(name, label=None, sub=None, big=None, sub_y=None):
    """Transparent PNG: museum label top-left, voice subtitle near the bottom, optional big centred words."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if label:
        lines = label if isinstance(label, list) else [label]
        y = 120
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

# title: candlelit lovers + what this film is about, in big gold letters
mark(0, 0.5); d = 0.5 + VOLEN[0] + 0.5
ti = Image.new('RGBA', (W, H), (0, 0, 0, 0)); td = ImageDraw.Draw(ti)
td.text((W / 2, 300), 'A SHORT HISTORY', font=SERIF_B(58), fill=GOLD, anchor='mm')
td.text((W / 2, 372), 'OF PLEASURE', font=SERIF_B(58), fill=GOLD, anchor='mm')
td.line([(W / 2 - 60, 430), (W / 2 + 60, 430)], fill=GOLD, width=2)
f_ = SERIF_I(32)
for i, l in enumerate(['in 186 BC, the Roman Senate banned a party.', 'it had gotten… too wild.']):
    y = H - 250 + i * 46; w = td.textlength(l, font=f_)
    td.rectangle([W / 2 - w / 2 - 16, y - 6, W / 2 + w / 2 + 16, y + 42], fill=(0, 0, 0, 150))
    td.text((W / 2, y + 18), l, font=f_, fill=CREAM, anchor='mm')
tp = WORK / 'o-title.png'; ti.save(tp)
still('title', ART / '0-title.jpg', d, tp, 1.18, 1.3, 0.5, 0.25); t += d   # zoomed in: cuts off a plaque at the bottom

chapters = [  # (voice line, image, label, subtitle, zoom to)
    (1, '1-rome', ['I · Rome · 186 BC', 'the Bacchanalia'], ['wine, music, masks…', '…and nights that went on until morning.'], (0.5, 0.5)),
    (2, '2-pompeii', ['II · Pompeii · 79 AD', 'bedroom fresco'], ['they painted their favourite positions', 'on the walls. you can still see them.'], (0.5, 0.5)),
    (3, '3-athens', ['III · Athens · 400 BC', 'the symposium'], ['the drinking party ran all night…', '…and it didn’t end with drinking.'], (0.5, 0.5)),
    (4, '4-india', ['IV · India · 3rd century', 'Kama Sutra'], ['sixty-four ways to make love.', 'in detail.'], (0.5, 0.55)),
    (5, '5-japan', ['V · Edo · Japan', '"pillow pictures"'], ['kept by the bed…', '…for inspiration.'], (0.5, 0.5)),
]
for i, img, label, sub, (fx, fy) in chapters:
    mark(i, 0.3); d = 0.3 + VOLEN[i] + 0.45
    still(img, ART / f'{img}.jpg', d, overlay(f'o-{img}', label, sub), 1.0, 1.22, fx, fy); t += d

# montage while "for four thousand years, pleasure was an art."
mark(6, 0.05)
per = (VOLEN[6] + 0.4) / 5
for k, img in enumerate(['1-rome', '2-pompeii', '3-athens', '4-india', '5-japan']):
    still(f'flash{k}', ART / f'{img}.jpg', per, overlay(f'o-flash{k}', sub=['for thousands of years, people', 'celebrated pleasure. openly.']), 1.15, 1.3, 0.5, 0.45, fade=0); t += per

# today: grey phone; 'hey', 'wyd', 'u up?' pop up as the voice says them, each with a message ping
PINGS = []
lead = 0.4; mark(7, lead)
WORDS_AT = [2.9, 3.7, 4.9]                      # seconds into voice line 7 (hey / wyd / u up?)
cuts = [0.0] + [lead + w for w in WORDS_AT] + [lead + VOLEN[7] + 0.45]
shown = [[], ['hey'], ['hey', 'wyd'], ['hey', 'wyd', 'u up?']]
subs = [['today? we swipe.', 'we type…'], ['we type… hey…'], ['…wyd…'], ['u up?', 'and nobody says what they actually want.']]
SLOW = 1.25                                     # the phone clip is a bit short: play it slightly slower
for k in range(4):
    d = cuts[k + 1] - cuts[k]
    clip(f'today{k}', AD / 'clips/02-phone.mp4', cuts[k] / SLOW, d, bubbles(f'o-today{k}', shown[k], subs[k]),
         extra=f'setpts={SLOW}*PTS,hue=s=0,eq=brightness=-0.08:contrast=1.2,', fade=0.25 if k == 0 else 0)
    if k: PINGS.append(t)
    t += d

# Tonight
mark(8, 0.3)
still('party', ART / '0-title.jpg', 2.0, overlay('o-party', ['Tonight · today', 'members only'], 'Tonight is for people who do.'), 1.3, 1.4, 0.5, 0.3); t += 2.0
d = max(2.4, 0.3 + VOLEN[8] + 0.4 - 2.0)
screen('want', AD / 'screens/tight/04-boundaries-new.png', d, 0.3, 1.0, overlay('o-want', sub=['one night, threesomes, kink…', 'say what you’re into, before you match.'], sub_y=60)); t += d
mark(9, 0.5); d = 3.8
icon = Image.open(APP / 'assets/icon.png').convert('RGB').crop((143, 143, 881, 881)).resize((300, 300), Image.LANCZOS)
lum = np.asarray(icon.convert('L'), np.float32)
end = Image.new('RGBA', (W, H), (0, 0, 0, 0)); end.paste(icon, ((W - 300) // 2, 380), Image.fromarray(np.clip((lum - 28) * 5, 0, 255).astype(np.uint8)))
ed = ImageDraw.Draw(end)
ed.text((W / 2, 790), 'tonight.', font=SERIF_B(66), fill=CREAM, anchor='mm')
ed.text((W / 2, 865), 'bring back the party.', font=SERIF_I(36), fill=GOLD, anchor='mm')
ed.text((W / 2, 935), 'casual dating · on the App Store', font=SERIF(26), fill=PINK, anchor='mm')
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

# ---------------- music: a soft, slow piano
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
history_end = [s for i, s in T if i == 7][0] - 0.5                   # music stops at "Today?"
tonight_start = [s for i, s in T if i == 8][0] - 0.3
bar = 2.4
def play(prog, t0, t1, base_vel):
    k, tt = 0, t0
    while tt < t1 - 0.3:
        ch = prog[k % len(prog)]
        note(midi(ch[0] - 12), tt, 3.5, base_vel * 1.1)                       # bass
        for j, m in enumerate(ch + [ch[1] + 12]):                               # slow arpeggio
            if tt + j * bar / 4 < t1 - 0.2: note(midi(m), tt + j * bar / 4, 2.6, base_vel * (0.8 if j else 1.0))
        k += 1; tt += bar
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
subprocess.run([FF, '-nostdin', '-v', 'error', '-y', '-i', str(pic), '-i', str(audio), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '23', '-preset', 'slow', '-pix_fmt', 'yuv420p',   # final export: ~10x smaller than the work files
               
                '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', str(OUT)], check=True)
print('done', OUT)
