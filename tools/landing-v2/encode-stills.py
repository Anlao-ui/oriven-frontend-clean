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
  'compare':     ('compare',       (0, 0, 1176, 1056), 1400),  # captured with STILLS_HEIGHT=1300: the whole table
  'adsvsads':    ('adsvsads',      (0, 0, 1176, 770), 1200),
  'performance': ('performance',   (0, 0, 1176, 520), 1200),
}
# Single dashboard cards (capture-stills.js 'card-*' shots, 2x PNG of one card).
# name: (source, bottom edge in raw px or None for the whole card)
CARDS = {
  'card-performance': ('card-performance', None),
  'card-attention':   ('card-attention', None),
  'card-next':        ('card-next', 610),     # the first three recommendations
  'card-plan':        ('card-plan', 820),     # this week's tasks, up to the Week 2 box
}
def save(c, name, widths):
    for width, suffix in widths:
        width = min(width, c.width)
        r = c.resize((width, int(round(c.height * width / c.width))), Image.LANCZOS)
        p = os.path.join(OUT, name + suffix + '.webp')
        r.save(p, 'WEBP', quality=84, method=6)
        print(name + suffix, r.size, os.path.getsize(p) // 1024, 'KB')
for name, (src, box, w) in CROPS.items():
    im = Image.open(os.path.join(RAW, src + '.png')).convert('RGB')
    s = im.width / 1176.0
    b = tuple(int(round(v * s)) for v in box)
    b = (b[0], b[1], min(b[2], im.width), min(b[3], im.height))
    save(im.crop(b), name, ((w, ''), (800, '-800')))
for name, (src, bottom) in CARDS.items():
    im = Image.open(os.path.join(RAW, src + '.png')).convert('RGB')
    c = im.crop((0, 0, im.width, min(bottom or im.height, im.height)))
    save(c, name, ((c.width, ''), (c.width // 2, '-1x')))
