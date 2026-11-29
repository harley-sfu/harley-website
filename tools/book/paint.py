"""Ink the Harley: turn the passes from scene.py into drawn frames, in pen and brown washes.

    python3 tools/book/paint.py tools/book/out [frames=0,22,43] [dest=assets/img/book] [q=82] [png=1]

The manner is the manga look of Ty's kitchen site (personal-site/lookdev/looks.py: a pen line with uneven pressure, the light
reduced to shapes, hand-ruled hatching in the shadows, paper showing where a wash does not quite meet its line), kept to
brownscale: sepia ink, parchment, and a light, a middle and a dark umber for each material. No other colour.
The hole in the medallion is cut out of the picture, so the page's own rings show through it.
"""
import json
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

D = sys.argv[1] if len(sys.argv) > 1 else "tools/book/out"
OPT = dict(a.split("=", 1) for a in sys.argv[2:] if "=" in a)
DEST = OPT.get("dest", "assets/img/book")
Q = int(OPT.get("q", 82))

INK = np.array([34, 23, 14], np.float32)
PAPER = np.array([240, 230, 208], np.float32)
#            light              middle             dark (in shadow)
WASH = {
    1: ((150, 106, 68), (116, 77, 46), (76, 48, 28)),        # leather
    2: ((238, 216, 162), (207, 170, 102), (158, 121, 64)),   # gilt and brass
    3: ((214, 152, 112), (146, 78, 48), (98, 50, 31)),       # the bosses: burnt sienna
    4: ((244, 235, 214), (228, 214, 184), (186, 168, 132)),  # the cut edges of the leaves
    5: ((244, 236, 216), (240, 230, 208), (206, 190, 158)),  # the first leaf
    6: ((214, 190, 150), (196, 170, 128), (150, 124, 88)),   # endpaper
    7: ((170, 84, 58), (128, 56, 38), (84, 36, 25)),         # ribbon
    8: ((132, 92, 58), (100, 66, 40), (66, 42, 25)),         # turn-ins
}
RNG = np.random.default_rng(7)


def img(name, i, mode="L"):
    return np.asarray(Image.open(f"{D}/passes/{name}_{i:04d}.png").convert(mode), np.float32) / 255


def noise(h, w, cell, lo=0.0, hi=1.0, seed=None):
    r = np.random.default_rng(seed) if seed is not None else RNG
    small = r.random((max(2, h // cell + 2), max(2, w // cell + 2))).astype(np.float32)
    im = Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return lo + (hi - lo) * np.asarray(im, np.float32) / 255


def streaks(h, w, long_, short, lo, hi, seed):
    r = np.random.default_rng(seed)
    im = Image.fromarray((r.random((max(2, h // short + 2), max(2, w // long_ + 2))) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return lo + (hi - lo) * np.asarray(im, np.float32) / 255


def blur(a, r):
    return ndi.gaussian_filter(a, r) if r > 0 else a


def warp(a, dx, dy):
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    return a[np.clip((yy + dy).round().astype(np.int32), 0, h - 1), np.clip((xx + dx).round().astype(np.int32), 0, w - 1)]


def hatch(h, w, u, angle, pitch, width, gap, seed):
    """Hand-ruled hatching: parallel pen lines that swell, thin out and break (after looks.py)."""
    rng = np.random.default_rng(seed)
    t = np.radians(angle)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    al, ac = xx * np.cos(t) + yy * np.sin(t), -xx * np.sin(t) + yy * np.cos(t)
    p = pitch * u
    n = int((h + w) / p) + 8
    i = np.clip(np.floor(ac / p).astype(np.int32) + n, 0, 2 * n - 1)
    r = lambda lo, hi: rng.uniform(lo, hi, 2 * n).astype(np.float32)[i]
    fb = (ac / p - np.floor(ac / p) - 0.5 + r(-0.16, 0.16)) * p + 0.9 * u * np.sin(al / (90 * u) + r(0, 6.3))
    press = 0.5 + 0.5 * np.sin(al / (61 * u) + r(0, 6.3)) * np.sin(al / (23 * u) + r(0, 6.3))
    wd = width * u * r(0.7, 1.25) * np.clip((press - gap) / (1 - gap) + 0.35, 0, 1.2) * (press > gap * 0.5)
    return np.clip((wd / 2 - np.abs(fb)) / (0.8 * u) + 0.5, 0, 1)


def paint(i):
    shade, ao, alpha, line = img("shade", i), img("ao", i), img("alpha", i), img("line", i)
    tool = img("tool", i, "RGB")
    reg = np.rint(img("idx", i) * 10).astype(np.int32)
    h, w = shade.shape
    u = w / 1400 * 1.25                                    # sizes below are for a frame 1120 px wide
    suffix = OPT.get("suffix", "")
    inside = alpha > 0.5

    # the hand: everything drifts a pixel or so, the same way in every frame so the drawing does not boil
    wx, wy = noise(h, w, int(90 * u), -1, 1, seed=1) * 1.3 * u, noise(h, w, int(90 * u), -1, 1, seed=2) * 1.3 * u
    shade, ao, line, tool = warp(shade, wx, wy), warp(ao, wx, wy), warp(line, wx, wy), warp(tool, wx, wy)

    # the light as shapes: lit, form shadow, and the few places that catch the lamp
    lit = shade / max(1e-3, np.percentile(shade[inside], 99.0)) if inside.any() else shade
    sh = (blur((lit < float(OPT.get("thr", 0.6))).astype(np.float32) * inside, 2.2 * u) > 0.5)
    deep = sh & (blur(ao, 2 * u) < 0.62)
    around = blur(lit * inside, 14 * u) / np.maximum(blur(inside.astype(np.float32), 14 * u), 1e-3)
    hi = (blur((lit > around * 1.07).astype(np.float32), 1.2 * u) > 0.5) & ~sh       # what faces the lamp more than its surroundings do

    gilt_t, well, blind = tool[..., 0], tool[..., 1] > 0.5, tool[..., 2]
    leather = reg == 1
    gilt_on = np.clip(gilt_t * 1.25, 0, 1) * leather

    # washes: one flat colour per material and light, laid in with a marker (streaks along the stroke, blotches), not quite to the line
    col = np.zeros((h, w, 3), np.float32) + PAPER
    st = streaks(h, w, int(150 * u), int(5 * u), 0.90, 1.05, seed=11) * noise(h, w, int(70 * u), 0.93, 1.05, seed=12)
    for k, (light, mid, dark) in WASH.items():
        m = reg == k
        if not m.any():
            continue
        c = np.where(sh[..., None], np.array(dark, np.float32), np.array(mid, np.float32))
        if k in (2, 3, 7):
            c = np.where(hi[..., None], np.array(light, np.float32), c)
        col = np.where(m[..., None], c, col)
    # leather: rubbed pale along the board edges and on a few patches, as an old binding is; darker toward the joint
    edge_d = ndi.distance_transform_edt(leather)
    rub = np.clip(1 - edge_d / (14 * u), 0, 1) * noise(h, w, int(26 * u), 0.2, 1.0, seed=21) + (noise(h, w, int(120 * u), 0, 1, seed=22) > 0.74) * 0.35
    light_l, mid_l = np.array(WASH[1][0], np.float32), np.array(WASH[1][1], np.float32)
    col = np.where((leather & ~sh)[..., None], col + (light_l - mid_l) * np.clip(rub, 0, 1)[..., None] * 0.8, col)
    soft = 1 + (st - 1) * 0.22                             # paper and metal take the marker more evenly than leather does
    col = col * np.where(np.isin(reg, (1, 8))[..., None], st[..., None], np.where(reg[..., None] > 0, soft[..., None], 1.0))
    # gold leaf in the tooling, a little worn; blind lines a tone darker than the leather
    worn = noise(h, w, int(9 * u), 0.55, 1.15, seed=31)
    g_col = np.where(sh[..., None], np.array(WASH[2][2], np.float32), np.array(WASH[2][1], np.float32))
    col = col + (g_col - col) * (gilt_on * np.clip(worn, 0, 1))[..., None]
    col = col * (1 - 0.34 * (blind * leather))[..., None]
    # where the wash misses the line, paper shows: a thin ragged margin just inside every outline
    miss = (blur(line, 1.4 * u) > 0.2) & (noise(h, w, int(14 * u), 0, 1, seed=41) > 0.58) & (line < 0.25)
    col = np.where((miss & (reg != 1))[..., None], col * 0.35 + PAPER * 0.65, col)

    # ink: K is how much pen is on the paper
    K = np.zeros((h, w), np.float32)
    # leather grain: a fine stipple, and a few creases by the joint
    pores = (noise(h, w, max(2, int(2.2 * u)), 0, 1, seed=51) > 0.86) & (noise(h, w, int(40 * u), 0, 1, seed=52) > 0.35)
    K = np.maximum(K, pores * leather * (1 - gilt_on) * 0.30)
    # hatching: the form shadow ruled by hand; cross-hatched in the deep places
    h1 = hatch(h, w, u, -52, 6.2, 1.5, 0.18, 5)
    h2 = hatch(h, w, u, 38, 6.8, 1.3, 0.3, 9)
    K = np.maximum(K, h1 * sh * (reg > 0) * np.where(leather, 0.75, 0.9))
    K = np.maximum(K, h2 * deep * (reg > 0) * 0.85)
    # the cut edges of the leaves: fine lines along the gatherings, drawn loosely
    pg = hatch(h, w, u, 88, 3.4, 0.9, 0.45, 13)
    K = np.maximum(K, pg * (reg == 4) * 0.55)
    # an edge to the gold: a thin line where leaf meets leather
    gx, gy = np.gradient(blur(gilt_t, 0.6 * u))
    K = np.maximum(K, np.clip(np.hypot(gx, gy) * 2.6 - 0.12, 0, 1) * leather * 0.62)
    # the pen line itself: heavier on the outside of the book, uneven pressure
    contour = np.clip(np.hypot(*np.gradient(blur(alpha, 1.0 * u))) * 4, 0, 1)
    pr = noise(h, w, int(110 * u), 0.72, 1.25, seed=61)
    pen = blur(np.maximum(ndi.maximum_filter(line, size=max(1, int(round(1.0 * u)))), ndi.maximum_filter(contour, size=max(1, int(round(2.2 * u))))) * pr, 0.75 * u)
    pen = np.clip((pen - 0.34) / 0.16, 0, 1)
    K = 1 - (1 - K) * (1 - pen)

    grain = noise(h, w, max(2, int(3 * u)), 0.965, 1.0, seed=71) * noise(h, w, int(220 * u), 0.97, 1.0, seed=72)
    out = (col * (1 - K[..., None]) + INK * K[..., None]) * grain[..., None]
    a = np.clip(np.maximum(alpha, pen * (blur(alpha, 2 * u) > 0.02)), 0, 1) * (1 - blur(well.astype(np.float32), 0.7 * u) * (reg <= 1))
    a = np.where(well & leather, 0.0, a)
    rgba = np.dstack([np.clip(out, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def main():
    frames = json.load(open(f"{D}/frames.json")); meta = json.load(open(f"{D}/meta.json"))
    which = [int(x) for x in OPT["frames"].split(",")] if "frames" in OPT else sorted(int(k) for k in frames)
    os.makedirs(DEST, exist_ok=True)
    for i in which:
        im = paint(i)
        if OPT.get("png"):
            im.save(f"{D}/inked_{i:04d}.png")
        else:
            im.save(f"{DEST}/book-{i:02d}.webp", quality=Q, method=6)
        print("inked", i)
    if not OPT.get("png"):
        js = dict(w=meta["w"], h=meta["h"], turn=meta["turn"], last=meta["last"], frames=[frames[str(i)] for i in sorted(int(k) for k in frames)])
        open(f"{DEST}/frames.js", "w").write("/* written by tools/book/paint.py: where the cover's face and the first leaf are in each inked frame */\nwindow.HARLEY_BOOK = " + json.dumps(js, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main()
