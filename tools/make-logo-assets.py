"""Builds every CAMO logo, favicon and app icon from ONE source file.

SOURCE: assets/camo/camo-logo-master.png (the official chameleon, transparent).
To update the logo later: replace that file and run
    python tools/make-logo-assets.py
then  node tools/record-product-films.js   (the product films show the app's logo)
and   node tools/make-og-image.js          (the social share image).

The logo itself is never changed: no colours, no shape, no stretching. Each
output only scales it (Lanczos, premultiplied alpha) into its frame,
centred, aspect ratio kept. The one exception is camo-symbol-large-swap.png,
the colour-swapped twin for the homepage's six-step section (green top,
purple bottom and tail): same pixels, same alpha, only purple and green
traded (see swap()). The transparent background stays transparent,
except the Apple touch icon (iOS paints transparency black, so it gets the
site's light background).
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'camo', 'camo-logo-master.png')
BG = (252, 251, 254, 255)  # the site background, #FCFBFE


def load():
    im = Image.open(SRC).convert('RGBA')
    # crop to the visible logo (ignores a few near-invisible stray pixels)
    mask = im.getchannel('A').point(lambda a: 255 if a >= 24 else 0)
    return im.crop(mask.getbbox())


def swap(logo, lo=140, hi=277):
    """Purple and green traded, nothing else. Each pixel's hue is clamped to
    the logo's own green-to-purple range (140-277 degrees; this keeps the
    yellow-green and violet highlights inside the brand colours, no pink or
    teal) and mirrored around its middle, so green (about 155) becomes purple
    (about 262) and back. Saturation, brightness and alpha stay as they are:
    the shading, the white eye and the transparent background are untouched."""
    im = np.asarray(logo.convert('RGBA')).astype(float) / 255
    rgb, a = im[..., :3], im[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = np.maximum(mx - mn, 1e-9)
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-9), 0)
    v = mx
    hp = ((lo + hi - np.clip(h, lo, hi)) % 360) / 60
    c = v * s
    x = c * (1 - np.abs(hp % 2 - 1))
    z = np.zeros_like(c)
    i = np.floor(hp).astype(int) % 6
    pick = lambda *vals: np.select([i == k for k in range(6)], vals)
    m = v - c
    out = np.dstack([pick(c, x, z, z, x, c) + m, pick(x, c, c, x, z, z) + m, pick(z, z, x, c, c, x) + m, a])
    return Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')


def fit(logo, w, h, pad=0.0, bg=None):
    """The logo scaled to fit w x h (minus pad on every side), centred."""
    aw, ah = w * (1 - 2 * pad), h * (1 - 2 * pad)
    s = min(aw / logo.width, ah / logo.height)
    size = (max(1, round(logo.width * s)), max(1, round(logo.height * s)))
    small = logo.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')
    out = Image.new('RGBA', (w, h), bg or (0, 0, 0, 0))
    out.alpha_composite(small, ((w - size[0]) // 2, (h - size[1]) // 2))
    return out


def save(img, rel):
    p = os.path.join(ROOT, rel)
    img.save(p, optimize=True)
    print('%-40s %dx%d' % (rel, img.width, img.height))


def main():
    logo = load()
    # The in-page logo. Its frame keeps the 11:10 ratio every page already
    # reserves for it (width/height attributes, CSS aspect-ratio), so no
    # layout changes and nothing is stretched.
    save(fit(logo, 264, 240), 'assets/camo/camo-symbol.png')  # up to 88 px wide at 3x
    save(fit(logo, 792, 720), 'assets/camo/camo-symbol-large.png')  # up to 264 px wide at 3x
    # its colour-swapped twin, pixel for pixel on top of it (homepage #how)
    save(fit(swap(logo), 792, 720), 'assets/camo/camo-symbol-large-swap.png')
    # web app / Android icons (manifest) and e-mail logos: square, transparent
    for n in (192, 512):
        save(fit(logo, n, n, pad=0.06), 'assets/camo/camo-icon-%d.png' % n)
    for name in ('camo-mascot-128.png', 'camo-mascot-white-128.png'):
        save(fit(logo, 128, 128, pad=0.04), 'assets/camo/' + name)
    # browser tab: the whole chameleon, edge to edge, so it reads at 16 px
    save(fit(logo, 32, 32), 'assets/favicon-32.png')
    save(fit(logo, 48, 48), 'assets/favicon-48.png')
    ico = [fit(logo, n, n) for n in (16, 32, 48)]
    ico[2].save(os.path.join(ROOT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])
    print('%-40s 16, 32, 48' % 'favicon.ico')
    # iOS home screen: opaque, light background, some breathing room
    save(fit(logo, 180, 180, pad=0.12, bg=BG).convert('RGB'), 'assets/apple-touch-icon.png')


if __name__ == '__main__':
    main()
