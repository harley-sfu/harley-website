"""The Harley as an object: modelled, given its materials and lit here; paint.py then draws over the render.

    blender -b -P tools/book/scene.py -- tools/book/out [frames=0,20,43] [w=1400] [h=1100] [samples=160]

Same way of working as the kitchen on Ty's own site (personal-site/lookdev): the look is made in Blender (surfaces with their
own grain, wear and relief, one lamp), and the browser only plays the finished frames.

What is modelled, and from what (reference board 03, "the book as an object", and the cover in the anime). A binding of some
900 years: wooden boards in leather, sewn on cords, vellum inside.
  two boards with cushioned edges; a rounded spine with five raised bands; a text block cut in gatherings so the fore-edge and
  head read as leaves; a first leaf that dips into the gutter; a vellum pastedown inside the front board with the cords
  showing through it and leather turn-ins round it; a ribbon;
  on the front board a raised medallion band with eight domed bosses in collars, brass corner pieces and catch plates, nails,
  and the tooling map from tooling.py pressed into the leather (rules, rope band, corner triangles, sun, moon, waves, lattice).

Written per frame (PNG): beauty (the render), shade (the same scene in clay, for where the shadows fall), ao, idx (which
material), tool (the tooling map as seen), line (Freestyle pen line), alpha. Plus frames.json: where the cover's face and the
first leaf are in each frame, so the page can lay the live rings on the medallion.

Frames: 0..TURN the book turns to face the reader; TURN..LAST the front board swings open on its spine.
"""
import bpy, bmesh, json, math, os, sys, random
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0]) if argv else os.path.abspath("tools/book/out")
OPT = dict(a.split("=", 1) for a in argv[1:] if "=" in a)
RW, RH = int(OPT.get("w", 1400)), int(OPT.get("h", 1100))
SAMPLES = int(OPT.get("samples", 160))
TURN, LAST = 14, 43
YAW0, PITCH0, OPEN1 = -27.0, 6.0, 168.0

W, H, D, BT = 2.0, 3.0, 0.60, 0.06          # the book: width, height, thickness, board thickness
U = W / 400.0                               # one layout unit of the cover (400 x 600)
CX, CY = 200, 292
MAT = dict(leather=1, gilt=2, boss=3, edge=4, leaf=5, vellum=6, ribbon=7, turnin=8)
BANDS = (0.42, 0.96, 1.5, 2.04, 2.58)       # where the cords cross the spine
rnd = random.Random(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection
tool_img = bpy.data.images.load(os.path.join(OUT, "tooling.png")); tool_img.colorspace_settings.name = "Non-Color"


# ---------------------------------------------------------------- materials
class Nodes:
    """A small hand for wiring shader nodes."""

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

    def noise(self, scale, detail=4.0, rough=0.55, coords="Object", stretch=None):
        nz = self.n("ShaderNodeTexNoise"); self.set(nz, Scale=scale, Detail=detail, Roughness=rough)
        src = self.co.outputs[coords]
        if stretch:
            mp = self.n("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch
            self.link(src, mp.inputs["Vector"]); src = mp.outputs["Vector"]
        self.link(src, nz.inputs["Vector"])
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
            if hasattr(v, "is_linked") or hasattr(v, "node"):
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

    def finish(self, color, rough, normal=None, metallic=0.0, coat=0.0, tool=None, sss=0.0):
        p = self.n("ShaderNodeBsdfPrincipled")
        for name, v in (("Base Color", color), ("Roughness", rough), ("Metallic", metallic), ("Coat Weight", coat), ("Subsurface Weight", sss)):
            if hasattr(v, "node"):
                self.link(v, p.inputs[name])
            elif isinstance(v, tuple):
                p.inputs[name].default_value = (*v, 1)
            else:
                p.inputs[name].default_value = v
        if normal is not None:
            self.link(normal, p.inputs["Normal"])
        self.link(p.outputs[0], self.out.inputs[0])
        aov = self.n("ShaderNodeOutputAOV"); aov.aov_name = "tool"
        if tool is not None:
            self.link(tool, aov.inputs["Color"])
        else:
            aov.inputs["Color"].default_value = (0, 0, 0, 1)
        return self.m


def srgb(r, g, b):
    f = lambda c: (c / 255 / 12.92) if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b))


UMBER_D, UMBER, UMBER_L = srgb(58, 36, 21), srgb(104, 68, 40), srgb(158, 112, 72)
GOLD, GOLD_D = srgb(214, 172, 96), srgb(96, 68, 34)


def leather(name, index, tooled=False, dark=1.0):
    """Old calf: pebbled grain, long creases, darker where hands did not reach, rubbed pale on every edge.
    Tooled: the map presses the lines into it and lays worn gold leaf in the gilt ones."""
    N = Nodes(name, index)
    grain = N.noise(210, 5, 0.6); pebble = N.n("ShaderNodeTexVoronoi", feature="DISTANCE_TO_EDGE"); N.set(pebble, Scale=95.0)
    N.link(N.co.outputs["Object"], pebble.inputs["Vector"])
    crease = N.noise(3.2, 6, 0.62, stretch=(1.0, 1.0, 0.35))
    patch = N.noise(1.6, 3, 0.5)
    base = N.ramp(patch.outputs["Fac"], [(0.3, tuple(c * dark for c in UMBER_D)), (0.55, tuple(c * dark for c in UMBER)), (0.78, tuple(c * dark * 1.08 for c in UMBER))]).outputs[0]
    # rubbed edges: where the surface turns a corner the leather has gone pale, unevenly
    edge = N.n("ShaderNodeAmbientOcclusion", inside=True, samples=8); N.set(edge, Distance=0.07)
    rub = N.math("MULTIPLY", N.math("SUBTRACT", 1.0, edge.outputs["AO"], clamp=True), N.ramp(N.noise(14, 3).outputs["Fac"], [(0.35, (0, 0, 0)), (0.7, (1, 1, 1))]).outputs[0], clamp=True)
    if not tooled:
        base = N.mix(N.math("MULTIPLY", rub, 1.6, clamp=True), base, tuple(c * dark for c in UMBER_L))
    # grime where two surfaces meet
    dirt = N.n("ShaderNodeAmbientOcclusion", samples=8); N.set(dirt, Distance=0.06)
    base = N.mix(N.math("SUBTRACT", 1.0, dirt.outputs["AO"], clamp=True), base, tuple(c * 0.45 for c in UMBER_D))
    height = N.math("ADD", N.math("MULTIPLY", grain.outputs["Fac"], 0.5), N.math("MULTIPLY", pebble.outputs["Distance"], 2.2))
    normal = N.bump(height, 0.32, 0.004)
    normal = N.bump(crease.outputs["Fac"], 0.22, 0.03, normal)
    rough = N.ramp(patch.outputs["Fac"], [(0.2, (0.42, 0.42, 0.42)), (0.8, (0.62, 0.62, 0.62))]).outputs[0]
    metal, tool = 0.0, None
    if tooled:      # a sheet has no corners to find: it is rubbed toward its border, and in a few places where the book was held
        uvs = N.n("ShaderNodeSeparateXYZ"); N.link(N.co.outputs["UV"], uvs.inputs[0])
        du = N.math("MINIMUM", uvs.outputs[0], N.math("SUBTRACT", 1.0, uvs.outputs[0])); dv = N.math("MINIMUM", uvs.outputs[1], N.math("SUBTRACT", 1.0, uvs.outputs[1]))
        near = N.math("SUBTRACT", 1.0, N.math("MULTIPLY", N.math("MINIMUM", N.math("MULTIPLY", du, 1.5), dv), 9.0, clamp=True), clamp=True)
        held = N.ramp(N.noise(2.4, 3, 0.5).outputs["Fac"], [(0.60, (0, 0, 0)), (0.72, (1, 1, 1))]).outputs[0]
        rub2 = N.math("MULTIPLY", N.math("MAXIMUM", near, N.math("MULTIPLY", held, 0.55)), N.ramp(N.noise(11, 3).outputs["Fac"], [(0.38, (0, 0, 0)), (0.66, (1, 1, 1))]).outputs[0], clamp=True)
        base = N.mix(N.math("MULTIPLY", rub2, 1.2, clamp=True), base, tuple(c * dark for c in UMBER_L))
        tex = N.n("ShaderNodeTexImage"); tex.image = tool_img; tex.extension = "CLIP"; tool = tex.outputs["Color"]
        sep = N.n("ShaderNodeSeparateColor"); N.link(tex.outputs["Color"], sep.inputs[0])
        gilt, blind = sep.outputs[0], sep.outputs[2]
        pressed = N.math("ADD", gilt, N.math("MULTIPLY", blind, 0.7), clamp=True)
        normal = N.bump(N.math("SUBTRACT", 1.0, pressed), 0.9, 0.006, normal)             # the tool has gone into the leather
        base = N.mix(N.math("MULTIPLY", blind, 0.55), base, tuple(c * 0.5 for c in UMBER_D))
        # gold leaf in the gilt lines, worn through here and there to the leather
        worn = N.ramp(N.noise(26, 4, 0.6).outputs["Fac"], [(0.36, (0, 0, 0)), (0.52, (1, 1, 1))]).outputs[0]
        leaf_on = N.math("MULTIPLY", gilt, worn, clamp=True)
        base = N.mix(leaf_on, base, GOLD)
        metal = N.math("MULTIPLY", leaf_on, 0.85)
        rough = N.mix(leaf_on, rough, (0.3, 0.3, 0.3))
    return N.finish(base, rough, normal, metallic=metal, tool=tool)


def brass():
    """Brass that has been handled for centuries: bright where it is rubbed, brown in every corner, fine scratches."""
    N = Nodes("gilt", MAT["gilt"])
    dirt = N.n("ShaderNodeAmbientOcclusion", samples=8); N.set(dirt, Distance=0.035)
    tarnish = N.math("MULTIPLY", N.math("SUBTRACT", 1.0, dirt.outputs["AO"], clamp=True), 1.7, clamp=True)
    blot = N.ramp(N.noise(9, 4).outputs["Fac"], [(0.4, (0, 0, 0)), (0.75, (1, 1, 1))]).outputs[0]
    base = N.mix(N.math("MAXIMUM", tarnish, N.math("MULTIPLY", blot, 0.35)), GOLD, GOLD_D)
    scratch = N.noise(260, 2, 0.5, stretch=(1.0, 0.04, 1.0))
    normal = N.bump(scratch.outputs["Fac"], 0.08, 0.002)
    rough = N.ramp(N.noise(30, 3).outputs["Fac"], [(0.3, (0.26, 0.26, 0.26)), (0.75, (0.5, 0.5, 0.5))]).outputs[0]
    return N.finish(base, rough, normal, metallic=N.math("SUBTRACT", 1.0, N.math("MULTIPLY", tarnish, 0.6), clamp=True))


def stone():
    """The bosses: polished red-brown stone, cloudy inside."""
    N = Nodes("boss", MAT["boss"])
    cloud = N.noise(22, 5, 0.6)
    base = N.ramp(cloud.outputs["Fac"], [(0.3, srgb(92, 34, 20)), (0.55, srgb(142, 62, 34)), (0.8, srgb(176, 96, 58))]).outputs[0]
    return N.finish(base, 0.16, coat=0.6)


def skin(name, index, tone=1.0, stained=1.0):
    """Vellum: calfskin, cream going to tan, cockled, with the follicles of the hair side and the stains of its age."""
    N = Nodes(name, index)
    big = N.noise(1.3, 4, 0.55); mid = N.noise(7, 4, 0.6)
    cream, tan, stain = srgb(236, 224, 196), srgb(214, 194, 154), srgb(176, 146, 100)
    base = N.ramp(big.outputs["Fac"], [(0.3, tuple(c * tone for c in tan)), (0.62, tuple(c * tone for c in cream))]).outputs[0]
    blots = N.ramp(mid.outputs["Fac"], [(0.60, (0, 0, 0)), (0.74, (1, 1, 1))]).outputs[0]
    base = N.mix(N.math("MULTIPLY", blots, 0.35 * stained), base, stain)
    # dirt at the edges, where fingers turned it
    uvs = N.n("ShaderNodeSeparateXYZ"); N.link(N.co.outputs["UV"], uvs.inputs[0])       # a sheet: dirty toward its border, more at the corners
    du = N.math("MINIMUM", uvs.outputs[0], N.math("SUBTRACT", 1.0, uvs.outputs[0])); dv = N.math("MINIMUM", uvs.outputs[1], N.math("SUBTRACT", 1.0, uvs.outputs[1]))
    near = N.math("SUBTRACT", 1.0, N.math("MULTIPLY", N.math("MINIMUM", N.math("MULTIPLY", du, 1.5), dv), 7.0, clamp=True), clamp=True)
    grime = N.math("MULTIPLY", N.math("MULTIPLY", near, near), N.ramp(N.noise(5, 4, 0.6).outputs["Fac"], [(0.3, (0.25, 0.25, 0.25)), (0.7, (1, 1, 1))]).outputs[0])
    base = N.mix(N.math("MULTIPLY", grime, 0.8 * stained, clamp=True), base, tuple(c * 0.8 for c in stain))
    foll = N.n("ShaderNodeTexVoronoi", feature="F1"); N.set(foll, Scale=380.0); N.link(N.co.outputs["Object"], foll.inputs["Vector"])
    speck = N.ramp(foll.outputs["Distance"], [(0.0, (1, 1, 1)), (0.12, (0, 0, 0))]).outputs[0]
    base = N.mix(N.math("MULTIPLY", speck, 0.18), base, stain)
    normal = N.bump(N.math("ADD", N.math("MULTIPLY", mid.outputs["Fac"], 0.6), big.outputs["Fac"]), 0.35, 0.02)
    return N.finish(base, 0.62, normal, sss=0.0)


def leaves():
    """The cut edges of the text block: hundreds of leaves, seen as fine lines, browner toward the boards."""
    N = Nodes("edge", MAT["edge"])
    lines = N.n("ShaderNodeTexWave", wave_type="BANDS", bands_direction="Y"); N.set(lines, Scale=150.0, Distortion=1.6, Detail=2.0)
    N.link(N.co.outputs["Object"], lines.inputs["Vector"])
    wide = N.noise(3, 3, 0.5)
    base = N.ramp(lines.outputs["Fac"], [(0.2, srgb(150, 124, 86)), (0.6, srgb(222, 206, 172)), (0.9, srgb(240, 228, 200))]).outputs[0]
    base = N.mix(N.math("MULTIPLY", wide.outputs["Fac"], 0.35), base, srgb(170, 140, 96))
    return N.finish(base, 0.7, N.bump(lines.outputs["Fac"], 0.5, 0.004))


def cloth():
    N = Nodes("ribbon", MAT["ribbon"])
    weave = N.n("ShaderNodeTexWave", wave_type="BANDS", bands_direction="DIAGONAL"); N.set(weave, Scale=220.0)
    N.link(N.co.outputs["Object"], weave.inputs["Vector"])
    base = N.ramp(weave.outputs["Fac"], [(0.2, srgb(92, 34, 22)), (0.8, srgb(140, 58, 36))]).outputs[0]
    return N.finish(base, 0.75, N.bump(weave.outputs["Fac"], 0.3, 0.003))


M = dict(leather=leather("leather", MAT["leather"]), face=leather("face", MAT["leather"], tooled=True), turnin=leather("turnin", MAT["turnin"], dark=0.82),
         gilt=brass(), boss=stone(), edge=leaves(), leaf=skin("leaf", MAT["leaf"], stained=0.6), vellum=skin("vellum", MAT["vellum"], tone=0.9, stained=1.25), ribbon=cloth())
clay = bpy.data.materials.new("clay"); clay.use_nodes = True
clay.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.8, .8, .8, 1)
clay.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1.0


# ---------------------------------------------------------------- mesh helpers (all in the book's own coordinates)
# x: spine (0) to fore-edge (W)    y: front board (-D/2, toward the reader) to back board (+D/2)    z: foot (0) to head (H)
def obj(name, bm, mat, smooth=False, bevel=0.0):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); col.objects.link(o); me.materials.append(M[mat])
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if bevel:
        md = o.modifiers.new("bevel", "BEVEL"); md.width = bevel; md.segments = 3; md.limit_method = "ANGLE"; md.angle_limit = math.radians(40)
    return o


def box(name, x, y, z, mat, bevel=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((x[0] + (v.co.x + .5) * (x[1] - x[0]), y[0] + (v.co.y + .5) * (y[1] - y[0]), z[0] + (v.co.z + .5) * (z[1] - z[0])))
    return obj(name, bm, mat, bevel=bevel)


def prism(name, pts, y0, y1, mat, bevel=0.0):
    """A flat piece: an outline in (x, z), from y0 to y1."""
    bm = bmesh.new()
    a = [bm.verts.new((px, y0, pz)) for px, pz in pts]; b = [bm.verts.new((px, y1, pz)) for px, pz in pts]
    bm.faces.new(a); bm.faces.new(b)
    for i in range(len(pts)):
        bm.faces.new((a[i], a[(i + 1) % len(pts)], b[(i + 1) % len(pts)], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj(name, bm, mat, bevel=bevel)


def lathe(name, profile, at, mat, seg=48, smooth=True, side=-1):
    """A solid of revolution about the board's normal: profile is [(radius, height above the board)], at is (x, z).
    side -1 stands on the outside of the front board, +1 on its inside."""
    y_board = -D / 2 if side < 0 else -D / 2 + BT
    bm = bmesh.new(); rings = []
    for r, hgt in profile:
        rings.append([bm.verts.new((at[0] + r * math.cos(2 * math.pi * k / seg), y_board + side * hgt, at[1] + r * math.sin(2 * math.pi * k / seg))) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # the page culls back faces: make sure the solid's skin looks away from the board
    if sum(f.normal.y * side for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return obj(name, bm, mat, smooth=smooth)


def sheet(name, x, z, y_of, mat, nx=2, nz=2, uv=False, facing=-1):
    """A sheet over x by z whose depth is y_of(x, z); facing -1 looks toward the reader."""
    bm = bmesh.new(); grid = [[bm.verts.new((x[0] + (x[1] - x[0]) * i / nx, 0, z[0] + (z[1] - z[0]) * j / nz)) for i in range(nx + 1)] for j in range(nz + 1)]
    for row in grid:
        for v in row:
            v.co.y = y_of(v.co.x, v.co.z)
    uv = True
    lay_uv = bm.loops.layers.uv.new() if uv else None
    for j in range(nz):
        for i in range(nx):
            f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            if uv:
                for loop in f.loops:
                    loop[lay_uv].uv = (loop.vert.co.x / W, loop.vert.co.z / H)   # layout (0..400, 0..600) is the block 0..W, 0..H
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj(name, bm, mat, smooth=True)
    if (o.data.polygons[0].normal.y > 0) != (facing > 0):
        o.data.flip_normals()
    return o


def lay(u, v):
    """Cover layout units (400 x 600, y down) to book x, z."""
    return u * U, H - v * U


root = bpy.data.objects.new("book", None); col.objects.link(root)
C = Vector((W / 2, 0, H / 2))
hinge = bpy.data.objects.new("hinge", None); col.objects.link(hinge)
HP = Vector((0.0, -D / 2 + BT / 2, 0)); hinge.parent = root; hinge.location = HP - C
static, front = [], []

# ---- the boards and the joint
static.append(box("back board", (-0.03, W + 0.05), (D / 2 - BT, D / 2), (-0.05, H + 0.05), "leather", bevel=0.018))
front.append(box("front board", (0.07, W + 0.05), (-D / 2, -D / 2 + BT), (-0.05, H + 0.05), "leather", bevel=0.018))
front.append(box("joint", (0.0, 0.075), (-D / 2 + 0.012, -D / 2 + BT - 0.006), (-0.045, H + 0.045), "leather", bevel=0.01))
# the tooled face: a sheet laid on the board, mapped to the layout so the tooling lands where the page puts the rings
face = sheet("face", (0.07, W + 0.05), (-0.05, H + 0.05), lambda x, z: -D / 2 - 0.0006, "face", uv=True); front.append(face)

# ---- inside the front board: turn-ins of leather with mitred corners, a vellum pastedown, the cords under it
yi = -D / 2 + BT
x0, x1, z0, z1, t = 0.075, W + 0.045, -0.045, H + 0.045, 0.15
for name, pts in (("foot", [(x0, z0), (x1, z0), (x1 - t, z0 + t), (x0, z0 + t)]), ("head", [(x0, z1), (x1, z1), (x1 - t, z1 - t), (x0, z1 - t)]),
                  ("fore", [(x1, z0), (x1, z1), (x1 - t, z1 - t), (x1 - t, z0 + t)])):
    front.append(prism("turn-in " + name, pts, yi - 0.001, yi + 0.006, "turnin", bevel=0.002))
front.append(sheet("pastedown", (x0, x1 - t + 0.012), (z0 + t - 0.012, z1 - t + 0.012),
                   lambda x, z: yi + 0.008 + 0.004 * math.sin(x * 5.1 + z * 2.3) * math.sin(z * 4.3 - x * 1.7)
                   + sum(0.014 * math.exp(-((z - zb) / 0.034) ** 2) * max(0.0, 1 - (x - x0) / 0.62) ** 0.6 for zb in BANDS),
                   "vellum", nx=70, nz=160, facing=1))

# ---- the medallion: a raised band between the two pairs of rules, with a bead on each rim, and a lip to the well
mx, mz = lay(CX, CY)
front.append(lathe("medallion band", [(138.5 * U, 0.0), (139.5 * U, 0.012), (141.5 * U, 0.016), (143 * U, 0.010), (155 * U, 0.010), (156.5 * U, 0.016), (158.5 * U, 0.012), (159.5 * U, 0.0)], (mx, mz), "gilt", seg=128))
front.append(lathe("well lip", [(133.2 * U, 0.0), (133.2 * U, 0.008), (135.6 * U, 0.011), (137.2 * U, 0.0)], (mx, mz), "gilt", seg=128))
# eight bosses on the band: a dome in a collar, as on the Hunterston brooch (board 02) and the discs of the Harley's cover
for k in range(8):
    t_ = -math.pi / 2 + k * math.pi / 4
    bx, bz = lay(CX + 149 * math.cos(t_), CY + 149 * math.sin(t_)); r = 11.2 * U
    dome = [(r * math.sin(a), 0.012 + 0.036 * math.cos(a)) for a in [math.pi / 2 * (1 - j / 12) for j in range(13)]]
    front.append(lathe(f"boss {k}", [(r, 0.012)] + dome[1:], (bx, bz), "boss"))
    front.append(lathe(f"collar {k}", [(r * 1.36, 0.0), (r * 1.34, 0.012), (r * 1.0, 0.012), (r * 0.98, 0.0)], (bx, bz), "gilt", smooth=False))
# brass corner pieces with three rivets each, wrapped over the board's edge
for sx, sz in ((0, 0), (1, 0), (0, 1), (1, 1)):
    cx0, cz0 = (W + 0.05 if sx else 0.07), (H + 0.05 if sz else -0.05)
    dx, dz = (-1 if sx else 1), (-1 if sz else 1); s = 0.30 if sx else 0.24
    pts = [(cx0 + dx * (px - 0.008), cz0 + dz * (pz - 0.008)) for px, pz in ((0, 0), (s, 0), (s * .62, s * .2), (s * .2, s * .62), (0, s))]
    front.append(prism(f"corner {sx}{sz}", pts, -D / 2 - 0.009, -D / 2 + BT * 0.5, "gilt", bevel=0.004))
    for px, pz in ((s * .2, s * .2), (s * .66, s * .1), (s * .1, s * .66)):
        front.append(lathe("rivet", [(0.014, 0.009), (0.012, 0.016), (0.006, 0.02), (0.0, 0.021)], (cx0 + dx * px, cz0 + dz * pz), "gilt", seg=14))
# two brass catch plates on the fore-edge, where the straps of an old binding closed (the straps are gone)
for zc in (H * 0.27, H * 0.73):
    pts = [(W + 0.052, zc - 0.07), (W - 0.10, zc - 0.07), (W - 0.17, zc - 0.035), (W - 0.215, zc), (W - 0.17, zc + 0.035), (W - 0.10, zc + 0.07), (W + 0.052, zc + 0.07)]
    front.append(prism("catch plate", pts, -D / 2 - 0.008, -D / 2 + BT * .5, "gilt", bevel=0.004))
    for px, pz in ((W - 0.16, 0.0), (W - 0.07, -0.038), (W - 0.07, 0.038)):
        front.append(lathe("catch rivet", [(0.015, 0.008), (0.013, 0.016), (0.006, 0.02), (0.0, 0.021)], (px, zc + pz), "gilt", seg=14))
    front.append(box("catch pin", (W + 0.02, W + 0.075), (-D / 2 + 0.004, -D / 2 + 0.03), (zc - 0.022, zc + 0.022), "gilt", bevel=0.004))
# a domed nail at the middle of each side of the panel
for u_, v_ in ((CX, 26.5), (CX, 573.5), (40.5, 300), (373.5, 300)):
    front.append(lathe("nail", [(0.026, 0.0), (0.026, 0.006), (0.02, 0.016), (0.01, 0.022), (0.0, 0.024)], lay(u_, v_), "gilt", seg=18))

# ---- the spine: a rounded back with five raised bands
seg = 14


def spine_strip(name, zs, lift):
    bm = bmesh.new(); rows = []
    for z, l in zip(zs, lift):
        rows.append([bm.verts.new((-0.03 - (0.11 + l) * math.sin(math.pi * k / seg), -D / 2 + 0.012 + (D - 0.024) * k / seg, z)) for k in range(seg + 1)])
    for a, b in zip(rows, rows[1:]):
        for k in range(seg):
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj(name, bm, "leather", smooth=True)


static.append(spine_strip("spine", [-0.05, H + 0.05], [0, 0]))
for z in BANDS:
    static.append(spine_strip("raised band", [z - 0.04, z - 0.022, z + 0.022, z + 0.04], [0, 0.024, 0.024, 0]))

# ---- the text block, in gatherings: each a slab a hair off its neighbours, so the fore-edge and the head read as leaves
y_in0, y_in1 = -D / 2 + BT + 0.016, D / 2 - BT - 0.002
n = 26; t = (y_in1 - y_in0) / n
for i in range(n):
    y0 = y_in0 + i * t
    fore = W - 0.035 - 0.022 * math.sin(math.pi * (i + .5) / n) + rnd.uniform(-0.006, 0.006)     # a slightly hollow fore-edge
    static.append(box(f"gathering {i}", (0.03, fore), (y0 + 0.001, y0 + t - 0.001), (0.03 + rnd.uniform(-0.004, 0.004), H - 0.03 + rnd.uniform(-0.005, 0.005)), "edge", bevel=0.003))
# the leaves on top of the block: a few seen stepped at the fore-edge and foot, the first one dipping into the gutter and cockled
def leaf_y(k):
    return lambda x, z: (y_in0 - 0.004 * (k + 1) + 0.075 * math.exp(-max(0.0, x - 0.03) / 0.16)
                         + 0.0035 * math.sin(x * 4.2 + z * 1.9 + k) * math.sin(z * 3.1 - x * 1.3 + 2 * k))


for k in (3, 2, 1):
    d = 0.012 * k
    static.append(sheet(f"leaf {k}", (0.03, W - 0.05 + d * 0.6 + rnd.uniform(-0.004, 0.004)), (0.035 - d * 0.5, H - 0.035 + rnd.uniform(-0.006, 0.004)), leaf_y(-k), "leaf", nx=40, nz=40))
LX0, LX1, LZ0, LZ1 = 0.03, W - 0.05, 0.035, H - 0.035
leaf = sheet("leaf", (LX0, LX1), (LZ0, LZ1), leaf_y(3), "leaf", nx=70, nz=90); static.append(leaf)
# a ribbon out of the foot of the block
bm = bmesh.new(); pts = [(W * 0.62 + 0.05 * math.sin(k / 11 * 3.0), 0.02 * math.sin(k / 11 * 5.0), 0.035 - k / 11 * 0.36) for k in range(12)]
vs = [(bm.verts.new((px - 0.03, py, pz)), bm.verts.new((px + 0.03, py, pz))) for px, py, pz in pts]
for a, b in zip(vs, vs[1:]):
    bm.faces.new((a[0], a[1], b[1], b[0]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
static.append(obj("ribbon", bm, "ribbon", smooth=True))

for o in static:
    o.parent = root; o.location = -C
for o in front:
    o.parent = hinge; o.location = -HP

# ---------------------------------------------------------------- camera and light
cam_d = bpy.data.cameras.new("cam"); cam_d.lens = 85; cam_d.sensor_width = 36
cam = bpy.data.objects.new("cam", cam_d); col.objects.link(cam); scene.camera = cam
view_w = 2 * W + 0.62                                    # the open book must fit: the board swung left of the spine, the block right of it
dist = view_w * cam_d.lens / cam_d.sensor_width
cam.location = (-W / 2, -dist, 0.0); cam.rotation_euler = (math.radians(90), 0, 0)


def light(name, kind, energy, at, size=0.3, colour=(1, 1, 1), aim=None):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = colour
    if kind == "POINT":
        d.shadow_soft_size = size
    if kind == "AREA":
        d.size = size
    o = bpy.data.objects.new(name, d); col.objects.link(o); o.location = at
    if aim is not None:
        o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    return o


# the reading lamp: close, above and to the left, warm; its light falls off across the cover and the bosses throw shadows
light("reading lamp", "POINT", float(OPT.get("lamp", 420)), (-1.9, -3.1, 2.5), size=0.12, colour=(1.0, 0.86, 0.66))
# what comes back off the room: a broad, weak fill from the lower right, and a thin edge of light from behind on the right
light("room", "AREA", float(OPT.get("fill", 60)), (2.8, -3.6, -1.2), size=4.0, colour=(1.0, 0.93, 0.84), aim=(0, 0, 0))
light("edge", "AREA", float(OPT.get("rim", 220)), (3.4, 1.6, 1.4), size=1.6, colour=(1.0, 0.9, 0.78), aim=(0.4, 0, 0))
world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (1.0, 0.9, 0.78, 1); world.node_tree.nodes["Background"].inputs[1].default_value = 0.035

# ---------------------------------------------------------------- render set-up: Cycles, Freestyle as its own pass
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
vl.use_pass_ambient_occlusion = True; vl.use_pass_material_index = True
aov = vl.aovs.add(); aov.name = "tool"; aov.type = "COLOR"
scene.render.use_freestyle = True; vl.use_freestyle = True
fs = vl.freestyle_settings; fs.as_render_pass = True; fs.crease_angle = math.radians(134)
ls = fs.linesets[0] if fs.linesets else fs.linesets.new("pen")
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new("pen")
ls.select_silhouette = ls.select_border = ls.select_crease = ls.select_external_contour = True
ls.select_material_boundary = True
ls.linestyle.thickness = 1.7 * RW / 1400; ls.linestyle.color = (0, 0, 0)
scene.render.line_thickness_mode = "ABSOLUTE"; scene.render.line_thickness = 1.0

scene.use_nodes = True
tree = scene.node_tree; tree.nodes.clear()
rl = tree.nodes.new("CompositorNodeRLayers")


def writer(folder, slots):
    fo = tree.nodes.new("CompositorNodeOutputFile"); fo.base_path = OUT + "/" + folder
    fo.format.file_format = "PNG"; fo.format.color_mode = "RGB"; fo.format.color_depth = "8"
    fo.file_slots.clear()
    for name, socket in slots:
        fo.file_slots.new(name + "_"); tree.links.new(socket, fo.inputs[-1])
    return fo


div = tree.nodes.new("CompositorNodeMath"); div.operation = "DIVIDE"; div.inputs[1].default_value = 10.0
tree.links.new(rl.outputs["IndexMA"], div.inputs[0])
sa = tree.nodes.new("CompositorNodeSeparateColor"); tree.links.new(rl.outputs["Freestyle"], sa.inputs[0])
fo_main = writer("passes", [("beauty", rl.outputs["Image"]), ("ao", rl.outputs["AO"]), ("idx", div.outputs[0]), ("tool", rl.outputs["tool"]), ("line", sa.outputs["Alpha"]), ("alpha", rl.outputs["Alpha"])])
fo_clay = writer("passes", [("shade", rl.outputs["Image"])])
scene.render.filepath = OUT + "/passes/_scratch_"
scene.render.image_settings.file_format = "PNG"


# ---------------------------------------------------------------- the move, frame by frame
def ease(t):
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)


def pose(i):
    a = ease(i / TURN); b = ease((i - TURN) / (LAST - TURN))
    root.rotation_euler = (math.radians(PITCH0 * (1 - a)), 0, math.radians(YAW0 * (1 - a)))
    hinge.rotation_euler = (0, 0, math.radians(-OPEN1 * b))
    return a, b


def quad(o, pts):
    out = []
    for p in pts:
        v = world_to_camera_view(scene, cam, o.matrix_world @ Vector(p))
        out.append([round(v.x * RW, 2), round((1 - v.y) * RH, 2)])
    return out


# ---------------------------------------------------------------- export for the page: one model, and the textures made here
def export(dest):
    """The book as the page draws it live (assets/js/book3d.js): a .glb whose parts are joined by material under two nodes,
    "book" and "hinge" (the front board swings on it), and the surfaces developed above baked to pictures."""
    os.makedirs(dest, exist_ok=True)
    pose(0); root.rotation_euler = (0, 0, 0); hinge.rotation_euler = (0, 0, 0)
    bpy.context.view_layer.update()
    scene.render.use_freestyle = False; scene.cycles.samples = 24; scene.render.bake.margin = 8

    def bake(o, kind, name, size):
        im = bpy.data.images.new(name, size[0], size[1]); nt_ = o.data.materials[0].node_tree
        node = nt_.nodes.new("ShaderNodeTexImage"); node.image = im; nt_.nodes.active = node
        out = next(n_ for n_ in nt_.nodes if n_.type == "OUTPUT_MATERIAL"); bsdf = out.inputs[0].links[0].from_node
        restore = None
        if kind == "EMIT":       # the surface's own colour, whatever it is made of: route it through an emitter for the bake
            em = nt_.nodes.new("ShaderNodeEmission"); nt_.links.new(bsdf.inputs["Base Color"].links[0].from_socket, em.inputs[0])
            nt_.links.new(em.outputs[0], out.inputs[0]); restore = bsdf
        for x in bpy.context.view_layer.objects:
            x.select_set(False)
        o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type=kind)
        im.filepath_raw = OUT + "/bake_" + name + ".png"; im.file_format = "PNG"; im.save()
        if restore:
            nt_.links.new(restore.outputs[0], out.inputs[0])
        nt_.nodes.remove(node)
        print("baked", name)

    pastedown = next(o for o in front if o.name == "pastedown")
    bake(face, "NORMAL", "cover_normal", (1024, 1536)); bake(face, "EMIT", "cover", (1600, 2400))
    bake(pastedown, "EMIT", "pastedown", (800, 1200)); bake(leaf, "EMIT", "leaf", (800, 1200))

    # join the parts by material under each node
    dg = bpy.context.evaluated_depsgraph_get()
    for group, tag, parent_, loc in ((static, "S", root, -C), (front, "F", hinge, -HP)):
        by = {}
        for o in group:
            by.setdefault(o.data.materials[0].name, []).append(o)
        for mname, objs in by.items():
            for o in objs:                                   # make the bevels real
                me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
            for x in bpy.context.view_layer.objects:
                x.select_set(False)
            for o in objs:
                o.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
            if len(objs) > 1:
                bpy.ops.object.join()
            objs[0].name = tag + "_" + mname; objs[0].data.name = objs[0].name
    for x in bpy.context.view_layer.objects:
        x.select_set(x.type in ("MESH", "EMPTY"))
    bpy.ops.export_scene.gltf(filepath=dest + "/harley-book.glb", export_format="GLB", use_selection=True, export_materials="PLACEHOLDER",
                              export_cameras=False, export_lights=False, export_yup=True, export_apply=False)
    meta = dict(W=W, H=H, D=D, hinge=[HP.x - C.x, HP.z - C.z, -(HP.y - C.y)], yaw=YAW0, pitch=PITCH0, open=OPEN1,
                # the layout rectangle (400 x 600) on the cover, and the first leaf, in the hinge's and the book's own axes (y up, z toward the reader)
                face=[[x_ - HP.x, z_ - HP.z, -(-D / 2 - 0.0006 - HP.y)] for x_, z_ in ((0, H), (W, H), (W, 0), (0, 0))],
                leaf=[[x_ - C.x, z_ - C.z, -(y_in0 - 0.02 - C.y)] for x_, z_ in ((LX0, LZ1), (LX1, LZ1), (LX1, LZ0), (LX0, LZ0))])
    json.dump(meta, open(OUT + "/model.json", "w"))
    print("exported", dest)


if OPT.get("export"):
    export(os.path.abspath(OPT["export"])); sys.exit(0)

frames = [int(x) for x in OPT["frames"].split(",")] if "frames" in OPT else list(range(LAST + 1))
info = {}
for i in frames:
    a, b = pose(i); scene.frame_set(i); bpy.context.view_layer.update()
    y = -D / 2 - 0.0006; yl = y_in0 - 0.016
    info[i] = dict(
        open=round(OPEN1 * b, 2), turn=round(a, 3),
        # the layout rectangle (0..400, 0..600) on the cover, as top-left, top-right, bottom-right, bottom-left
        face=quad(face, [(0, y, H), (W, y, H), (W, y, 0), (0, y, 0)]),
        leaf=quad(leaf, [(LX0, yl, LZ1), (LX1, yl, LZ1), (LX1, yl, LZ0), (LX0, yl, LZ0)]))
    # the render itself, with every pass
    scene.view_settings.view_transform = "AgX"; scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = float(OPT.get("ev", 0.0))
    vl.material_override = None; scene.cycles.samples = SAMPLES; scene.render.use_freestyle = True
    fo_main.mute, fo_clay.mute = False, True
    bpy.ops.render.render(write_still=False)
    # the same frame in clay: only for where the light and the shadows fall
    scene.view_settings.view_transform = "Standard"; scene.view_settings.look = "None"; scene.view_settings.exposure = 0.0
    vl.material_override = clay; scene.cycles.samples = 48; scene.render.use_freestyle = False
    fo_main.mute, fo_clay.mute = True, False
    bpy.ops.render.render(write_still=False)
    print("frame", i, info[i]["open"])

mf = OUT + "/frames.json"
old = json.load(open(mf)) if os.path.exists(mf) else {}
old.update({str(k): v for k, v in info.items()})
json.dump(dict(sorted(old.items(), key=lambda kv: int(kv[0]))), open(mf, "w"))
json.dump(dict(w=RW, h=RH, turn=TURN, last=LAST), open(OUT + "/meta.json", "w"))
