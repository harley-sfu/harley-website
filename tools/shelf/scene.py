"""The books on the shelves, and the shelves: modelled, given their materials and lit here; paint.py inks the render.

    blender -b -P tools/shelf/scene.py -- tools/shelf/out part=spines [px=260] [samples=128]
    blender -b -P tools/shelf/scene.py -- tools/shelf/out part=bay [px=720] [samples=128]

Same way of working as tools/book/scene.py (the cover book): the surfaces are developed in Blender with their own grain,
wear and relief under one lamp from the upper left, and Freestyle draws a pen line as its own pass.

part=spines  twelve old spines seen straight on, as they stand on a shelf, side by side in one frame. Bindings of some 900
             years: limp vellum or pale tawed skin over sewing cords. They differ in the number and spacing of the raised
             bands (or thongs laced through the cover instead of bands), in the headcaps (rolled, sagging, chipped), in a blank
             panel or none, in how round the spine is, in cockle, stains and wear. No titles, no labels.
             Every spine fills the same box (width 1, height HB): the figures on the page decide each book's height and width,
             and the data bands are painted from 7.5% to 92.5% of that box, so a spine has to cover it.
part=bay     one bay of an old case seen straight on: a back of vertical boards, the shelf board under it with its rounded and
             rubbed front edge, the board above throwing its shadow down the back, and the shadow under the shelf board
             caught on the wall below. Rendered a little wider than one repeat, so paint.py can make it tile.

Written (PNG, in <out>/<part>/): beauty, shade (the same scene in clay), ao, idx (which material), line (Freestyle), alpha.
Plus <part>.json: where each spine (or each band of the bay) is in the frame.
"""
import bpy, bmesh, json, math, os, sys, random
from mathutils import Vector, noise as mnoise

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0]) if argv else os.path.abspath("tools/shelf/out")
OPT = dict(a.split("=", 1) for a in argv[1:] if "=" in a)
PART = OPT.get("part", "spines")
SAMPLES = int(OPT.get("samples", 128))
MAT = dict(vellum=1, band=2, cap=3, panel=4, thong=5, endband=6, back=7, board=8, seam=9, wall=10)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection


# ---------------------------------------------------------------- materials (the node hand of tools/book/scene.py)
class Nodes:
    def __init__(self, name, index):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.m.pass_index = index
        self.t = self.m.node_tree; self.t.nodes.clear()
        self.out = self.t.nodes.new("ShaderNodeOutputMaterial")
        self.co = self.t.nodes.new("ShaderNodeTexCoord")

    def n(self, kind, **props):
        node = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(node, k, v)
        return node

    def link(self, a, b):
        self.t.links.new(a, b)

    def set(self, node, **vals):
        for k, v in vals.items():
            node.inputs[k.replace("_", " ")].default_value = v
        return node

    def coords(self, coords="Object", stretch=None, offset=None):
        src = self.co.outputs[coords]
        if stretch or offset:
            mp = self.n("ShaderNodeMapping")
            if stretch:
                mp.inputs["Scale"].default_value = stretch
            if offset:
                mp.inputs["Location"].default_value = offset
            self.link(src, mp.inputs["Vector"]); src = mp.outputs["Vector"]
        return src

    def noise(self, scale, detail=4.0, rough=0.55, coords="Object", stretch=None, offset=None):
        nz = self.n("ShaderNodeTexNoise"); self.set(nz, Scale=scale, Detail=detail, Roughness=rough)
        self.link(self.coords(coords, stretch, offset), nz.inputs["Vector"])
        return nz

    def ramp(self, fac, stops):
        r = self.n("ShaderNodeValToRGB"); e = r.color_ramp.elements
        e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1)
        e[1].position, e[1].color = stops[-1][0], (*stops[-1][1], 1)
        for pos, c in stops[1:-1]:
            x = e.new(pos); x.color = (*c, 1)
        self.link(fac, r.inputs["Fac"])
        return r

    def mix(self, fac, a, b):
        m = self.n("ShaderNodeMix", data_type="RGBA")
        for sock, v in ((m.inputs[0], fac), (m.inputs[6], a), (m.inputs[7], b)):
            if hasattr(v, "node"):
                self.link(v, sock)
            else:
                sock.default_value = v if isinstance(v, float) else (*v, 1)
        return m.outputs[2]

    def math(self, op, a, b=None, clamp=False):
        m = self.n("ShaderNodeMath", operation=op, use_clamp=clamp)
        for sock, v in ((m.inputs[0], a), (m.inputs[1], b)):
            if v is None:
                continue
            if hasattr(v, "node"):
                self.link(v, sock)
            else:
                sock.default_value = v
        return m.outputs[0]

    def bump(self, height, strength, dist=0.01, normal=None):
        b = self.n("ShaderNodeBump"); self.set(b, Strength=strength, Distance=dist)
        self.link(height, b.inputs["Height"])
        if normal is not None:
            self.link(normal, b.inputs["Normal"])
        return b.outputs["Normal"]

    def dirt(self, dist, inside=False):
        ao = self.n("ShaderNodeAmbientOcclusion", inside=inside, samples=12); self.set(ao, Distance=dist)
        return self.math("SUBTRACT", 1.0, ao.outputs["AO"], clamp=True)

    def finish(self, color, rough, normal=None):
        p = self.n("ShaderNodeBsdfPrincipled")
        for name, v in (("Base Color", color), ("Roughness", rough)):
            if hasattr(v, "node"):
                self.link(v, p.inputs[name])
            elif isinstance(v, tuple):
                p.inputs[name].default_value = (*v, 1)
            else:
                p.inputs[name].default_value = v
        if normal is not None:
            self.link(normal, p.inputs["Normal"])
        self.link(p.outputs[0], self.out.inputs[0])
        return self.m


def srgb(r, g, b):
    f = lambda c: (c / 255 / 12.92) if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b))


CREAM, TAN, STAIN, GRIME = srgb(238, 228, 204), srgb(220, 202, 164), srgb(178, 146, 100), srgb(112, 84, 52)
UMBER_D, UMBER, UMBER_L = srgb(52, 34, 20), srgb(98, 66, 40), srgb(150, 108, 70)


def skin(name, index, seed, stained=1.0, tawed=False):
    """Vellum (or alum-tawed skin, paler and softer): cream going to tan, cockled, follicles of the hair side, water stains
    and tide lines, grime ground into the hollows between the bands and toward the head and foot where hands pulled it out."""
    N = Nodes(name, index)
    off = (seed * 3.1, seed * 1.7, seed * 2.3)
    big = N.noise(1.6, 4, 0.55, offset=off); mid = N.noise(6.5, 4, 0.6, offset=off)
    cream, tan = (srgb(240, 234, 216), srgb(226, 214, 186)) if tawed else (CREAM, TAN)
    base = N.ramp(big.outputs["Fac"], [(0.32, tan), (0.62, cream)]).outputs[0]
    # water stains: blotches with a darker tide line at their rim
    blot = N.noise(2.4, 3, 0.5, offset=(seed * 5.0, 0.3, 0.7))
    tide = N.ramp(blot.outputs["Fac"], [(0.56, (0, 0, 0)), (0.6, (1, 1, 1)), (0.63, (0.25, 0.25, 0.25)), (0.75, (0.25, 0.25, 0.25)), (0.8, (0, 0, 0))]).outputs[0]
    base = N.mix(N.math("MULTIPLY", tide, 0.55 * stained), base, STAIN)
    spots = N.ramp(mid.outputs["Fac"], [(0.62, (0, 0, 0)), (0.74, (1, 1, 1))]).outputs[0]
    base = N.mix(N.math("MULTIPLY", spots, 0.3 * stained), base, STAIN)
    # grime in the hollows: between the bands, under the caps
    base = N.mix(N.math("MULTIPLY", N.dirt(0.05), 2.2 * stained, clamp=True), base, GRIME)
    # pulled from the shelf by the head for nine centuries: dirty toward the head, a little toward the foot
    zz = N.n("ShaderNodeSeparateXYZ"); N.link(N.co.outputs["Object"], zz.inputs[0])
    head = N.ramp(N.math("DIVIDE", zz.outputs["Z"], HB), [(0.0, (0.5, 0.5, 0.5)), (0.12, (0, 0, 0)), (0.80, (0, 0, 0)), (1.0, (1, 1, 1))]).outputs[0]
    smudge = N.ramp(N.noise(9, 3, 0.6, offset=off).outputs["Fac"], [(0.35, (0.2, 0.2, 0.2)), (0.7, (1, 1, 1))]).outputs[0]
    base = N.mix(N.math("MULTIPLY", N.math("MULTIPLY", head, smudge), 0.75 * stained, clamp=True), base, STAIN)
    foll = N.n("ShaderNodeTexVoronoi", feature="F1"); N.set(foll, Scale=160.0); N.link(N.co.outputs["Object"], foll.inputs["Vector"])
    speck = N.ramp(foll.outputs["Distance"], [(0.0, (1, 1, 1)), (0.12, (0, 0, 0))]).outputs[0]
    base = N.mix(N.math("MULTIPLY", speck, 0.14), base, STAIN)
    # rubbed: every rise and edge has gone pale and a little shiny where the shelf and the hand wore it
    rub = N.math("MULTIPLY", N.dirt(0.06, inside=True), N.ramp(N.noise(12, 3, 0.5, offset=off).outputs["Fac"], [(0.3, (0, 0, 0)), (0.6, (1, 1, 1))]).outputs[0], clamp=True)
    base = N.mix(N.math("MULTIPLY", rub, 1.5, clamp=True), base, srgb(246, 240, 224))
    cockle = N.noise(2.2, 4, 0.6, stretch=(2.0, 1.0, 0.6), offset=off)
    normal = N.bump(N.math("ADD", N.math("MULTIPLY", mid.outputs["Fac"], 0.4), cockle.outputs["Fac"]), 0.3, 0.05)
    return N.finish(base, 0.6 if not tawed else 0.75, normal)


def leatherish(name, index, colour, seed):
    """The small dark parts: the tawed thongs, the sewn endbands, the turned-in caps. Brown, rubbed pale on the rise."""
    N = Nodes(name, index)
    patch = N.noise(5, 3, 0.5, offset=(seed, 0, 0))
    base = N.ramp(patch.outputs["Fac"], [(0.3, tuple(c * 0.75 for c in colour)), (0.7, colour)]).outputs[0]
    base = N.mix(N.math("MULTIPLY", N.dirt(0.03), 1.8, clamp=True), base, GRIME)
    grain = N.noise(120, 4, 0.6)
    return N.finish(base, 0.7, N.bump(grain.outputs["Fac"], 0.25, 0.004))


def wood(name, index, along="Z", dark=1.0, seed=0):
    """Old oak: long grain with the rays across it, dark with age and wax, grime in every seam, rubbed pale where touched."""
    N = Nodes(name, index)
    st = (7.0, 7.0, 0.5) if along == "Z" else (0.5, 7.0, 7.0)
    grain = N.n("ShaderNodeTexWave", wave_type="RINGS", rings_direction="Y" if along == "Z" else "Y"); N.set(grain, Scale=1.3, Distortion=6.0, Detail=3.0, Detail_Scale=1.2)
    N.link(N.coords("Object", stretch=st, offset=(seed, seed * 0.7, 0)), grain.inputs["Vector"])
    fine = N.noise(60, 4, 0.6, stretch=st)
    patch = N.noise(1.4, 3, 0.5, offset=(seed, 1, 2))
    base = N.ramp(grain.outputs["Fac"], [(0.15, tuple(c * dark for c in UMBER_D)), (0.55, tuple(c * dark for c in UMBER)), (0.9, tuple(c * dark * 1.1 for c in UMBER))]).outputs[0]
    base = N.mix(N.math("MULTIPLY", patch.outputs["Fac"], 0.5), base, tuple(c * dark for c in UMBER_L))
    rub = N.math("MULTIPLY", N.dirt(0.04, inside=True), N.ramp(N.noise(10, 3).outputs["Fac"], [(0.35, (0, 0, 0)), (0.7, (1, 1, 1))]).outputs[0], clamp=True)
    base = N.mix(N.math("MULTIPLY", rub, 1.4, clamp=True), base, UMBER_L)
    base = N.mix(N.math("MULTIPLY", N.dirt(0.08), 2.0, clamp=True), base, tuple(c * 0.4 for c in UMBER_D))
    normal = N.bump(N.math("ADD", grain.outputs["Fac"], N.math("MULTIPLY", fine.outputs["Fac"], 0.5)), 0.35, 0.01)
    return N.finish(base, 0.55, normal)


clay = bpy.data.materials.new("clay"); clay.use_nodes = True
clay.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.8, .8, .8, 1)
clay.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1.0


def mesh_obj(name, bm, mats, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); col.objects.link(o)
    for m in mats:
        me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o


def box(name, x, y, z, mat, bevel=0.0, segs=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((x[0] + (v.co.x + .5) * (x[1] - x[0]), y[0] + (v.co.y + .5) * (y[1] - y[0]), z[0] + (v.co.z + .5) * (z[1] - z[0])))
    o = mesh_obj(name, bm, [mat], smooth=False)
    if bevel:
        md = o.modifiers.new("bevel", "BEVEL"); md.width = bevel; md.segments = segs; md.limit_method = "ANGLE"
        for p in o.data.polygons:
            p.use_smooth = True
    return o


# ---------------------------------------------------------------- the spines
HB = 6.0                                   # every spine's box: 1 wide, HB tall (x -0.5..0.5, z 0..HB, facing -y)
# n: bands, as the heights of the cords (fractions of HB); kind: raised bands, laced thongs or a smooth back;
# cap: rolled / sag / chip / flat;  panel: (z0, z1) of a blank panel or None;  round: how far the spine bulges;
# tawed: pale tawed skin instead of vellum;  stain: how dirty;  lean: a slight skew of the whole back
SPINES = [
    dict(bands=(0.2, 0.4, 0.6, 0.8), kind="raised", cap="rolled", panel=None, round=0.30, tawed=False, stain=1.0),
    dict(bands=(0.16, 0.32, 0.48, 0.64, 0.82), kind="raised", cap="sag", panel=None, round=0.36, tawed=False, stain=1.2),
    dict(bands=(0.25, 0.5, 0.75), kind="laced", cap="flat", panel=None, round=0.18, tawed=False, stain=0.8),
    dict(bands=(0.22, 0.44, 0.66), kind="raised", cap="chip", panel=(0.70, 0.86), round=0.32, tawed=True, stain=0.9),
    dict(bands=(0.3, 0.7), kind="raised", cap="rolled", panel=(0.38, 0.62), round=0.26, tawed=False, stain=1.3),
    dict(bands=(0.18, 0.36, 0.54, 0.72), kind="laced", cap="sag", panel=None, round=0.22, tawed=True, stain=1.0),
    dict(bands=(0.14, 0.3, 0.46, 0.62, 0.78), kind="raised", cap="chip", panel=None, round=0.40, tawed=False, stain=1.5),
    dict(bands=(), kind="smooth", cap="rolled", panel=(0.18, 0.34), round=0.20, tawed=False, stain=1.1),
    dict(bands=(0.24, 0.42, 0.6, 0.78), kind="raised", cap="flat", panel=None, round=0.34, tawed=True, stain=0.7),
    dict(bands=(0.33, 0.66), kind="laced", cap="rolled", panel=None, round=0.16, tawed=False, stain=1.4),
    dict(bands=(0.2, 0.35, 0.65, 0.8), kind="raised", cap="sag", panel=(0.42, 0.58), round=0.30, tawed=False, stain=1.0),
    dict(bands=(0.12, 0.28, 0.44, 0.6, 0.76, 0.9), kind="raised", cap="chip", panel=None, round=0.28, tawed=True, stain=1.2),
]


def smooth_step(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)


def spine(k, spec, x0):
    """One spine as a curved sheet: a grid over the box, pushed toward the reader by the round of the back, the cords under
    the cover, the headcaps, and cockle; its outline wanders a little, as a skin that has moved for nine centuries does."""
    rng = random.Random(100 + k)
    NX, NZ = 36, 420
    rnd = spec["round"]
    sag_t = 0.10 if spec["cap"] == "sag" else 0.035
    chip = (rng.uniform(0.15, 0.85), rng.uniform(0.08, 0.16), rng.uniform(0.06, 0.12)) if spec["cap"] == "chip" else None
    seed = Vector((k * 13.1, 2.7, k * 0.37))

    def top(u):
        t = HB - 0.02 - sag_t * (1 - (2 * u - 1) ** 2) - 0.02 * mnoise.noise(seed + Vector((u * 3, 0, 9)))
        if chip:
            c, w_, d_ = chip
            t -= d_ * max(0.0, 1 - abs(u - c) / w_) ** 0.7
        return t

    def bot(u):
        return 0.03 + 0.03 * (1 - (2 * u - 1) ** 2) * (1 if spec["cap"] != "flat" else 0.3) + 0.012 * mnoise.noise(seed + Vector((u * 4, 0, 3)))

    def ridge(z, u):
        r = 0.0
        if spec["kind"] in ("raised", "laced"):
            hw = 0.075 if spec["kind"] == "raised" else 0.075
            for b in spec["bands"]:
                d = (z - b * HB) / hw
                if abs(d) < 3:
                    r = max(r, math.exp(-d ** 4))
            if spec["kind"] == "laced":
                # the thong shows through two slots, a short strip either side of the middle
                m = smooth_step(0.08, 0.12, u) * (1 - smooth_step(0.4, 0.44, u)) + smooth_step(0.56, 0.6, u) * (1 - smooth_step(0.88, 0.92, u))
                r *= m
        return r

    bm = bmesh.new()
    vs = []
    for j in range(NZ + 1):
        v = j / NZ
        row = []
        for i in range(NX + 1):
            u = i / NX
            t, b = top(u), bot(u)
            # rows stay level through the middle (so the bands and panels have level edges); only near the head and the
            # foot do they bend to follow the cap
            z = v * HB + (t - HB) * smooth_step(0.8, 1.0, v) + b * (1 - smooth_step(0.0, 0.12, v))
            prof = max(0.0, 1 - (2 * u - 1) ** 2) ** 0.55
            wob = 1 + 0.018 * mnoise.noise(seed + Vector((0, 0, z * 0.9))) + 0.008 * mnoise.noise(seed + Vector((5, 0, z * 4)))
            x = (u - 0.5) * wob
            y = -rnd * prof
            # cords: raised bands stand up from the back; laced thongs sit a little proud of it
            rr = ridge(z, u)
            y -= rr * (0.09 if spec["kind"] == "raised" else 0.035) * prof ** 1.6
            # headcaps: the cover rolls back over the head and the foot
            dt, db = t - z, z - b
            capr = 0.16
            y *= 0.55 + 0.45 * smooth_step(0, capr, dt) if spec["cap"] != "flat" else 0.85 + 0.15 * smooth_step(0, capr, dt)
            y *= 0.6 + 0.4 * smooth_step(0, capr, db)
            if spec["cap"] == "rolled":
                y -= 0.05 * prof * math.exp(-((dt - 0.09) / 0.05) ** 2)
                y -= 0.04 * prof * math.exp(-((db - 0.08) / 0.05) ** 2)
            # cockle: the skin has moved with the damp of centuries
            y -= 0.02 * prof * mnoise.noise(seed + Vector((x * 2.5, 1.0, z * 1.1)))
            ends = math.exp(-dt / 0.6) + 0.7 * math.exp(-db / 0.5)           # pulled by the head off the shelf: creased near the ends
            y -= (0.008 + 0.022 * ends) * prof * mnoise.noise(seed + Vector((x * 7 + z * 3.0, 4.0, z * 7 - x * 2.0)))
            row.append(bm.verts.new((x0 + x, y, z)))
        vs.append(row)
    pz = spec["panel"]
    for j in range(NZ):
        for i in range(NX):
            f = bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
            u = (i + 0.5) / NX
            zc = (vs[j][i].co.z + vs[j + 1][i].co.z) / 2
            mi = 0
            if ridge(zc, u if spec["kind"] == "laced" else 0.5) > 0.35:
                mi = 1 if spec["kind"] == "raised" else 3
            elif pz and pz[0] * HB < zc < pz[1] * HB and 0.16 < u < 0.84:
                mi = 2
            if zc > top(u) - 0.05 or zc < bot(u) + 0.045:
                mi = 4
            f.material_index = mi
    tag = "t" if spec["tawed"] else "v"
    mats = [skin(f"skin{k}", MAT["vellum"], k, spec["stain"], spec["tawed"]),
            skin(f"band{k}", MAT["band"], k, spec["stain"] * 1.2, spec["tawed"]),
            skin(f"panel{k}", MAT["panel"], k + 50, spec["stain"] * 0.8, spec["tawed"]),
            leatherish(f"thong{k}", MAT["thong"], srgb(196, 178, 146) if tag == "t" else srgb(170, 140, 100), k),
            leatherish(f"endband{k}", MAT["endband"], srgb(120, 86, 54), k)]
    return mesh_obj(f"spine{k}", bm, mats)


# ---------------------------------------------------------------- the bay
BAY_W, BAY_H, PLANK, BOARD_T, BOARD_D = 4.4, 2.4, 0.55, 0.30, 0.9     # one repeat is 4 planks = 2.2; rendered two repeats wide


def bay():
    back = wood("back", MAT["back"], along="Z", dark=0.85, seed=3)
    board = wood("board", MAT["board"], along="X", dark=1.0, seed=7)
    seam = Nodes("seam", MAT["seam"]); seam = seam.finish(tuple(c * 0.3 for c in UMBER_D), 0.9)
    rng = random.Random(5)
    x = -BAY_W / 2 - PLANK / 2
    k = 0
    while x < BAY_W / 2 + PLANK:
        w = PLANK
        d = rng.uniform(-0.012, 0.012)
        box(f"plank{k}", (x + 0.012, x + w - 0.012), (0.0 + d, 0.06 + d), (0.0, BAY_H), back, bevel=0.012)
        x += w; k += 1
    box("behind", (-BAY_W, BAY_W), (0.06, 0.1), (-1.0, BAY_H + 1), seam)                       # dark in the seams between the boards
    box("shelf", (-BAY_W, BAY_W), (-BOARD_D, 0.06), (-BOARD_T, 0.0), board, bevel=0.07, segs=5)
    box("shelf above", (-BAY_W, BAY_W), (-BOARD_D, 0.06), (BAY_H, BAY_H + BOARD_T), board, bevel=0.07, segs=5)
    # the wall under the shelf board: plain, only there to take its shadow (paint.py keeps the shadow and drops the wall)
    wm = Nodes("wall", MAT["wall"]); wm = wm.finish((0.8, 0.8, 0.8), 1.0)
    wall = box("wall", (-BAY_W, BAY_W), (0.02, 0.05), (-BOARD_T - 1.2, -BOARD_T), wm)
    # nails: two at the head and two at the foot of every board of the back
    nail = Nodes("nail", MAT["seam"]); nail = nail.finish(tuple(c * 0.5 for c in UMBER_D), 0.5)
    x = -BAY_W / 2 - PLANK / 2
    while x < BAY_W / 2 + PLANK:
        for zc in (0.16, BAY_H - 0.16):
            for dx in (0.16, PLANK - 0.16):
                bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=6, radius=0.015)
                for v in bm.verts:
                    v.co = Vector((x + dx + rng.uniform(-0.02, 0.02) + v.co.x, -0.004 + v.co.y * 0.45, zc + rng.uniform(-0.02, 0.02) + v.co.z))
                mesh_obj("nail", bm, [nail])
        x += PLANK
    return wall


# ---------------------------------------------------------------- lamp, camera, render
def light(name, kind, energy, at, size=0.3, aim=(0, 0, 0), colour=(1.0, 0.9, 0.76)):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = colour
    if kind == "AREA":
        d.size = size
    if kind == "SUN":
        d.angle = size
    o = bpy.data.objects.new(name, d); col.objects.link(o); o.location = at
    o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    return o


cam_d = bpy.data.cameras.new("cam"); cam_d.type = "ORTHO"; cam_d.sensor_fit = "HORIZONTAL"
cam = bpy.data.objects.new("cam", cam_d); col.objects.link(cam); scene.camera = cam
cam.rotation_euler = (math.radians(90), 0, 0)

layout = {}
if PART == "spines":
    GAP = 0.5
    xs = [k * (1 + GAP) for k in range(len(SPINES))]
    for k, s in enumerate(SPINES):
        spine(k, s, xs[k])
    span = xs[-1] + 1 + 2 * 0.25
    PX = int(OPT.get("px", 260))                                           # pixels per unit: the box is PX wide
    RW, RH = int(round(span * PX)), int(round((HB + 0.4) * PX))
    cam_d.ortho_scale = span
    cam.location = (xs[-1] / 2, -10, HB / 2)
    for k, x in enumerate(xs):
        layout[k] = dict(x0=round((x - 0.5 - (xs[-1] / 2 - span / 2)) * PX, 2), x1=round((x + 0.5 - (xs[-1] / 2 - span / 2)) * PX, 2),
                         y0=round((HB / 2 + (HB + 0.4) / 2 - HB) * PX, 2), y1=round((HB / 2 + (HB + 0.4) / 2) * PX, 2), **{kk: v for kk, v in SPINES[k].items()})
    # the one lamp, from the upper left and in front; the room gives back a little
    light("lamp", "SUN", float(OPT.get("lamp", 4.2)), (-9, -5, 6), size=math.radians(4), aim=(0, 0, 0))
    world_strength = 0.18
else:
    bay()
    PX = int(OPT.get("px", 300))
    view_w, z_lo, z_hi = BAY_W / 2 * 1.25, -BOARD_T - 0.5, BAY_H
    RW, RH = int(round(view_w * PX)), int(round((z_hi - z_lo) * PX))
    cam_d.ortho_scale = view_w
    cam.location = (0.0, -10, (z_lo + z_hi) / 2)
    layout = dict(px=PX, plank=PLANK, repeat=4 * PLANK, x_left=-view_w / 2, z_lo=z_lo, z_hi=z_hi, board_t=BOARD_T, bay_h=BAY_H)
    light("lamp", "SUN", float(OPT.get("lamp", 4.0)), (-6, -9, 9), size=math.radians(6), aim=(0, 0, 0))
    world_strength = 0.25

world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (1.0, 0.9, 0.78, 1); world.node_tree.nodes["Background"].inputs[1].default_value = world_strength

scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = kind; prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            scene.cycles.device = "GPU"; break
    except Exception:
        pass
scene.cycles.samples = SAMPLES; scene.cycles.use_denoising = True; scene.cycles.max_bounces = 4
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = RW, RH, 100
scene.render.film_transparent = True
vl = scene.view_layers[0]
vl.use_pass_ambient_occlusion = True; vl.use_pass_material_index = True; vl.use_pass_diffuse_color = True
scene.render.use_freestyle = True; vl.use_freestyle = True
fs = vl.freestyle_settings; fs.as_render_pass = True; fs.crease_angle = math.radians(150)
ls = fs.linesets[0] if fs.linesets else fs.linesets.new("pen")
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new("pen")
ls.select_silhouette = ls.select_border = ls.select_crease = ls.select_external_contour = True
ls.select_material_boundary = False          # the edges of bands and panels are drawn by paint.py, from idx
ls.linestyle.thickness = float(OPT.get("pen", 2.2)) * PX / 260; ls.linestyle.color = (0, 0, 0)
scene.render.line_thickness_mode = "ABSOLUTE"; scene.render.line_thickness = 1.0

scene.use_nodes = True
tree = scene.node_tree; tree.nodes.clear()
rl = tree.nodes.new("CompositorNodeRLayers")
DEST = OUT + "/" + PART


def writer(slots):
    fo = tree.nodes.new("CompositorNodeOutputFile"); fo.base_path = DEST
    fo.format.file_format = "PNG"; fo.format.color_mode = "RGB"; fo.format.color_depth = "8"
    fo.file_slots.clear()
    for name, socket in slots:
        fo.file_slots.new(name + "_"); tree.links.new(socket, fo.inputs[-1])
    return fo


div = tree.nodes.new("CompositorNodeMath"); div.operation = "DIVIDE"; div.inputs[1].default_value = 10.0
tree.links.new(rl.outputs["IndexMA"], div.inputs[0])
sa = tree.nodes.new("CompositorNodeSeparateColor"); tree.links.new(rl.outputs["Freestyle"], sa.inputs[0])
fo_main = writer([("beauty", rl.outputs["Image"]), ("albedo", rl.outputs["DiffCol"]), ("ao", rl.outputs["AO"]), ("idx", div.outputs[0]), ("line", sa.outputs["Alpha"]), ("alpha", rl.outputs["Alpha"])])
fo_clay = writer([("shade", rl.outputs["Image"])])
scene.render.filepath = DEST + "/_scratch_"
scene.render.image_settings.file_format = "PNG"
os.makedirs(DEST, exist_ok=True)

scene.frame_set(0)
scene.view_settings.view_transform = "Standard"; scene.view_settings.look = "None"
vl.material_override = None; fo_main.mute, fo_clay.mute = False, True
bpy.ops.render.render(write_still=False)
vl.material_override = clay; scene.cycles.samples = 48; scene.render.use_freestyle = False
fo_main.mute, fo_clay.mute = True, False
bpy.ops.render.render(write_still=False)
json.dump(dict(w=RW, h=RH, px=PX, items=layout), open(f"{OUT}/{PART}.json", "w"), indent=1)
print("rendered", PART, RW, RH)
