"""Tightened copies of the App Store screenshots for the ads: removes the empty band between the store
subtitle and the phone, and the empty top of the phone screen (the notch area), keeping the phone's rounded
top edge. Output: ad/screens/tight/<name>.png + tight.json (where the phone now starts, per image).
usage (from the ad folder): python scripts/tighten-screens.py
All coordinates are for the 1320x2868 iPhone 6.9" store screenshots (phone edge at y~689, notch 759-861)."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

AD = Path(__file__).resolve().parent.parent
STORE = AD.parent / 'store/screenshots/iphone-6.9'
SRC = {p.stem: p for p in sorted(STORE.glob('*.png'))}
SRC['03-discover-lotte'] = AD / 'screens/03-discover-lotte.png'
SRC['04-boundaries-new'] = AD / 'screens/04-boundaries-new.png'
OUT = AD / 'screens/tight'; OUT.mkdir(parents=True, exist_ok=True)

PHONE_EDGE = 689          # outer top edge of the phone
KEEP_TOP = 820            # keep the phone's rounded corners down to here
GAP_AFTER_SUB = 70        # space left under the store subtitle
GAP_BEFORE_APP = 75       # space left above the app's first content

meta = {}
for name, path in SRC.items():
    im = Image.open(path).convert('RGB')
    a = np.asarray(im.convert('L'), np.float32)
    act = np.abs(np.diff(a[:, 300:1020], axis=1)).mean(1)   # how much is going on in each row
    # the quiet run that contains the phone edge: from the end of the subtitle to the app's first content
    y0 = PHONE_EDGE
    while y0 > 300 and act[y0 - 1] < 0.8: y0 -= 1
    y1 = PHONE_EDGE
    while y1 < 1400 and (act[y1] < 0.8 or y1 < 870): y1 += 1
    sub_end, app_start = y0, y1
    # paint the notch out, with the screen colour just beside it
    d = ImageDraw.Draw(im)
    d.rectangle([470, 745, 850, 875], fill=im.getpixel((420, 810)))
    cut_a = (sub_end + GAP_AFTER_SUB, PHONE_EDGE - 10)
    cut_b = (KEEP_TOP, max(KEEP_TOP, app_start - GAP_BEFORE_APP))
    keep = [(0, cut_a[0]), (cut_a[1], cut_b[0]), (cut_b[1], im.height)]
    h = sum(b - a_ for a_, b in keep)
    out = Image.new('RGB', (im.width, h)); y = 0
    for a_, b in keep:
        out.paste(im.crop((0, a_, im.width, b)), (0, y)); y += b - a_
    out.save(OUT / f'{name}.png')
    meta[name] = {'phone_top': cut_a[0], 'removed': im.height - h, 'sub_end': sub_end, 'app_start': app_start}
    print(f'{name}: subtitle ends {sub_end}, app starts {app_start}, removed {im.height - h}px -> {out.size}')
(OUT / 'tight.json').write_text(json.dumps(meta, indent=1))
