"""The tooling on the Harley's front board, drawn once as a map the Blender scene wraps on the cover.

    python3 tools/book/tooling.py tools/book/out/tooling.png

Layout units are the cover's own: 400 wide by 600 tall, the medallion at (200, 292). Reference: the Harley's cover in the
anime (two rules round an oval medallion, eight discs, a triangle with a second line in every corner) and the Grolier bindings
on board 03 (rule frames, a rope band, corner sprays, a diapered ground).

  red    gilt tooling (gold leaf pressed into the leather)
  green  the well: the hole in the medallion where the rings sit (cut out of the picture)
  blue   blind tooling (lines pressed in without gold)
"""
import math
import sys
from PIL import Image, ImageDraw

W, H, CX, CY = 400, 600, 200, 292
S = 8            # drawn at 8 px per unit, then halved
OUT = 4


def main(path):
    g = Image.new("L", (W * S, H * S), 0)   # gilt
    b = Image.new("L", (W * S, H * S), 0)   # blind
    well = Image.new("L", (W * S, H * S), 0)
    dg, db, dw = ImageDraw.Draw(g), ImageDraw.Draw(b), ImageDraw.Draw(well)
    P = lambda v: v * S

    def rect(d, i, w, x0=14):
        d.rectangle([P(x0 + i), P(i), P(W - i), P(H - i)], outline=255, width=max(1, round(w * S)))

    def line(d, pts, w):
        d.line([(P(x), P(y)) for x, y in pts], fill=255, width=max(1, round(w * S)), joint="curve")

    def circle(d, cx, cy, r, w=None, fill=None):
        box = [P(cx - r), P(cy - r), P(cx + r), P(cy + r)]
        d.ellipse(box, outline=255 if w else None, width=max(1, round((w or 0) * S)), fill=fill)

    # the diapered ground: a lattice of blind lines over the panel, as on a strapwork binding
    for k in range(-40, 60):
        line(db, [(60 + k * 22, 46), (60 + k * 22 + 508, 554)], 0.55)
        line(db, [(60 + k * 22, 554), (60 + k * 22 + 508, 46)], 0.55)
    mask = Image.new("L", b.size, 0)
    ImageDraw.Draw(mask).rectangle([P(60), P(46), P(354), P(554)], fill=255)
    b = Image.composite(b, Image.new("L", b.size, 0), mask)
    db = ImageDraw.Draw(b)
    for k in range(-40, 60):               # a dot where the lattice crosses
        for j in range(0, 26):
            x, y = 60 + k * 22 + j * 22, 46 + j * 22
            if 60 < x < 354 and 46 < y < 554:
                circle(db, x, y, 1.0, fill=255)
    rect(db, 8, 1.6)

    # the frames: two rules, a rope band between rules, two more
    rect(dg, 15, 1.5); rect(dg, 19, .7); rect(dg, 34, .7); rect(dg, 38, 1.5)
    L, R, T, B = 14 + 26.5, W - 26.5, 26.5, H - 26.5

    def rope(x0, y0, x1, y1):
        n = round(math.hypot(x1 - x0, y1 - y0) / 12)
        ln = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / ln, (y1 - y0) / ln
        for sgn in (1, -1):
            pts = []
            for k in range(n * 12 + 1):
                t = k / (n * 12) * ln; o = sgn * math.sin(k / 12 * math.pi) * 4.4
                pts.append((x0 + ux * t - uy * o, y0 + uy * t + ux * o))
            line(dg, pts, .8)
        for k in range(n):                  # a seed in every eye of the rope
            t = (k + .5) / n * ln
            circle(dg, x0 + ux * t, y0 + uy * t, 1.1, fill=255)
    rope(L + 10, T, R - 10, T); rope(L + 10, B, R - 10, B); rope(L, T + 10, L, B - 10); rope(R, T + 10, R, B - 10)
    for cx, cy in ((L, T), (R, T), (L, B), (R, B)):
        circle(dg, cx, cy, 5.2, w=1.1); circle(dg, cx, cy, 2.2, fill=255)

    # a triangle in each corner with a second line inside it, and a spray of three leaves in the triangle
    px0, px1, py0, py1 = 14 + 46, W - 46, 46, H - 46
    for cx, cy, sx, sy in ((px0, py0, 1, 1), (px1, py0, -1, 1), (px0, py1, 1, -1), (px1, py1, -1, -1)):
        for size, o, w in ((66, 0, 1.4), (44, 7, .7)):
            a = (cx + sx * o, cy + sy * o)
            line(dg, [a, (a[0] + sx * size, a[1]), (a[0], a[1] + sy * size), a], w)
        for ang, ln in ((45, 17), (20, 12), (70, 12)):
            t = math.radians(ang); bx, by = cx + sx * 11, cy + sy * 11
            ex, ey = bx + sx * ln * math.cos(t), by + sy * ln * math.sin(t)
            nx, ny = -sy * math.sin(t), sx * math.cos(t)
            mid = ((bx + ex) / 2, (by + ey) / 2)
            dg.polygon([(P(bx), P(by)), (P(mid[0] + nx * 2.6), P(mid[1] + ny * 2.6)), (P(ex), P(ey)), (P(mid[0] - nx * 2.6), P(mid[1] - ny * 2.6))], outline=255, width=round(.6 * S))

    # sun above the medallion, moon below it
    circle(dg, CX, 82, 9, w=1.3); circle(dg, CX, 82, 4.2, w=.6)
    for q in range(16):
        a = q * math.pi / 8; r1 = 21 if q % 2 == 0 else 16.5
        line(dg, [(CX + 12 * math.cos(a), 82 + 12 * math.sin(a)), (CX + r1 * math.cos(a), 82 + r1 * math.sin(a))], .8 if q % 2 == 0 else .6)
    moon = Image.new("L", g.size, 0); dm = ImageDraw.Draw(moon)
    dm.ellipse([P(CX - 14), P(505 - 14), P(CX + 14), P(505 + 14)], fill=255)
    dm.ellipse([P(CX - 14 + 8), P(505 - 14 - 3), P(CX + 14 + 8 - 3), P(505 + 14 - 6)], fill=0)
    g = Image.composite(Image.new("L", g.size, 255), g, moon); dg = ImageDraw.Draw(g)
    for dx, dy, r in ((-30, 8, 1.3), (27, -9, 1.6), (33, 12, 1.0), (-36, -12, 1.0)):   # a few stars by the moon
        circle(dg, CX + dx, 505 + dy, r, fill=255)

    # waves along the foot of the panel, two rows
    for row, (y, amp) in enumerate(((548, 15), (541, 10))):
        x = px0 + 66 + (10 if row else 0)
        while x < px1 - 66 - 18:
            pts = [(x + 20 * k / 16, y - amp * math.sin(math.pi * k / 16)) for k in range(17)]
            line(dg, pts, .7 if row == 0 else .5); x += 20

    # the medallion: two rules, a band for the bosses with a ring of pips, two rules round the well
    circle(dg, CX, CY, 164, w=1.5); circle(dg, CX, CY, 159.5, w=.7)
    for k in range(96):
        if k % 12 in (11, 0, 1):
            continue                      # leave room for each boss
        a = -math.pi / 2 + k * math.pi / 48
        circle(dg, CX + 149 * math.cos(a), CY + 149 * math.sin(a), 1.25, fill=255)
    for k in range(8):                    # a small lozenge half-way between neighbouring bosses
        a = -math.pi / 2 + (k + .5) * math.pi / 4
        x, y = CX + 149 * math.cos(a), CY + 149 * math.sin(a)
        ca, sa = math.cos(a), math.sin(a)
        dg.polygon([(P(x + ca * 4.2), P(y + sa * 4.2)), (P(x - sa * 2.4), P(y + ca * 2.4)), (P(x - ca * 4.2), P(y - sa * 4.2)), (P(x + sa * 2.4), P(y - ca * 2.4))], fill=255)
    circle(dg, CX, CY, 138.5, w=.7); circle(dg, CX, CY, 134.6, w=1.5)
    circle(dw, CX, CY, 133.2, fill=255)
    # nothing is tooled inside the well
    g = Image.composite(Image.new("L", g.size, 0), g, well)
    b = Image.composite(Image.new("L", b.size, 0), b, well)
    # the lattice stops short of the medallion and of the corner triangles
    clear = Image.new("L", b.size, 0); dc = ImageDraw.Draw(clear)
    dc.ellipse([P(CX - 168), P(CY - 168), P(CX + 168), P(CY + 168)], fill=255)
    for cx, cy, sx, sy in ((px0, py0, 1, 1), (px1, py0, -1, 1), (px0, py1, 1, -1), (px1, py1, -1, -1)):
        dc.polygon([(P(cx), P(cy)), (P(cx + sx * 70), P(cy)), (P(cx), P(cy + sy * 70))], fill=255)
    dc.ellipse([P(CX - 26), P(82 - 26), P(CX + 26), P(82 + 26)], fill=255)
    dc.ellipse([P(CX - 44), P(505 - 22), P(CX + 44), P(505 + 22)], fill=255)
    dc.rectangle([P(px0 + 60), P(528), P(px1 - 60), P(554)], fill=255)
    b = Image.composite(Image.new("L", b.size, 0), b, clear)

    size = (W * OUT, H * OUT)
    Image.merge("RGB", [im.resize(size, Image.LANCZOS) for im in (g, well, b)]).save(path)
    print("wrote", path, size)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "tools/book/out/tooling.png")
