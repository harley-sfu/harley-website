"""Ink the shelves: turn the passes from scene.py into drawn sprites, in pen and brown washes, and write them for the page.

    python3 tools/shelf/paint.py tools/shelf/out [dest=assets/img/shelf] [cell=120] [q=84] [png=1]

The manner is that of tools/book/paint.py (the cover book): a pen line with uneven pressure that wanders a pixel, the lamp's
light reduced to flat shapes, hand-ruled hatching in the shadows, washes laid in with a marker that streak along the stroke
and do not quite meet the line. Brownscale only: sepia ink, parchment, and umber washes.

What is written:
  spines.webp   twelve spines side by side, each in a cell `cell` wide and 6 cells tall. The spine fills its cell: the cell is
                the box the page draws the book into, and the page paints the data bands over 7.5%..92.5% of its height,
                multiplied into the vellum so the pen and the grain stay on top. The vellum is drawn at the tone NEUTRAL;
                the page multiplies it by each book's own tone.
  back.webp     the back of one bay, tiling left to right; its height is the height of the recess
  board.webp    the shelf board's front, tiling left to right, with the shadow it throws on the wall under it
  post.webp     an upright of the case, tiling top to bottom
  shelf.js      the manifest the page reads (window.HARLEY_SHELF)
"""
import hashlib
import json
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

D = sys.argv[1] if len(sys.argv) > 1 else "tools/shelf/out"
OPT = dict(a.split("=", 1) for a in sys.argv[2:] if "=" in a)
DEST = OPT.get("dest", "assets/img/shelf")
Q = int(OPT.get("q", 84))
CELL = int(OPT.get("cell", 120))

INK = np.array([38, 25, 15], np.float32)
NEUTRAL = np.array([241, 231, 208], np.float32)            # the vellum tone the spines are drawn at (#f1e7d0)
#                light              middle             shadow
VELLUM = ((246, 238, 218), (232, 218, 188), (196, 172, 132))
STAIN = ((228, 210, 172), (212, 188, 146), (176, 150, 108))
GRIME = (128, 96, 60)
THONG = ((176, 142, 100), (140, 106, 70), (100, 72, 46))
WOOD = ((128, 88, 56), (92, 62, 38), (58, 38, 23))
WOOD_D = ((78, 54, 34), (56, 38, 24), (34, 23, 14))


def load(part, name, mode="L"):
    return np.asarray(Image.open(f"{D}/{part}/{name}_0000.png").convert(mode), np.float32) / 255


def noise(h, w, cell, lo=0.0, hi=1.0, seed=0):
    r = np.random.default_rng(seed)
    small = r.random((max(2, h // max(1, cell) + 2), max(2, w // max(1, cell) + 2))).astype(np.float32)
    im = Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return lo + (hi - lo) * np.asarray(im, np.float32) / 255


def streaks(h, w, along_y, long_, short, lo, hi, seed):
    """Marker streaks: long along the stroke, short across it."""
    r = np.random.default_rng(seed)
    gh, gw = (max(2, h // long_ + 2), max(2, w // short + 2)) if along_y else (max(2, h // short + 2), max(2, w // long_ + 2))
    im = Image.fromarray((r.random((gh, gw)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return lo + (hi - lo) * np.asarray(im, np.float32) / 255


def blur(a, r):
    return ndi.gaussian_filter(a, r) if r > 0 else a


def warp(a, dx, dy):
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    return a[np.clip((yy + dy).round().astype(np.int32), 0, h - 1), np.clip((xx + dx).round().astype(np.int32), 0, w - 1)]


def hatch(h, w, u, angle, pitch, width, gap, seed):
    """Hand-ruled hatching: parallel pen lines that swell, thin out and break (as in tools/book/paint.py)."""
    rng = np.random.default_rng(seed)
    t = np.radians(angle)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    al, ac = xx * np.cos(t) + yy * np.sin(t), -xx * np.sin(t) + yy * np.cos(t)
    p = pitch * u
    n = int((h + w) / p) + 8
    i = np.clip(np.floor(ac / p).astype(np.int32) + n, 0, 2 * n - 1)
    r = lambda lo, hi: rng.uniform(lo, hi, 2 * n).astype(np.float32)[i]
    fb = (ac / p - np.floor(ac / p) - 0.5 + r(-0.12, 0.12)) * p + 0.6 * u * np.sin(al / (40 * u) + r(0, 6.3))
    press = 0.5 + 0.5 * np.sin(al / (31 * u) + r(0, 6.3)) * np.sin(al / (13 * u) + r(0, 6.3))
    wd = width * u * r(0.75, 1.2) * np.clip((press - gap) / (1 - gap) + 0.4, 0, 1.2) * (press > gap * 0.5)
    return np.clip((wd / 2 - np.abs(fb)) / (0.7 * u) + 0.5, 0, 1)


def pen_from(line, alpha, u, outer, inner, seed):
    """The pen: the Freestyle line inside, the outline heavier; pressure that comes and goes along the stroke."""
    contour = np.clip(np.hypot(*np.gradient(blur(alpha, 0.8 * u))) * 3.2, 0, 1)
    h, w = alpha.shape
    pr = noise(h, w, int(60 * u), 0.7, 1.3, seed=seed)
    a = ndi.maximum_filter(line, size=max(1, int(round(inner * u))))
    b = ndi.maximum_filter(contour, size=max(1, int(round(outer * u))))
    pen = blur(np.maximum(a, b) * pr, 0.7 * u)
    return np.clip((pen - 0.3) / 0.18, 0, 1)


def three(mask_lit, mask_sh, tones):
    lt, md, dk = (np.array(t, np.float32) for t in tones)
    return np.where(mask_sh[..., None], dk, np.where(mask_lit[..., None], lt, md))


# ---------------------------------------------------------------- the spines
def spines():
    meta = json.load(open(f"{D}/spines.json"))
    px = meta["px"]
    u = px / 240                                            # sizes below are for a box 240 px wide
    shade, ao, alpha, line = load("spines", "shade"), load("spines", "ao"), load("spines", "alpha"), load("spines", "line")
    beauty = load("spines", "albedo", "RGB")              # the surface's own colour, without the lamp
    reg = np.rint(load("spines", "idx") * 10).astype(np.int32)
    h, w = shade.shape
    inside = alpha > 0.5

    # the hand: everything drifts a pixel or two, the outline more than the inside
    wx = noise(h, w, int(110 * u), -1, 1, seed=1) * 2.6 * u + noise(h, w, int(34 * u), -1, 1, seed=6) * 0.9 * u
    wy = noise(h, w, int(110 * u), -1, 1, seed=2) * 1.8 * u
    shade, ao, line, alpha, beauty = warp(shade, wx, wy), warp(ao, wx, wy), warp(line, wx, wy), warp(alpha, wx, wy), warp(beauty, wx, wy)
    reg = warp(reg, wx, wy); inside = alpha > 0.5

    # the lamp's light as three shapes: lit, middle, and form shadow (with the cast shadow under every cord)
    ref = np.percentile(shade[inside], 98.5)
    lit = shade / max(ref, 1e-3)
    sh = blur(((lit < float(OPT.get("thr", 0.62))) & inside).astype(np.float32), 1.6 * u) > 0.5
    hi = blur(((lit > float(OPT.get("hi", 0.93))) & inside).astype(np.float32), 1.6 * u) > 0.5
    deep = sh & (blur(ao, 1.5 * u) < 0.55)

    # the vellum's own tone (stains, grime, rubbed pale) from Blender, settled into a few flat washes with wandering edges
    # (kept light and few: the page paints the data bands over the vellum, and they must read through it)
    lum = blur(beauty @ np.array([0.3, 0.59, 0.11], np.float32), 7.0 * u)
    lum = lum + noise(h, w, int(22 * u), -0.02, 0.02, seed=5)
    stain = (lum < np.percentile(lum[inside], float(OPT.get("stain", 13)))) & inside
    stain = ndi.binary_opening(stain, iterations=max(1, int(3 * u)))
    grime = (lum < np.percentile(lum[inside], 2.5)) & inside
    col = three(hi, sh, VELLUM)
    col = np.where(stain[..., None], three(hi, sh, STAIN), col)
    col = np.where(grime[..., None], col * 0.55 + np.array(GRIME, np.float32) * 0.45, col)
    th = reg >= 5                                            # thongs and endbands
    col = np.where(th[..., None], three(hi, sh, THONG), col)
    # a light, even wash streaking down the spine, as a marker drawn along it
    st = streaks(h, w, False, int(90 * u), int(9 * u), 0.97, 1.025, seed=11) * noise(h, w, int(60 * u), 0.965, 1.025, seed=12)
    col = col * st[..., None]

    # ink
    K = np.zeros((h, w), np.float32)
    h1 = hatch(h, w, u, -55, 9.0, 2.2, 0.2, 5)
    h2 = hatch(h, w, u, 35, 10.0, 1.9, 0.32, 9)
    K = np.maximum(K, h1 * sh * inside * 0.78)
    K = np.maximum(K, h2 * deep * inside * 0.8)
    # follicles and grit, a fine stipple in the stained parts
    pores = (noise(h, w, max(2, int(2.6 * u)), 0, 1, seed=51) > 0.88) & (noise(h, w, int(30 * u), 0, 1, seed=52) > 0.45)
    K = np.maximum(K, pores * inside * stain * 0.35)
    # creases and cockle: where the surface folds away from the lamp more than round it, a short broken stroke
    fold = blur(shade, 1.0 * u) - blur(shade, 5.0 * u)
    crease = np.clip((-fold - 0.05) / 0.06, 0, 1) * (noise(h, w, int(10 * u), 0, 1, seed=54) > 0.4) * (ndi.distance_transform_edt(inside) > 6 * u)
    K = np.maximum(K, crease * 0.7)
    # tide lines round the stains, drawn as a broken thin line
    tl = np.clip(np.hypot(*np.gradient(blur(stain.astype(np.float32), 1.2 * u))) * 3.0 * u, 0, 1)
    K = np.maximum(K, tl * (noise(h, w, int(16 * u), 0, 1, seed=53) > 0.45) * inside * 0.45)
    pen = pen_from(line, alpha, u, outer=5.5, inner=3.2, seed=61)
    # the edges of the bands, the thongs and the panels, from which material is where (Freestyle leaves these to us)
    regf = reg.astype(np.float32)
    bound = (np.abs(ndi.maximum_filter(regf, size=3) - ndi.minimum_filter(regf, size=3)) > 0.5) & inside
    bound = bound & (ndi.distance_transform_edt(inside) > 3 * u)
    pr = noise(h, w, int(40 * u), 0.55, 1.25, seed=63)
    bl = np.clip((blur(ndi.maximum_filter(bound.astype(np.float32), size=max(1, int(round(2.6 * u)))), 0.7 * u) * pr - 0.28) / 0.2, 0, 1)
    pen = np.maximum(pen, bl * 0.92)
    K = 1 - (1 - K) * (1 - pen)
    # where the wash misses the line, paper shows: a ragged pale margin just inside the outline
    miss = (blur(pen, 2.0 * u) > 0.15) & (pen < 0.2) & (noise(h, w, int(12 * u), 0, 1, seed=41) > 0.55) & inside
    col = np.where(miss[..., None], col * 0.4 + np.array(VELLUM[0], np.float32) * 0.6, col)

    out = col * (1 - K[..., None]) + INK * K[..., None]
    a = np.clip(np.maximum(alpha, pen * (blur(alpha, 2.5 * u) > 0.02)), 0, 1)
    rgba = np.dstack([np.clip(out, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8)
    full = Image.fromarray(rgba, "RGBA")

    # one cell per spine: the box, exactly, so the page can stretch the cell over the box it draws into
    items = meta["items"]
    n = len(items)
    sheet = Image.new("RGBA", (CELL * n, CELL * 6), (0, 0, 0, 0))
    for k in range(n):
        it = items[str(k)]
        pad = 0.0
        crop = full.crop((round(it["x0"] - pad), round(it["y0"]), round(it["x1"] + pad), round(it["y1"])))
        sheet.paste(crop.resize((CELL, CELL * 6), Image.LANCZOS), (k * CELL, 0))
    return sheet, n


# ---------------------------------------------------------------- the bay
def bay():
    meta = json.load(open(f"{D}/bay.json"))
    it, px = meta["items"], meta["px"]
    u = px / 300
    shade, ao, alpha, line = load("bay", "shade"), load("bay", "ao"), load("bay", "alpha"), load("bay", "line")
    beauty = load("bay", "beauty", "RGB")
    reg = np.rint(load("bay", "idx") * 10).astype(np.int32)
    h, w = shade.shape
    wx, wy = noise(h, w, int(120 * u), -1, 1, seed=3) * 1.8 * u, noise(h, w, int(120 * u), -1, 1, seed=4) * 1.8 * u
    shade, ao, line, beauty, alpha = warp(shade, wx, wy), warp(ao, wx, wy), warp(line, wx, wy), warp(beauty, wx, wy), warp(alpha, wx, wy)
    reg = warp(reg, wx, wy)
    solid = (reg > 0) & (reg != 10)
    lit = shade / max(np.percentile(shade[solid], 99), 1e-3)
    sh = blur(((lit < 0.5) & solid).astype(np.float32), 1.6 * u) > 0.5
    deep = blur(((lit < 0.2) & solid).astype(np.float32), 2.0 * u) > 0.5
    hi = blur(((lit > 0.9) & solid).astype(np.float32), 1.4 * u) > 0.5
    lum = blur(beauty @ np.array([0.3, 0.59, 0.11], np.float32), 1.2 * u)
    board = reg == 8
    back = (reg == 7) | (reg == 9)
    # grain from Blender's wood, settled into two washes: the darker figure of the grain over the lighter wood
    ln = np.zeros_like(lum)
    for m in (board, back):
        if m.any():
            lo_, hi_ = np.percentile(lum[m], 5), np.percentile(lum[m], 95)
            ln = np.where(m, (lum - lo_) / max(1e-3, hi_ - lo_), ln)
    figure = ln < 0.38
    col = three(hi, sh, WOOD)
    col = np.where((figure & ~sh)[..., None], three(hi, sh, WOOD_D) * 0.35 + col * 0.65, col)
    col = np.where(back[..., None], col * 0.66, col)                     # the back of the case is in the dark of the recess
    col = np.where((reg == 9)[..., None], np.array(WOOD_D[2], np.float32), col)
    st_b = streaks(h, w, False, int(220 * u), int(6 * u), 0.92, 1.05, seed=21)
    st_v = streaks(h, w, True, int(220 * u), int(6 * u), 0.92, 1.05, seed=22)
    col = col * np.where(board[..., None], st_b[..., None], st_v[..., None])

    K = np.zeros((h, w), np.float32)
    # the grain drawn: thin broken strokes along the dark lines of Blender's grain
    hp = lum - blur(lum, 3.0 * u)
    gl = np.clip((-hp - 0.012) / 0.02, 0, 1) * (noise(h, w, int(18 * u), 0, 1, seed=32) > 0.42) * solid * (reg != 9)
    K = np.maximum(K, gl * 0.5)
    # the grain as pen: thin broken lines where the figure turns
    edge = np.clip(np.hypot(*np.gradient(blur(figure.astype(np.float32), 0.9 * u))) * 2.4, 0, 1)
    K = np.maximum(K, edge * (noise(h, w, int(26 * u), 0, 1, seed=31) > 0.35) * solid * 0.55)
    h1 = hatch(h, w, u, -55, 7.0, 1.7, 0.18, 7)
    h2 = hatch(h, w, u, 35, 7.5, 1.5, 0.3, 8)
    K = np.maximum(K, h1 * sh * solid * 0.7)
    K = np.maximum(K, h2 * deep * solid * 0.75)
    pen = pen_from(line * (blur(solid.astype(np.float32), 2 * u) > 0.05), solid.astype(np.float32), u, outer=3.5, inner=2.6, seed=62)
    K = 1 - (1 - K) * (1 - pen)
    out = col * (1 - K[..., None]) + INK * K[..., None]
    # the shadow under the shelf board, on the wall: hatched umber, fading out. The wall itself is not kept.
    wall = reg == 10
    wl = shade / max(np.percentile(shade[back & ~sh], 90), 1e-3)          # the wall faces the reader as the back does: lit, it would be as bright
    sh_a = np.where(wall, np.clip(1 - wl, 0, 1) ** 0.8, 0.0)
    hs = hatch(h, w, u, -55, 6.0, 1.6, 0.25, 9)
    sh_rgb = np.array(WOOD_D[2], np.float32)
    # it fades out over the short drop the board tile keeps under the board
    zz = it["z_hi"] - (np.arange(h, dtype=np.float32)[:, None] + 0.5) / px
    fade = np.clip((zz - (-it["board_t"] - 0.22)) / 0.2, 0, 1) ** 1.5
    sh_a = sh_a * fade
    a = np.where(solid, 1.0, np.clip(sh_a * 0.55 + hs * sh_a * 0.4, 0, 1))
    out = np.where(wall[..., None], sh_rgb, out)
    rgba = np.dstack([np.clip(out, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8)

    # rows of the frame: z_hi at the top, z_lo at the bottom
    zrow = lambda z: int(round((it["z_hi"] - z) * px))
    rep = int(round(it["repeat"] * px))
    x_start = int(round((-it["repeat"] / 2 - it["x_left"]) * px))      # one repeat centred in the frame
    ov = int(round(it["plank"] * px * 0.3))

    def tile(rows):
        """Cut one repeat out of the frame and cross-fade its ends into each other so it tiles."""
        a_ = rgba[rows[0]:rows[1]].astype(np.float32)
        body = a_[:, x_start:x_start + rep].copy()
        tail = a_[:, x_start + rep:x_start + rep + ov]
        t = np.linspace(0, 1, ov, dtype=np.float32)[None, :, None]
        body[:, :ov] = tail * (1 - t) + body[:, :ov] * t
        return Image.fromarray(np.clip(body, 0, 255).astype(np.uint8), "RGBA")

    back_t = tile((zrow(it["bay_h"]), zrow(0.0)))
    board_rows = (zrow(0.0), zrow(-it["board_t"] - 0.22))
    board_t = tile(board_rows)
    post = board_t.crop((0, 0, board_t.size[0], zrow(-it["board_t"]) - zrow(0.0))).rotate(90, expand=True)
    return back_t, board_t, post, dict(board_face=round((zrow(-it["board_t"]) - zrow(0.0)) / (board_rows[1] - board_rows[0]), 4))


def main():
    os.makedirs(DEST, exist_ok=True)
    man = dict(neutral="#%02x%02x%02x" % tuple(int(c) for c in NEUTRAL))
    if os.path.exists(f"{D}/spines.json"):
        sheet, n = spines()
        if OPT.get("png"):
            sheet.save(f"{D}/spines_inked.png")
        sheet.save(f"{DEST}/spines.webp", quality=Q, method=6)
        man.update(spines=dict(src="spines.webp", n=n, cw=CELL, ch=CELL * 6, band=[0.075, 0.925]))
        print("spines", sheet.size)
    if os.path.exists(f"{D}/bay.json"):
        back_t, board_t, post, extra = bay()
        tw = int(OPT.get("tile", 480))
        back_t = back_t.resize((tw, round(back_t.size[1] * tw / back_t.size[0])), Image.LANCZOS)
        board_t = board_t.resize((tw, round(board_t.size[1] * tw / board_t.size[0])), Image.LANCZOS)
        post = post.resize((board_t.size[1] if False else round(post.size[0] * tw / max(post.size[1], 1)), tw), Image.LANCZOS)
        for name, im in (("back", back_t), ("board", board_t), ("post", post)):
            im.save(f"{DEST}/{name}.webp", quality=Q, method=6)
            if OPT.get("png"):
                im.save(f"{D}/{name}_inked.png")
        man.update(back=dict(src="back.webp", w=back_t.size[0], h=back_t.size[1]),
                   board=dict(src="board.webp", w=board_t.size[0], h=board_t.size[1], face=extra["board_face"]),
                   post=dict(src="post.webp", w=post.size[0], h=post.size[1]))
        print("bay", back_t.size, board_t.size, post.size)
    old = {}
    js = f"{DEST}/shelf.js"
    if os.path.exists(js):
        try:
            old = json.loads(open(js).read().split("=", 1)[1].strip().rstrip(";"))
        except Exception:
            old = {}
    for k_ in ("spines", "back", "board", "post"):           # a version per picture, so a new render is not served from a cache
        if k_ in man:
            man[k_]["v"] = hashlib.md5(open(f"{DEST}/{man[k_]['src']}", "rb").read()).hexdigest()[:8]
    old.update(man)
    open(js, "w").write("/* written by tools/shelf/paint.py: the inked spines and shelf that ink.js draws the books and cases from */\n"
                        "window.HARLEY_SHELF = " + json.dumps(old, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main()
