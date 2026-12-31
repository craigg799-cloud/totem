#!/usr/bin/env python3
"""Build a loop GIF from drawing frames, in the same format as every existing TOTEM loop.

    python3 tools/make_loop.py one-arm-row            # art/one-arm-row-start.jpg + -end.jpg -> loops/one-arm-row.gif
    python3 tools/make_loop.py a-start.jpg a-end.jpg loops/a.gif

Frames are 864x1152 JPGs (3:4): white lines on black, no words. Any teal in a frame is dropped, because the app lights
the muscles itself from js/library.js, so a drawing can never light the wrong one. The loop holds the start frame, cross-fades (two 40 ms blend frames) to the end
frame, holds it, and fades back. An optional art/<id>-mid.jpg adds a short mid-rep frame (used by pull-up).
The GIF is then squeezed like the originals: gifsicle -O3 --colors 16 --lossy=60 --resize 384x512.
Needs: Pillow and gifsicle."""
import os, sys, subprocess, tempfile
from PIL import Image, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZE = (864, 1152)


def lines_only(path):
    """Keep the darkest of red, green and blue at each pixel. Teal has almost no red, so it turns black; white stays white."""
    r, g, b = Image.open(path).convert('RGB').split()
    line = ImageChops.darker(ImageChops.darker(r, g), b)
    return line.point(lambda v: max(0, min(255, int((v - 22) * 2)))).convert('RGB')


def frames(start, end, mid=None, hold=650, fade=40, nfade=2):
    load = lambda p: lines_only(p).resize(SIZE, Image.LANCZOS)
    s, e = load(start), load(end)
    m = load(mid) if mid else None
    blend = lambda a, b: [Image.blend(a, b, (i + 1) / (nfade + 1)) for i in range(nfade)]
    if m:  # start -> mid -> end -> mid -> back to start
        seq = [(s, 450)] + [(f, fade) for f in blend(s, m)] + [(m, 120)] + [(f, fade) for f in blend(m, e)] \
            + [(e, 450)] + [(f, fade) for f in blend(e, m)] + [(m, 120)] + [(f, fade) for f in blend(m, s)]
    else:
        seq = [(s, hold)] + [(f, fade) for f in blend(s, e)] + [(e, hold)] + [(f, fade) for f in blend(e, s)]
    return [f for f, _ in seq], [d for _, d in seq]


def build(start, end, out, mid=None):
    fr, du = frames(start, end, mid)
    with tempfile.TemporaryDirectory() as tmp:
        big = os.path.join(tmp, 'big.gif')
        fr[0].save(big, save_all=True, append_images=fr[1:], duration=du, loop=0, optimize=False)
        subprocess.check_call(['gifsicle', '-O3', '--colors', '16', '--lossy=60', '--resize', '384x512', '-o', out, big],
                              stderr=subprocess.DEVNULL)
    print(f'{os.path.relpath(out, ROOT)}  {os.path.getsize(out) // 1024} KB')


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) == 1:
        i = a[0]
        art = f'{ROOT}/art/{i}'
        mid = f'{art}-mid.jpg' if os.path.exists(f'{art}-mid.jpg') else None
        build(f'{art}-start.jpg', f'{art}-end.jpg', f'{ROOT}/loops/{i}.gif', mid)
    elif len(a) == 3:
        build(*a)
    else:
        sys.exit(__doc__)
