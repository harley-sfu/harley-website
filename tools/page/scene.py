"""The things laid on the leaves of the book: modelled, given their materials and lit here; paint.py inks the render.

    blender -b -P tools/page/scene.py -- tools/page/out part=leaf   [px=438 lw=3 lh=2.0959 margin=0.08676] [samples=96]
    blender -b -P tools/page/scene.py -- tools/page/out part=boss   [px=900] [samples=96]
    blender -b -P tools/page/scene.py -- tools/page/out part=ribbon [px=420] [samples=96]

The way of working is that of tools/shelf/scene.py and tools/book/scene.py: the surfaces are developed in Blender under one
lamp from the upper left, the camera looks straight down on the page, Freestyle draws a pen line as its own pass, and
paint.py turns the passes into drawn sprites.

part=leaf    a second sheet of vellum tipped onto the page, the plate every figure is drawn on: pasted down along its head, the
             rest lying loose with the cockle of nine centuries, the foot-right corner lifted a little, throwing a shadow on
             the page beneath. paint.py cuts it into a nine-slice frame for CSS border-image.
part=boss    one boss, as the marks of the figures are drawn: a low dome on a narrow rim, seen from above. paint.py keeps only
             its pen and its shadow, so the page can lay it over a disc of any colour.
part=ribbon  a silk ribbon marker, laid down the gutter from the head of the spread and over the page, ending in a cut fork.

Written (PNG, in <out>/<part>/): beauty, shade (the same scene in clay), idx (which material), line (Freestyle), alpha.
Plus <part>.json: where things are in the frame.
"""
import bpy, bmesh, json, math, os, sys, random
from mathutils import Vector, noise as mnoise

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else "tools/page/out")
OPT = dict(a.split("=", 1) for a in argv[1:] if "=" in a)
PART = OPT.get("part", "leaf")
SAMPLES = int(OPT.get("samples", 96))
MAT = dict(leaf=1, boss=2, rim=3, ribbon=4, ground=10)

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


CREAM, TAN, STAIN = srgb(244, 236, 217), srgb(228, 214, 186), srgb(196, 172, 132)


def vellum(name, index):
    """The leaf: cream going to tan, the follicles of the hair side, a soft cockle in the normal."""
    N = Nodes(name, index)
    big = N.noise(1.2, 4, 0.55); fine = N.noise(40, 4, 0.6)
    base = N.ramp(big.outputs["Fac"], [(0.3, TAN), (0.7, CREAM)]).outputs[0]
    return N.finish(base, 0.7, N.bump(fine.outputs["Fac"], 0.08, 0.01))


def plain(name, index, colour, rough=0.8):
    N = Nodes(name, index)
    return N.finish(colour, rough)


def silk(name, index):
    """Silk ribbon, faded madder: a sheen across the weave and the warp threads drawn in the normal."""
    N = Nodes(name, index)
    warp = N.n("ShaderNodeTexWave", wave_type="BANDS", bands_direction="X"); N.set(warp, Scale=180.0, Distortion=0.6, Detail=1.0)
    N.link(N.co.outputs["UV"], warp.inputs["Vector"])
    patch = N.noise(3.0, 3, 0.5)
    base = N.ramp(patch.outputs["Fac"], [(0.3, srgb(104, 44, 30)), (0.7, srgb(136, 62, 42))]).outputs[0]
    p = N.n("ShaderNodeBsdfPrincipled")
    N.link(base, p.inputs["Base Color"]); p.inputs["Roughness"].default_value = 0.42
    try:
        p.inputs["Anisotropic"].default_value = 0.6
    except Exception:
        pass
    N.link(N.bump(warp.outputs["Fac"], 0.12, 0.002), p.inputs["Normal"])
    N.link(p.outputs[0], N.out.inputs[0])
    return N.m


clay = bpy.data.materials.new("clay"); clay.use_nodes = True
clay.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.8, .8, .8, 1)
clay.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1.0


def grid_obj(name, nx, ny, fn, mat, uv=False):
    """A sheet from a grid: fn(u, v) -> (x, y, z) with u, v in 0..1."""
    bm = bmesh.new()
    vs = [[bm.verts.new(fn(i / nx, j / ny)) for i in range(nx + 1)] for j in range(ny + 1)]
    faces = []
    for j in range(ny):
        for i in range(nx):
            faces.append(bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i])))
    if uv:
        lay = bm.loops.layers.uv.new()
        for f in bm.faces:
            for lp in f.loops:
                v = lp.vert; j, i = divmod(v.index, nx + 1)
                lp[lay].uv = (i / nx, j / ny)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); col.objects.link(o); me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    return o


def ground(w, h, mat):
    return grid_obj("ground", 1, 1, lambda u, v: ((u - 0.5) * w, (v - 0.5) * h, 0.0), mat)


def light(name, kind, energy, at, size=0.0, aim=(0, 0, 0)):
    d = bpy.data.lights.new(name, kind); d.energy = energy
    if kind == "SUN":
        d.angle = size
    o = bpy.data.objects.new(name, d); col.objects.link(o); o.location = at
    o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    return o


def sstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)


# camera: straight down on the page, x to the right and y up the screen
cam_d = bpy.data.cameras.new("cam"); cam_d.type = "ORTHO"; cam_d.sensor_fit = "HORIZONTAL"
cam = bpy.data.objects.new("cam", cam_d); col.objects.link(cam); scene.camera = cam
cam.rotation_euler = (0, 0, 0)
GROUND = plain("ground", MAT["ground"], srgb(236, 226, 204), 1.0)
layout = {}

if PART == "leaf":
    # the leaf is LW x LH units; the frame shows a margin M round it for the shadow
    LW, LH, M = float(OPT.get("lw", 3.0)), float(OPT.get("lh", 2.0)), float(OPT.get("margin", 0.08))
    seed = Vector((3.1, 7.7, 0.4))

    def leaf_at(u, v):
        x, y = (u - 0.5) * LW, (v - 0.5) * LH
        # pasted down along the head; below it the leaf floats a hair above the page and cockles
        loose = sstep(0.9, 0.55, v)
        z = 0.004 + loose * (0.014 + 0.010 * mnoise.noise(seed + Vector((x * 0.9, y * 1.3, 0))) + 0.004 * mnoise.noise(seed + Vector((x * 3.5, y * 3.1, 5))))
        # the foot-right corner has lifted
        d = math.hypot(x - LW / 2, y + LH / 2)
        z += 0.07 * max(0.0, 1 - d / 0.34) ** 2.2
        # a softer lift at the foot-left corner, and along the fore-edge
        d2 = math.hypot(x + LW / 2, y + LH / 2)
        z += 0.02 * max(0.0, 1 - d2 / 0.25) ** 2
        z += 0.006 * sstep(LW / 2 - 0.2, LW / 2, x) * loose
        return (x, y, max(0.0015, z))

    grid_obj("leaf", 300, 200, leaf_at, vellum("vellum", MAT["leaf"]))
    ground(LW + 2, LH + 2, GROUND)
    PX = int(OPT.get("px", 480))
    vw, vh = LW + 2 * M, LH + 2 * M
    RW, RH = int(round(vw * PX)), int(round(vh * PX))
    cam_d.ortho_scale = vw; cam.location = (0, 0, 5)
    layout = dict(px=PX, lw=LW, lh=LH, margin=M)
    # one lamp, low from the upper left, so the loose leaf throws a narrow shadow to the right and below
    light("lamp", "SUN", float(OPT.get("lamp", 3.6)), (-4, 4, 3.2), size=math.radians(5))
    world_strength = 0.35

elif PART == "boss":
    # a dome of radius 1 on a narrow rim, on the page
    R = 1.0

    def dome(u, v):
        a, r = u * 2 * math.pi, v
        rr = r * (R + 0.08)
        if r <= R / (R + 0.08):
            h = 0.5 * (1 - (rr / R) ** 2) ** 0.8 + 0.06
        else:
            h = 0.06 * (1 - (rr - R) / 0.08)
        return (rr * math.cos(a), rr * math.sin(a), h)

    grid_obj("boss", 128, 64, dome, plain("boss", MAT["boss"], srgb(200, 200, 200), 0.45))
    ground(6, 6, GROUND)
    PX = int(OPT.get("px", 900)); vw = 2.6
    RW = RH = int(round(vw * PX / 2.6 * 1.0))
    cam_d.ortho_scale = vw; cam.location = (0, 0, 5)
    layout = dict(px=RW, span=vw, r=R)
    light("lamp", "SUN", float(OPT.get("lamp", 3.6)), (-4, 4, 4.5), size=math.radians(5))
    world_strength = 0.4

else:   # ribbon
    RWID, RLEN = 0.22, 4.0
    seed = Vector((1.3, 4.2, 2.2))

    def ribbon_at(u, v):
        # v runs from the head (v=0, top of the frame) to the cut end; the ribbon drifts and twists a little as it lies
        y = RLEN / 2 - v * RLEN
        cx = 0.05 * math.sin(v * 2.1 + 0.4) + 0.03 * mnoise.noise(seed + Vector((0, v * 2.5, 0)))
        tw = 0.35 * math.sin(v * 3.4 + 1.0) * sstep(0.1, 0.4, v)          # how far the ribbon turns about its length
        s = (u - 0.5) * RWID
        x = cx + s * math.cos(tw)
        z = 0.01 + 0.02 * sstep(0.0, 0.08, 1 - v) + s * math.sin(tw) * 0.6 + 0.012 * abs(math.sin(v * 9))
        z += 0.008 * mnoise.noise(seed + Vector((u * 3, v * 9, 1)))
        # the cut fork at the end: the middle of the end is cut back in a V
        return (x, y, max(0.002, z))

    o = grid_obj("ribbon", 12, 400, ribbon_at, silk("silk", MAT["ribbon"]), uv=True)
    ground(3, RLEN + 1, GROUND)
    PX = int(OPT.get("px", 420)); vw, vh = 0.6, RLEN + 0.1
    RW, RH = int(round(vw * PX)), int(round(vh * PX))
    cam_d.ortho_scale = max(vw, vh); cam_d.sensor_fit = "VERTICAL"; cam_d.ortho_scale = vh; cam.location = (0, 0, 5)
    layout = dict(px=PX, wid=RWID, len=RLEN, vw=vw, vh=vh)
    light("lamp", "SUN", float(OPT.get("lamp", 3.6)), (-4, 4, 3.6), size=math.radians(5))
    world_strength = 0.4

world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (1.0, 0.92, 0.8, 1); world.node_tree.nodes["Background"].inputs[1].default_value = world_strength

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
vl.use_pass_material_index = True
scene.render.use_freestyle = True; vl.use_freestyle = True
fs = vl.freestyle_settings; fs.as_render_pass = True; fs.crease_angle = math.radians(140)
ls = fs.linesets[0] if fs.linesets else fs.linesets.new("pen")
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new("pen")
ls.select_silhouette = ls.select_border = ls.select_crease = True
ls.select_external_contour = True; ls.select_material_boundary = True
ls.linestyle.thickness = float(OPT.get("pen", 2.0)); ls.linestyle.color = (0, 0, 0)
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
fo_main = writer([("beauty", rl.outputs["Image"]), ("idx", div.outputs[0]), ("line", sa.outputs["Alpha"]), ("alpha", rl.outputs["Alpha"])])
fo_clay = writer([("shade", rl.outputs["Image"])])
scene.render.filepath = DEST + "/_scratch_"
os.makedirs(DEST, exist_ok=True)
scene.frame_set(0)
scene.view_settings.view_transform = "Standard"; scene.view_settings.look = "None"
vl.material_override = None; fo_main.mute, fo_clay.mute = False, True
bpy.ops.render.render(write_still=False)
vl.material_override = clay; scene.cycles.samples = 48; scene.render.use_freestyle = False
fo_main.mute, fo_clay.mute = True, False
bpy.ops.render.render(write_still=False)
json.dump(dict(w=RW, h=RH, **layout), open(f"{OUT}/{PART}.json", "w"), indent=1)
print("rendered", PART, RW, RH)
