"""Builds every CAMO logo, favicon and app icon from ONE source file.

SOURCE: assets/camo/camo-logo-master.png (the official chameleon, transparent).
To update the logo later: replace that file and run
    python tools/make-logo-assets.py
then  node tools/record-product-films.js   (the product films show the app's logo)
and   node tools/make-og-image.js          (the social share image).

The logo itself is never changed: no colours, no shape, no stretching. Each
output only scales it (Lanczos, premultiplied alpha) into its frame,
centred, aspect ratio kept. The transparent background stays transparent,
except the Apple touch icon (iOS paints transparency black, so it gets the
site's light background).
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'camo', 'camo-logo-master.png')
BG = (252, 251, 254, 255)  # the site background, #FCFBFE


def load():
    im = Image.open(SRC).convert('RGBA')
    # crop to the visible logo (ignores a few near-invisible stray pixels)
    mask = im.getchannel('A').point(lambda a: 255 if a >= 24 else 0)
    return im.crop(mask.getbbox())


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
