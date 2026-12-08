"""Crops the raw app stills (tools/landing-v2/capture-stills.js, 2x PNG of the
content area, 1176 CSS px wide) into the webp files the homepage uses:
assets/home/v2/<name>.webp at the given width, plus <name>-800.webp.
RUN: python tools/landing-v2/encode-stills.py <raw-dir>"""
import os, sys
from PIL import Image
RAW = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'home', 'v2')
os.makedirs(OUT, exist_ok=True)
# name: (source, (left, top, right, bottom) in CSS px, output width)
CROPS = {
  'dashboard':   ('dashboard',     (0, 0, 1176, 690), 1600),
  'platforms':   ('platforms',     (0, 0, 1176, 612), 1600),
  'research':    ('insights',      (0, 0, 1176, 540), 1600),
  'directions':  ('competitive',   (0, 30, 1176, 400), 1200),
  'campaigns':   ('campaigns',     (0, 0, 1176, 640), 1600),
  'simulator':   ('simulator',     (0, 0, 1176, 560), 1200),
  'compare':     ('compare',       (0, 0, 1176, 980), 1400),
  'adsvsads':    ('adsvsads',      (0, 60, 1176, 540), 1200),
  'performance': ('performance',   (0, 50, 1176, 520), 1200),
  'auto-overview': ('auto-overview', (0, 0, 1176, 600), 1400),
  'auto-rules':  ('auto-rules',    (0, 0, 1176, 560), 1200),
}
for name, (src, box, w) in CROPS.items():
    im = Image.open(os.path.join(RAW, src + '.png')).convert('RGB')
    s = im.width / 1176.0
    b = tuple(int(round(v * s)) for v in box)
    b = (b[0], b[1], min(b[2], im.width), min(b[3], im.height))
    c = im.crop(b)
    for width, suffix in ((w, ''), (800, '-800')):
        r = c.resize((width, int(round(c.height * width / c.width))), Image.LANCZOS)
        p = os.path.join(OUT, name + suffix + '.webp')
        r.save(p, 'WEBP', quality=84, method=6)
        print(name + suffix, r.size, os.path.getsize(p) // 1024, 'KB')
