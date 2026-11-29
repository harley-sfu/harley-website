"""Ink the things laid on the leaves: turn the passes from scene.py into drawn sprites and write them for the page.

    python3 tools/page/paint.py tools/page/out [dest=assets/img/page] [png=1]

The manner is that of tools/shelf/paint.py and tools/book/paint.py: a pen line with uneven pressure, the lamp's light
reduced to flat shapes, hand-ruled hatching in the shadows, brownscale washes.

What is written:
  leaf-light.webp, leaf-dark.webp
      the plate's frame, for CSS border-image (see plate.css): the deckled edge of a second sheet of vellum tipped onto
      the page, its pen line, a double rule inside it, and the shadow it throws, with the lifted corner at the foot right.
      The middle is empty: the page fills the plate itself, so the grain and the tone stay the page's own. Only the
      hair of vellum that stands proud of the plate's box is painted, in the plate's tone for that theme.
      Everything along the four sides repeats with the period of the side (CSS border-image-repeat: round), so the
      frame can be drawn round a plate of any shape without stretching the hand.
  boss.webp
      the pen and the shadow of one boss, transparent, laid over a disc of any colour (ink.js and the CSS dots).
  ribbon.webp
      the silk ribbon marker for the gutter of the last reading spread.
  <out>/page.json
      the slice numbers the CSS needs (see tools/page/README.md).
"""
import json
import math
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

D = sys.argv[1] if len(sys.argv) > 1 else "tools/page/out"
OPT = dict(a.split("=", 1) for a in sys.argv[2:] if "=" in a)
DEST = OPT.get("dest", "assets/img/page")

INK = np.array([38, 25, 15], np.float32)
UMBER = np.array([62, 40, 22], np.float32)
SEPIA = np.array([92, 58, 30], np.float32)          # the ruling: a paler, warmer ink
# the plate's own tone, as the page shows it (page-2 under the grain), by theme: measured from the page
PLATE = {"light": ((228, 218, 193), 9.5), "dark": ((221, 206, 174), 8.5)}


def load(part, name, mode="L"):
    return np.asarray(Image.open(f"{D}/{part}/{name}_0000.png").convert(mode), np.float32) / 255


def blur(a, r):
    return ndi.gaussian_filter(a, r) if r > 0 else a


def periodic(n, period, amp_by_k, seed):
    """A smooth wandering of period `period` sampled at 0..n-1: a sum of sines with whole numbers of cycles per period."""
    r = np.random.default_rng(seed)
    t = np.arange(n, dtype=np.float32)
    out = np.zeros(n, np.float32)
    for k, a in amp_by_k:
        out += a * np.sin(2 * np.pi * k * t / period + r.uniform(0, 2 * np.pi))
    return out


def wander(n, period, scale, seed, fine=True):
    ks = [(k, scale / k ** 0.9) for k in range(1, 9)]
    if fine:
        ks += [(k, scale * 0.35 / (k / 8) ** 1.3) for k in range(12, 60, 5)]
    return periodic(n, period, ks, seed)


def hatch45(h, w, pitch, width, lines_period, press, seed):
    """Hand-ruled hatching at 45 degrees (down to the right), lines `pitch` apart, each line with its own small jitter that
    repeats every `lines_period` lines, so the field repeats wherever x or y moves by a whole number of those periods."""
    r = np.random.default_rng(seed)
    jit = r.uniform(-0.14, 0.14, lines_period).astype(np.float32)
    wid = r.uniform(0.75, 1.2, lines_period).astype(np.float32)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    ac = (xx + yy) / math.sqrt(2)
    k = np.floor(ac / pitch).astype(np.int64)
    kk = np.mod(k, lines_period)
    fb = (ac / pitch - k - 0.5 - jit[kk]) * pitch
    wd = width * wid[kk] * press
    return np.clip((wd / 2 - np.abs(fb)) / 0.7 + 0.5, 0, 1)


# ---------------------------------------------------------------- the plate's frame
def leaf():
    meta = json.load(open(f"{D}/leaf.json"))
    shade = load("leaf", "shade")
    reg = np.rint(load("leaf", "idx") * 10).astype(np.int32)
    h, w = shade.shape
    px, M = meta["px"], meta["margin"]
    I = int(round(M * px))                         # the plate's box starts I pixels in from each side of the picture
    C = int(OPT.get("corner", 200))                # the slice: corners are C x C; the sides repeat between them
    PH, PV = w - 2 * C, h - 2 * C                  # the period of the top and bottom, and of the two sides
    # the hatching repeats along both pairs of sides: a whole number of lines in each period, and the lines' own jitter
    # repeating with a period that divides both counts
    g = math.gcd(PH, PV); a_, b_ = PH // g, PV // g
    k = max(1, round(PH / math.sqrt(2) / 6.4 / a_))
    nh, nv = a_ * k, b_ * k
    pitch = PH / math.sqrt(2) / nh
    LP = math.gcd(nh, nv)
    print("leaf", w, h, "inset", I, "corner", C, "periods", PH, PV, "hatch pitch %.3f lines %d %d jitter %d" % (pitch, nh, nv, LP))
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    # --- the leaf's outline: the box, and a deckle standing a little proud of it, that wanders with the period of its side
    out_t = 1.6 + np.abs(wander(w, PH, 1.1, 11)) + 0.6 * wander(w, PH, 1.0, 12)
    out_b = 1.6 + np.abs(wander(w, PH, 1.1, 13)) + 0.6 * wander(w, PH, 1.0, 14)
    out_l = 1.6 + np.abs(wander(h, PV, 1.1, 15)) + 0.6 * wander(h, PV, 1.0, 16)
    out_r = 1.6 + np.abs(wander(h, PV, 1.1, 17)) + 0.6 * wander(h, PV, 1.0, 18)
    x0, x1, y0, y1 = I, w - I, I, h - I
    # signed distance outside each side (positive outside); the leaf is where every side's own deckle covers the point
    inside = ((yy >= y0 - out_t[None, :]) & (yy <= y1 + out_b[None, :]) & (xx >= x0 - out_l[:, None]) & (xx <= x1 + out_r[:, None]))
    # worn corners: rounded off a little
    for cx, cy in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
        rad = 7.0
        qx, qy = np.clip(xx, x0 + rad, x1 - rad), np.clip(yy, y0 + rad, y1 - rad)
        near = (np.abs(xx - cx) < rad * 2) & (np.abs(yy - cy) < rad * 2)
        inside &= ~(near & (np.hypot(xx - qx, yy - qy) > rad + 1.5))
    leafm = blur(inside.astype(np.float32), 0.6)

    # --- the pen round the leaf: heavier on the shadow side, its pressure coming and going with the period of each side
    press = 0.82 + 0.18 * (wander(w, PH, 1.0, 21, fine=False)[None, :] * 0.5 + wander(h, PV, 1.0, 22, fine=False)[:, None] * 0.5)
    edge = np.clip(np.hypot(*np.gradient(blur(leafm, 0.9))) * 3.0, 0, 1)
    heavy = 0.8 + 0.4 * np.clip((xx - (x0 + x1) / 2) / (x1 - x0) * 2, 0, 1) + 0.4 * np.clip((yy - (y0 + y1) / 2) / (y1 - y0) * 2, 0, 1)
    pen = edge * press * heavy
    pen = np.clip((blur(pen, 0.6) - 0.3) / 0.22, 0, 1)

    # --- the shadow on the page: from the render at the corners, its profile across each side along the sides
    ground = reg == 10
    lit = np.percentile(shade[ground], 97)
    sh = np.where(ground, np.clip(1 - shade / lit, 0, 1), 0.0)
    sh = np.clip((sh - 0.03) / 0.5, 0, 1) ** 0.9
    sh = sh * (1 - leafm)
    # along the sides the shadow is the same all the way: keep its mean profile there, so the sides repeat
    side = sh.copy()
    mid_x = slice(C, w - C); mid_y = slice(C, h - C)
    prof_tb = sh[:, mid_x].mean(1, keepdims=True)            # the profile across the top and the bottom
    prof_lr = sh[mid_y, :].mean(0, keepdims=True)            # across the left and the right
    side[:, mid_x] = prof_tb
    side[mid_y, :] = prof_lr
    # the corners keep the render, blended into the side profiles over the last 60 pixels before the slice line
    def ramp(v, a, b):
        return np.clip((v - a) / (b - a), 0, 1)
    fx = np.minimum(ramp(xx, C - 60, C), ramp(w - xx, C - 60, C))        # 1 inside the sides' columns
    fy = np.minimum(ramp(yy, C - 60, C), ramp(h - yy, C - 60, C))
    tb_prof = np.broadcast_to(prof_tb, sh.shape); lr_prof = np.broadcast_to(prof_lr, sh.shape)
    sh2 = sh * (1 - fx) + tb_prof * fx
    sh2 = sh2 * (1 - fy) + lr_prof * fy
    sh2 = sh2 * (1 - leafm)
    hp = 0.7 + 0.3 * (wander(w, PH, 1.0, 31, fine=False)[None, :] * 0.5 + wander(h, PV, 1.0, 32, fine=False)[:, None] * 0.5)
    hs = hatch45(h, w, pitch, 1.5, LP, hp, 41)
    sh_a = np.clip(sh2 * 0.34 + hs * np.clip(sh2 * 1.6, 0, 1) * 0.55, 0, 0.8)

    # --- on the leaf: the lifted corner, drawn from the render, inside the corner slices only
    on = (reg == 1)
    med = np.median(shade[on])
    dev = np.where(on, shade / med - 1, 0.0)
    corner_w = (1 - fx) * (1 - fy)
    # fade it out before the slice lines and the middle
    dk = np.clip((-dev - 0.025) / 0.12, 0, 1) * corner_w
    li = np.clip((dev - 0.03) / 0.10, 0, 1) * corner_w
    dk_h = hatch45(h, w, pitch, 1.2, LP, 0.9, 43) * np.clip((-dev - 0.06) / 0.1, 0, 1) * corner_w

    # --- the ruling: a double rule inside the leaf, the lines crossing at the corners as a scribe rules them
    def rule_v(pos, wob, wid, alpha):
        return np.clip((wid / 2 - np.abs(xx - pos - wob[:, None])) / 0.7 + 0.5, 0, 1) * alpha
    def rule_h(pos, wob, wid, alpha):
        return np.clip((wid / 2 - np.abs(yy - pos - wob[None, :])) / 0.7 + 0.5, 0, 1) * alpha
    r1, r2 = int(OPT.get("rule", 20)), int(OPT.get("rule2", 27))
    ru = np.zeros((h, w), np.float32)
    for k, (r, wid, al) in enumerate(((r1, 2.4, 0.42), (r2, 1.3, 0.3))):
        ru = np.maximum(ru, rule_h(y0 + r, 0.5 * wander(w, PH, 1.0, 50 + k), wid, al))
        ru = np.maximum(ru, rule_h(y1 - r, 0.5 * wander(w, PH, 1.0, 54 + k), wid, al))
        ru = np.maximum(ru, rule_v(x0 + r, 0.5 * wander(h, PV, 1.0, 58 + k), wid, al))
        ru = np.maximum(ru, rule_v(x1 - r, 0.5 * wander(h, PV, 1.0, 62 + k), wid, al))
    # the ruled lines run on past the crossing towards the edge and fade, as a ruling does
    reach = 11
    keep = ((xx > x0 + r1 - reach) & (xx < x1 - r1 + reach) & (yy > y0 + r1 - reach) & (yy < y1 - r1 + reach)).astype(np.float32)
    ru = ru * blur(keep, 3.0)
    rp = 0.75 + 0.25 * (wander(w, PH, 1.0, 66, fine=False)[None, :] * 0.5 + wander(h, PV, 1.0, 67, fine=False)[:, None] * 0.5)
    ru = ru * rp

    # compose: what is over the box (dark ink, umber, light) is laid with alpha over the page's own plate; the hair of the
    # leaf outside the box is painted in the plate's tone
    box = ((xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)).astype(np.float32)
    proud = np.clip(leafm - box, 0, 1)
    rng = np.random.default_rng(5)
    out = {}
    for theme, (tone, sd) in PLATE.items():
        grain = blur(rng.normal(0, 1, (h, w)).astype(np.float32), 0.8)
        grain = grain / grain.std() * sd * 0.9
        vel = np.array(tone, np.float32)[None, None, :] + grain[..., None] * np.array([0.9, 1.0, 1.25], np.float32)
        # layers, bottom to top: shadow on the page, vellum standing proud, corner shading, ruling, pen
        rgb = np.zeros((h, w, 3), np.float32); a = np.zeros((h, w), np.float32)

        def over(col, al):
            nonlocal rgb, a
            col = np.broadcast_to(np.asarray(col, np.float32), (h, w, 3)) if np.ndim(col) == 1 else col
            na = al + a * (1 - al)
            rgb = np.where(na[..., None] > 1e-4, (col * al[..., None] + rgb * (a * (1 - al))[..., None]) / np.maximum(na[..., None], 1e-4), rgb)
            a = na
        over(UMBER, sh_a)
        over(vel, proud)
        over(UMBER, np.clip(dk * 0.22 + dk_h * 0.45, 0, 0.6))
        over(np.array([255, 250, 238], np.float32), li * 0.35)
        over(SEPIA, ru)
        over(INK, pen)
        im = np.dstack([np.clip(rgb, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8)
        # the middle is never drawn: clear it so it costs nothing
        im[C:h - C, C:w - C] = 0
        out[theme] = Image.fromarray(im, "RGBA")
    return out, dict(w=w, h=h, slice=C, inset=I)


# ---------------------------------------------------------------- the boss
def boss():
    meta = json.load(open(f"{D}/boss.json"))
    shade = load("boss", "shade")
    reg = np.rint(load("boss", "idx") * 10).astype(np.int32)
    h, w = shade.shape
    on = (reg == 2)
    ys, xs = np.nonzero(on)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    rim = (xs.max() - xs.min()) / 2
    S = int(OPT.get("boss", 128))
    # crop the disc to a square just round its rim, so the sprite fills the disc the page draws
    half = rim * 1.0
    box = (int(cx - half), int(cy - half), int(cx + half), int(cy + half))
    sh = shade[box[1]:box[3], box[0]:box[2]]; m = on[box[1]:box[3], box[0]:box[2]].astype(np.float32)
    n = sh.shape[0]
    u = n / 128
    l = sh / sh[m > 0.5].max()
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    rr = np.hypot(xx - n / 2, yy - n / 2) / (n / 2)
    inside = blur((rr < 0.94).astype(np.float32), 0.8 * u)
    # the light reduced to flat shapes: a small highlight, the body (left to the colour under it), and a shadow side
    hi = blur((l > 0.972).astype(np.float32), 2.5 * u) * inside
    shd = blur(((l < 0.76) & (m > 0.5)).astype(np.float32), 2.0 * u) * inside
    # hatching on the shadow side: three or four strokes at the size the figures draw a boss
    hs = hatch45(n, n, 17.0 * u, 5.5 * u, 7, 1.0, 71)
    ring = np.clip((2.4 * u - np.abs(rr - 0.95) * n / 2) / (0.9 * u) + 0.5, 0, 1)
    # the pen round the rim: heavier at the foot right, where the shadow is
    ang = np.arctan2(yy - n / 2, xx - n / 2)
    ring = ring * (0.55 + 0.45 * np.clip(np.cos(ang - math.pi / 4) * 0.5 + 0.5, 0, 1))
    a_ink = np.clip(np.maximum(hs * shd * 0.5, ring * 0.92), 0, 1)
    a_hi = hi * 0.42 * (1 - a_ink)
    col = (INK * a_ink[..., None] + np.array([255, 251, 240], np.float32) * a_hi[..., None]) / np.maximum((a_ink + a_hi)[..., None], 1e-4)
    a = np.clip(a_ink + a_hi, 0, 1)
    im = Image.fromarray(np.dstack([np.clip(col, 0, 255), a * 255]).astype(np.uint8), "RGBA").resize((S, S), Image.LANCZOS)
    return im


# ---------------------------------------------------------------- the ribbon
def ribbon():
    meta = json.load(open(f"{D}/ribbon.json"))
    shade = load("ribbon", "shade")
    beauty = load("ribbon", "beauty", "RGB")
    reg = np.rint(load("ribbon", "idx") * 10).astype(np.int32)
    h, w = shade.shape
    u = meta["px"] / 420
    on = reg == 4
    ys, xs = np.nonzero(on)
    # the cut end: a fork cut back into the foot of the ribbon
    foot = ys.max()
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rows = on.any(1)
    cxs = np.array([xs[ys == y].mean() if rows[y] else w / 2 for y in range(h)], np.float32)
    rw = np.array([(xs[ys == y].max() - xs[ys == y].min()) / 2 if rows[y] else 1 for y in range(h)], np.float32)
    depth = 0.24 * meta["len"] * 0 + rw[foot - 20] * 1.6
    fork = (foot - yy) < depth * (1 - np.abs(xx - cxs[:, None]) / np.maximum(rw[:, None], 1))
    m = on & ~fork
    # a few threads loose at the cut
    rng = np.random.default_rng(3)
    for _ in range(9):
        x = rng.uniform(-1, 1)
        x0 = cxs[foot - 30] + x * rw[foot - 30] * 0.95
        y0 = foot - depth * (1 - abs(x)) - 2
        L = rng.uniform(4, 12) * u
        m |= (np.abs(xx - x0) < 0.8 * u) & (yy > y0 - 1) & (yy < y0 + L)
    mf = blur(m.astype(np.float32), 0.6 * u)
    lit = shade / max(np.percentile(shade[on], 98), 1e-3)
    sh = blur(((lit < 0.72) & m).astype(np.float32), 1.5 * u) > 0.5
    hi = blur(((lit > 0.96) & m).astype(np.float32), 1.5 * u) > 0.5
    tones = (np.array([150, 72, 50], np.float32), np.array([118, 50, 34], np.float32), np.array([78, 32, 22], np.float32))
    col = np.where(sh[..., None], tones[2], np.where(hi[..., None], tones[0], tones[1]))
    # the warp of the silk, in streaks along its length
    st = Image.fromarray((rng.random((max(2, h // int(60 * u)), max(2, w // int(3 * u)))) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    col = col * (0.92 + 0.12 * np.asarray(st, np.float32)[..., None] / 255)
    hs = hatch45(h, w, 4.0 * u, 1.1 * u, 9, 1.0, 81)
    K = hs * sh * 0.6
    edge = np.clip(np.hypot(*np.gradient(blur(mf, 0.8 * u))) * 3.0, 0, 1)
    pen = np.clip((blur(ndi.maximum_filter(edge, size=max(1, int(round(2 * u)))), 0.6 * u) - 0.25) / 0.2, 0, 1)
    K = np.maximum(K, pen)
    out = col * (1 - K[..., None]) + INK * K[..., None]
    a = mf
    # its shadow on the page, hatched, to the right and below
    ground = reg == 10
    gs = np.where(ground, np.clip(1 - shade / np.percentile(shade[ground], 97), 0, 1), 0)
    gs = np.clip((gs - 0.04) / 0.4, 0, 1) * (1 - mf) * ~fork
    gh = hatch45(h, w, 4.5 * u, 1.0 * u, 9, 1.0, 82)
    ga = np.clip(gs * 0.3 + gh * gs * 0.45, 0, 0.75)
    out = np.where(m[..., None] | (mf[..., None] > 0.5), out, UMBER)
    a = np.clip(a + ga * (1 - a), 0, 1)
    im = Image.fromarray(np.dstack([np.clip(out, 0, 255), a * 255]).astype(np.uint8), "RGBA")
    bb = im.getbbox()
    im = im.crop(bb)
    f = float(OPT.get("ribbon_scale", 0.5))
    return im.resize((max(1, round(im.size[0] * f)), max(1, round(im.size[1] * f))), Image.LANCZOS)


def main():
    os.makedirs(DEST, exist_ok=True)
    q = int(OPT.get("q", 82))
    man = {}
    if os.path.exists(f"{D}/leaf.json"):
        ims, info = leaf()
        for th, im in ims.items():
            im.save(f"{DEST}/leaf-{th}.webp", quality=q, method=6)
            if OPT.get("png"):
                im.save(f"{D}/leaf-{th}.png")
        man["leaf"] = info
    if os.path.exists(f"{D}/boss.json"):
        im = boss(); im.save(f"{DEST}/boss.webp", quality=90, method=6); man["boss"] = dict(size=im.size[0])
        if OPT.get("png"):
            im.save(f"{D}/boss.png")
    if os.path.exists(f"{D}/ribbon.json"):
        im = ribbon(); im.save(f"{DEST}/ribbon.webp", quality=q, method=6); man["ribbon"] = dict(w=im.size[0], h=im.size[1])
        if OPT.get("png"):
            im.save(f"{D}/ribbon.png")
    json.dump(man, open(f"{D}/page.json", "w"), indent=1)
    print(json.dumps(man))
    for f in sorted(os.listdir(DEST)):
        print(f, os.path.getsize(f"{DEST}/{f}"))


if __name__ == "__main__":
    main()
