"""v8 "The Art of Love": the masked crew through art history (Egypt, Greece, Rome, India, Japan), then the
swipe, then Tonight. Script: scripts/script-v8-art.md. Art: art-v8/ (Nano Banana stills at 2K + Veo animations).
usage (from the ad folder): python scripts/build-v8-art.py   -> out/tonight-ad-v8-art.mp4
Voice: scripts/lines-v8-art.txt -> npm run vo -- scripts/lines-v8-art.txt vo-v8-art en-GB-SoniaNeural -16% -14Hz
Music: a soft piano synthesised here (minor through history, silence at the swipe, major for Tonight)."""
import subprocess, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

AD = Path(__file__).resolve().parent.parent
APP = AD.parent
FF = str(AD / 'node_modules/ffmpeg-static/ffmpeg.exe')
ART = AD / 'art-v8'
VO = AD / 'vo-v8-art'
WORK = AD / 'parts-v8'; WORK.mkdir(exist_ok=True)
OUT = AD / 'out/tonight-ad-v8-art.mp4'
W, H, FPS, SR = 720, 1280, 24, 48000
F = 'C:/Windows/Fonts/'
SERIF = lambda s: ImageFont.truetype(F + 'georgia.ttf', s)
SERIF_I = lambda s: ImageFont.truetype(F + 'georgiai.ttf', s)
SERIF_B = lambda s: ImageFont.truetype(F + 'georgiab.ttf', s)
CREAM, GOLD, PINK = (244, 236, 220), (226, 190, 120), (255, 127, 181)
VOLEN = [4.65, 2.71, 4.47, 9.1, 3.5, 1.42, 0.99, 2.96, 7.27, 2.61]
GRADE = 'eq=contrast=1.05:saturation=1.0,vignette=PI/4.5,noise=alls=9:allf=t+u'

def spaced(d, xy, text, font, fill, spacing=4, anchor_left=True):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill); x += d.textlength(ch, font=font) + spacing
    return x

def overlay(name, label=None, sub=None, big=None):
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
            y = H - 250 + i * 46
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

def clip(name, src, ss, dur, ov, extra=''):
    render(name, ['-ss', str(ss), '-t', f'{dur:.3f}', '-i', str(src), '-i', str(ov)],
           f'[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS},{extra}{GRADE},'
           f'fade=in:d=0.25[c];[c][1:v]overlay[v]', dur)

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

# ---------------- timeline: each part is (voice line, lead-in), lengths follow the voice
T = []          # (start time of voice line)
t = 0.0
def mark(i, lead):
    T.append((i, t + lead))

mark(0, 0.4); d = 0.4 + VOLEN[0] + 0.55
clip('egypt', ART / '1-egypt.mp4', 0.0, d, overlay('o-egypt', ['Egypt · 1150 BC', 'wall painting'],
     ['people have been making art about desire…', '…for as long as there’s been art.'])); t += d
mark(1, 0.3); d = 0.3 + VOLEN[1] + 0.6
clip('greece', ART / '2-greece.mp4', 0.5, d, overlay('o-greece', ['Athens · 500 BC', 'black-figure vase'],
     ['the Greeks painted it', 'on their wine cups.'])); t += d
mark(2, 0.3); d = 0.3 + VOLEN[2] + 0.6
clip('rome', ART / '3-rome.mp4', 2.6, d, overlay('o-rome', ['Rome · 2 AD', 'Ovid · Ars Amatoria'],
     ['a Roman poet wrote a whole handbook…', '…and called it The Art of Love.'])); t += d
mark(3, 0.3); d = 0.3 + VOLEN[3] + 0.5
still('india', ART / '4-india.jpg', d, overlay('o-india', ['India · 3rd century', 'Kama Sutra · 64 arts'],
      ['sixty-four arts: music, perfume, poetry…', '…and pleasure among them.']), 1.0, 1.35, 0.5, 0.42); t += d
mark(4, 0.3); d = 0.3 + VOLEN[4] + 0.5
clip('japan', ART / '5-japan.mp4', 0.3, d, overlay('o-japan', ['Edo · Japan', 'woodblock print'],
     ['in Japan, even the great masters', 'painted it.'])); t += d
# montage: the five artworks flash past
mark(5, 0.05)
for k, img in enumerate(['1-egypt', '2-greece', '3-rome', '4-india', '5-japan']):
    still(f'flash{k}', ART / f'{img}.jpg', 0.32, overlay(f'o-flash{k}', sub='for most of history…'), 1.15, 1.25, 0.5, 0.45, fade=0); t += 0.32
mark(6, 0.15); d = 1.5
clip('phone', AD / 'clips/02-phone.mp4', 0.5, d, overlay('o-phone', sub='…it was an art.')); t += d
mark(7, 0.3); d = 0.3 + VOLEN[7] + 0.5
clip('swipe', AD / 'clips/02-phone.mp4', 3.0, d, overlay('o-swipe', big=['→  →  →  →'], sub=['somewhere along the way…', '…it became a swipe.']),
     extra='hue=s=0,eq=brightness=-0.05:contrast=1.2,'); t += d
mark(8, 0.3)
still('museum', ART / '6-museum.jpg', 3.4, overlay('o-museum', ['Tonight · today', 'members only'], 'Tonight brings the art back.'), 1.0, 1.15, 0.5, 0.35); t += 3.4
screen('want', AD / 'screens/tight/04-boundaries-new.png', 2.2, 0.2, 0.55, overlay('o-want', sub='say what you want.')); t += 2.2
d = max(2.3, VOLEN[8] + 0.3 + 0.4 - 5.6)
screen('guides', AD / 'screens/tight/06-guides.png', d, 0.05, 0.45, overlay('o-guides', sub=['explore it with someone', 'just as curious.'])); t += d
mark(9, 0.6); d = 4.0
icon = Image.open(APP / 'assets/icon.png').convert('RGB').crop((143, 143, 881, 881)).resize((300, 300), Image.LANCZOS)
lum = np.asarray(icon.convert('L'), np.float32)
end = Image.new('RGBA', (W, H), (0, 0, 0, 0)); end.paste(icon, ((W - 300) // 2, 380), Image.fromarray(np.clip((lum - 28) * 5, 0, 255).astype(np.uint8)))
ed = ImageDraw.Draw(end)
ed.text((W / 2, 790), 'tonight.', font=SERIF_B(66), fill=CREAM, anchor='mm')
ed.text((W / 2, 865), 'make it an art again.', font=SERIF_I(36), fill=GOLD, anchor='mm')
ed.text((W / 2, 935), 'casual dating · on the App Store', font=SERIF(26), fill=PINK, anchor='mm')
ep = WORK / 'o-end.png'; end.save(ep)
card('end', d, ep); t += d
TOTAL = t
print('length', round(TOTAL, 2))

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
history_end = [s for i, s in T if i == 6][0] - 0.05                  # music stops at "…it was an art."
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
