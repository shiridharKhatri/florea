"""Studio, colour and materials. The petal model mirrors src/three/materials.js."""

import bpy, json, os, time
import numpy as np
from math import pi
from pathlib import Path
from mathutils import Vector as V

root = Path(__file__).resolve().parents[2]
FIXED = {
    "Stem": ("6f8a4c", 0.62), "Style": ("aebf67", 0.55), "Pollen": ("eaa31c", 0.85), "Ink": ("1f1722", 0.7), "Anther": ("83360f", 0.9),
    "Disc": ("3f2412", 0.9), "Lip": ("b0215a", 0.5), "Pale": ("f4efd9", 0.5), "Fruit": ("3e3a3f", 0.32), "Seed": ("cdb68a", 0.85),
    "Card": ("fbf1dd", 0.75), "Gold": ("c7a15f", 0.35),
}
LEAF = "4a6a34"
PLAIN = {"throat": "", "reach": 0.0, "edge": 0.2, "core": 0.2, "vein": 0.25, "mark": "#1d1216", "heart": "", "glow": 0.3}


def linear(code):
    code = code.strip("#")
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(int(code[i : i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)


class Graph:
    def __init__(self, mat):
        mat.use_nodes = True
        self.t = mat.node_tree
        self.t.nodes.clear()

    def node(self, kind, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        return n

    def put(self, socket, value):
        if isinstance(value, bpy.types.NodeSocket):
            self.t.links.new(value, socket)
        else:
            socket.default_value = value

    def math(self, op, a, b=0.0, c=None):
        n = self.node("ShaderNodeMath", operation=op)
        self.put(n.inputs[0], a)
        self.put(n.inputs[1], b)
        if c is not None:
            self.put(n.inputs[2], c)
        return n.outputs[0]

    def smooth(self, a, b, x):
        n = self.node("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
        for k, v in zip(("Value", "From Min", "From Max"), (x, a, b)):
            self.put(n.inputs[k], v)
        return n.outputs[0]

    def mix(self, f, a, b, mode="MIX"):
        n = self.node("ShaderNodeMix", data_type="RGBA", blend_type=mode)
        self.put(n.inputs[0], f)
        self.put(n.inputs[6], a)
        self.put(n.inputs[7], b)
        return n.outputs[2]

    def gain(self, colour, k):
        n = self.node("ShaderNodeVectorMath", operation="SCALE")
        self.put(n.inputs[0], colour[:3] if isinstance(colour, tuple) else colour)
        self.put(n.inputs["Scale"], k)
        return n.outputs[0]

    def image(self, name, colour=False):
        n = self.node("ShaderNodeTexImage", interpolation="Cubic")
        n.image = bpy.data.images.load(str(root / f"public/textures/{name}.webp"), check_existing=True)
        n.image.colorspace_settings.name = "sRGB" if colour else "Non-Color"
        return n

    def split(self, colour):
        n = self.node("ShaderNodeSeparateColor")
        self.put(n.inputs[0], colour)
        return n.outputs

    def uv(self, name):
        n = self.node("ShaderNodeUVMap", uv_map=name)
        s = self.node("ShaderNodeSeparateXYZ")
        self.put(s.inputs[0], n.outputs[0])
        return n.outputs[0], s.outputs[0], s.outputs[1]


def material(role, tint=None, look=None, foliage=False):
    look = {**PLAIN, **(look or {})}
    m = bpy.data.materials.new(role)
    g = Graph(m)
    out = g.node("ShaderNodeOutputMaterial")
    bs = g.node("ShaderNodeBsdfPrincipled")
    _, rnd, layer = g.uv("Data")
    if role == "Petal":
        C = linear(tint)
        power = lambda e, k=1.0: tuple(k * c**e for c in C[:3]) + (1,)
        deep, pale = power(1.5, 0.93), tuple(c + (1 - c) * 0.34 for c in C[:3]) + (1,)
        # White petals scatter so much light that they mottle less and their folds turn to warm cream.
        fair = min(1, max(0, (0.3 * C[0] + 0.6 * C[1] + 0.1 * C[2] - 0.55) / 0.35))
        fair = fair * fair * (3 - 2 * fair)
        deep = tuple(c * (1 + (k - 1) * fair) for c, k in zip(deep, (1.03, 1.0, 0.84, 1)))
        uv, u, v = g.uv("UVMap")
        tex = g.image("petal")
        g.put(tex.inputs[0], uv)
        vein, mott, _ = list(g.split(tex.outputs[0]))[:3]
        col = g.mix(g.smooth(0.05, 0.75, v), deep, C)
        rim = g.math("MAXIMUM", v, g.math("POWER", g.math("ABSOLUTE", g.math("SUBTRACT", g.math("MULTIPLY", u, 2.0), 1.0)), 1.6))
        col = g.mix(g.math("MULTIPLY", g.smooth(0.5, 1.0, rim), abs(look["edge"])), col, pale if look["edge"] > 0 else deep)
        col = g.mix(g.math("MULTIPLY", g.math("SUBTRACT", 1.0, g.smooth(0.0, 0.7, layer)), look["core"]), col, deep)
        if look["heart"]:
            col = g.mix(g.math("MULTIPLY", g.math("SUBTRACT", 1.0, g.smooth(0.0, 0.34, layer)), 0.8), col, linear(look["heart"]))
        if look["throat"]:
            r = look["reach"]
            col = g.mix(g.smooth(r * 0.25, r, g.math("ADD", v, g.math("MULTIPLY", g.math("SUBTRACT", mott, 0.5), 0.16))), linear(look["throat"]), col)
        tone = g.math("SUBTRACT", 1.0, g.math("MULTIPLY", vein, look["vein"] * 0.5))
        tone = g.math("MULTIPLY", tone, g.math("ADD", 0.80 + 0.11 * fair, g.math("MULTIPLY", mott, 0.40 - 0.22 * fair)))
        tone = g.math("MULTIPLY", tone, g.math("ADD", 0.87 + 0.06 * fair, g.math("MULTIPLY", rnd, 0.24 - 0.11 * fair)))
        col = g.gain(col, tone)
        col = g.mix(g.math("MULTIPLY", g.smooth(0.45, 1.0, rnd), 0.34), col, pale)
        att = g.node("ShaderNodeVertexColor", layer_name="Color")
        mark = list(g.split(att.outputs[0]))[2]
        col = g.mix(g.math("MULTIPLY", mark, 0.94), col, linear(look["mark"]))
        geo = g.node("ShaderNodeNewGeometry")
        col = g.mix(g.math("MULTIPLY", geo.outputs["Backfacing"], 0.22), col, pale)
        rough, glow, bump = 0.56, look["glow"] + 0.08 * fair, 0.35 - 0.12 * fair
        bs.inputs["Sheen Weight"].default_value = 0.22
        bs.inputs["Sheen Roughness"].default_value = 0.45
        bs.inputs["Specular IOR Level"].default_value = 0.28
        nm = g.image("petal-normal")
    elif role == "Leaf":
        C = linear(tint or LEAF)
        uv, u, v = g.uv("UVMap")
        tex = g.image("leaf")
        g.put(tex.inputs[0], uv)
        vein, mott, _ = list(g.split(tex.outputs[0]))[:3]
        deep = tuple(0.92 * c**1.42 for c in C[:3]) + (1,)
        light = (C[0] * 1.25 + 0.05, C[1] * 1.2 + 0.06, C[2] * 1.02 + 0.01, 1)
        col = g.mix(g.math("ADD", 0.12, g.math("MULTIPLY", mott, 0.85)), deep, C)
        col = g.mix(g.math("MULTIPLY", vein, 0.42), col, light)
        col = g.gain(col, g.math("ADD", 0.84, g.math("MULTIPLY", rnd, 0.3)))
        geo = g.node("ShaderNodeNewGeometry")
        col = g.mix(g.math("MULTIPLY", geo.outputs["Backfacing"], 0.4), col, (C[0] * 1.1 + 0.06, C[1] + 0.07, C[2] * 1.1 + 0.05, 1))
        rough, glow, bump = 0.5 if not foliage else 0.56, 0.22, 0.6
        bs.inputs["Specular IOR Level"].default_value = 0.4
        nm = g.image("leaf-normal")
    else:
        code, rough = FIXED[role]
        uv = None
        glow = 0.12 if role in ("Style", "Stem", "Lip", "Pale") else 0
        col = g.gain(linear(code), g.math("ADD", 0.72, g.math("MULTIPLY", rnd, 0.56)))
        nm = None
    g.put(bs.inputs["Base Color"], col)
    bs.inputs["Roughness"].default_value = rough
    if nm:
        g.put(nm.inputs[0], uv)
        b = g.node("ShaderNodeNormalMap", uv_map="UVMap")
        b.inputs["Strength"].default_value = bump
        g.put(b.inputs["Color"], nm.outputs[0])
        g.put(bs.inputs["Normal"], b.outputs[0])
    if glow:
        tr = g.node("ShaderNodeBsdfTranslucent")
        g.put(tr.inputs[0], g.gain(col, 1.12))
        mx = g.node("ShaderNodeMixShader")
        mx.inputs[0].default_value = glow
        g.put(mx.inputs[1], bs.outputs[0])
        g.put(mx.inputs[2], tr.outputs[0])
        g.put(out.inputs[0], mx.outputs[0])
    else:
        g.put(out.inputs[0], bs.outputs[0])
    return m


def lerp(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def clear(m, rough, veil, tint=(1, 1, 1, 1), edge=0.62, curve=1):
    """Glass and cellophane as a reflective skin, so stems stay readable behind them."""
    g = Graph(m)
    out, mx = g.node("ShaderNodeOutputMaterial"), g.node("ShaderNodeMixShader")
    tr, gl, lw = g.node("ShaderNodeBsdfTransparent"), g.node("ShaderNodeBsdfGlossy"), g.node("ShaderNodeLayerWeight")
    tr.inputs[0].default_value = tint
    gl.inputs["Roughness"].default_value = rough
    lw.inputs[0].default_value = 0.32
    g.put(mx.inputs[0], g.math("ADD", veil, g.math("MULTIPLY", g.math("POWER", lw.outputs[1 if curve > 1 else 0], curve), edge)))
    g.put(mx.inputs[1], tr.outputs[0])
    g.put(mx.inputs[2], gl.outputs[0])
    g.put(out.inputs[0], mx.outputs[0])
    return g, gl


def paper(kind, tint, tone):
    """Tone 0 is a lighter tissue of the same colour, 2 a cream lining, 1 the sheet itself."""
    m = bpy.data.materials.new("Paper")
    cloth = "linen" if kind == 5 else "paper"
    if kind == 3:
        g, gl = clear(m, 0.09, 0.05)
        nm, b = g.image("paper-normal"), g.node("ShaderNodeNormalMap", uv_map="UVMap")
        b.inputs["Strength"].default_value = 1.4
        g.put(b.inputs["Color"], nm.outputs[0])
        g.put(gl.inputs["Normal"], b.outputs[0])
        return m
    g = Graph(m)
    out, bs = g.node("ShaderNodeOutputMaterial"), g.node("ShaderNodeBsdfPrincipled")
    tr, mx = g.node("ShaderNodeBsdfTranslucent"), g.node("ShaderNodeMixShader")
    C = linear(tint)
    if tone == 0:
        C = lerp(C, linear("fffaf2"), 0.45)
    if tone == 2:
        C = linear("f7efe1")
    if kind == 6 and tone == 1:
        col = g.mix(1.0, C, g.image("newsprint", True).outputs[0], "MULTIPLY")
    else:
        grain = list(g.split(g.image(cloth).outputs[0]))[1]
        col = g.gain(C, g.math("ADD", 0.93, g.math("MULTIPLY", grain, 0.11)))
    nm, b = g.image(cloth + "-normal"), g.node("ShaderNodeNormalMap", uv_map="UVMap")
    b.inputs["Strength"].default_value = 0.35 if tone == 2 else 0.7 if kind == 5 else 0.5
    g.put(b.inputs["Color"], nm.outputs[0])
    g.put(bs.inputs["Normal"], b.outputs[0])
    g.put(bs.inputs["Base Color"], col)
    bs.inputs["Roughness"].default_value = 0.95 if kind == 5 else 0.7 if kind == 4 else 0.82
    bs.inputs["Specular IOR Level"].default_value = 0.25
    g.put(tr.inputs[0], col)
    mx.inputs[0].default_value = 0.16 if tone == 1 else 0.3
    g.put(mx.inputs[1], bs.outputs[0])
    g.put(mx.inputs[2], tr.outputs[0])
    g.put(out.inputs[0], mx.outputs[0])
    return m


SATIN = [0, 0.34, 0.4, 0.95, 0.95, 0.5, 0.42, 0.36, 0.5]


def goods(role, tint, variant):
    """Ribbons and vessels."""
    m = bpy.data.materials.new(role)
    if role in ("Glass", "Water"):
        clear(m, 0.02, 0.012, (0.985, 1, 0.992, 1) if role == "Glass" else (0.95, 0.985, 0.97, 1), 0.5 if role == "Glass" else 0.2, 3)
        return m
    if role in FIXED:
        return material(role)
    g = Graph(m)
    out, bs = g.node("ShaderNodeOutputMaterial"), g.node("ShaderNodeBsdfPrincipled")
    C = linear(tint)
    if role == "Ribbon":
        velvet = variant == 3
        if variant == 4:
            C = lerp(C, linear("b08a5a"), 0.45)
        bs.inputs["Roughness"].default_value = SATIN[variant]
        bs.inputs["Sheen Weight"].default_value = 0.8 if velvet else 0.35
        bs.inputs["Sheen Roughness"].default_value = 0.35 if velvet else 0.25
        bs.inputs["Sheen Tint"].default_value = lerp(C, (1, 1, 1, 1), 0.25 if velvet else 0.55)
        bs.inputs["Alpha"].default_value = 0.62 if variant == 5 else 1
        g.put(bs.inputs["Base Color"], C)
    elif role == "Ceramic":
        bs.inputs["Roughness"].default_value = 0.42
        bs.inputs["Coat Weight"].default_value = 0.35
        bs.inputs["Coat Roughness"].default_value = 0.3
        g.put(bs.inputs["Base Color"], C)
    else:
        bs.inputs["Roughness"].default_value = 0.86
        att = g.node("ShaderNodeVertexColor", layer_name="Color")
        g.put(bs.inputs["Base Color"], g.mix(0.6, C, g.mix(1.0, C, att.outputs[0], "MULTIPLY")))
    g.put(out.inputs[0], bs.outputs[0])
    return m


def dress(ob, tint=None, look=None, foliage=False):
    """Give an object its own finished materials from the plain exported slots."""
    for i, slot in enumerate(ob.material_slots):
        role = slot.material.name.split(".")[0]
        ob.data.materials[i] = material(role, tint if role == ("Leaf" if foliage else "Petal") else None, look, foliage)


def gpu():
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    p = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("METAL", "OPTIX", "CUDA", "HIP"):
        try:
            p.compute_device_type = kind
        except TypeError:
            continue
        p.get_devices()
        found = [d for d in p.devices if d.type == kind]
        if found:
            for d in p.devices:
                d.use = d.type == kind
            s.cycles.device = "GPU"
            break


def studio(samples=64):
    gpu()
    s = bpy.context.scene
    s.cycles.samples = int(os.environ.get("SAMPLES", samples))
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.02
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    s.cycles.diffuse_bounces = 5
    s.cycles.transmission_bounces = 6
    s.cycles.transparent_max_bounces = 12
    s.cycles.filter_width = 1.35
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Khronos PBR Neutral"
    s.view_settings.exposure = float(os.environ.get("EXPOSURE", "0"))
    s.world = bpy.data.worlds.new("Daylight")
    g = Graph(s.world)
    out, bg = g.node("ShaderNodeOutputWorld"), g.node("ShaderNodeBackground")
    grad, co = g.node("ShaderNodeTexGradient"), g.node("ShaderNodeTexCoord")
    sep = g.node("ShaderNodeSeparateXYZ")
    g.put(sep.inputs[0], co.outputs["Generated"])
    g.put(bg.inputs[0], g.mix(g.smooth(-0.5, 0.9, sep.outputs[2]), (0.40, 0.34, 0.30, 1), (0.86, 0.90, 1.0, 1)))
    bg.inputs[1].default_value = 0.62
    g.put(out.inputs[0], bg.outputs[0])
    s.world.node_tree.nodes.remove(grad)


def lights(scale=1.0, at=(0, 0, 0)):
    """Window light from upper left, warm bounce on the right, a cool rim behind."""
    for pos, power, size, tint in [
        ((-0.62, -0.55, 0.85), 15, 0.75, (1.0, 0.965, 0.92)),
        ((0.75, -0.55, 0.25), 3.6, 0.8, (1.0, 0.93, 0.87)),
        ((0.35, 0.80, 0.70), 9, 0.5, (0.95, 0.97, 1.0)),
    ]:
        d = bpy.data.lights.new("Soft", "AREA")
        d.energy = power * scale * scale
        d.shape = "DISK"
        d.size = size * scale
        d.color = tint
        ob = bpy.data.objects.new("Soft", d)
        ob.location = V(pos) * scale + V(at)
        ob.rotation_euler = (V(at) - ob.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(ob)


def camera(p, look, size=None, lens=85):
    s = bpy.context.scene
    if not s.camera:
        s.camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
        s.collection.objects.link(s.camera)
    c = s.camera
    c.data.clip_start = 0.01
    if size:
        c.data.type = "ORTHO"
        c.data.ortho_scale = size
    else:
        c.data.type = "PERSP"
        c.data.lens = lens
    c.location = p
    c.rotation_euler = (V(look) - V(p)).to_track_quat("-Z", "Y").to_euler()


def frame(points, towards, lens=85, margin=0.05):
    """Place the camera along a direction so that every point fits with an even margin."""
    P = np.asarray(points, float)
    d = V(towards).normalized()
    turn = d.to_track_quat("Z", "Y")
    R = np.array(turn.to_matrix())
    q = P @ R
    half = 18 / lens * (1 - margin * 2)
    x, y, z = [(q[:, k].min() + q[:, k].max()) / 2 for k in range(3)]
    dist = 1.0
    for _ in range(24):
        depth = z + dist - q[:, 2]
        a, b = (q[:, 0] - x) / depth, (q[:, 1] - y) / depth
        x += (a.max() + a.min()) / 2 * dist
        y += (b.max() + b.min()) / 2 * dist
        dist *= max(a.max() - a.min(), b.max() - b.min()) / 2 / half
        dist = max(dist, q[:, 2].max() - z + 0.05)
    eye = V(R @ np.array([x, y, z + dist]))
    camera(eye, eye - d, lens=lens)
    bpy.context.scene.camera.rotation_euler = turn.to_euler()


def smooth(ob, level=1, limit=26000):
    """Bake the bloom stage and one subdivision into a plain mesh that many objects can share."""
    mod = None
    if len(ob.data.vertices) < limit:
        mod = ob.modifiers.new("Smooth", "SUBSURF")
        mod.levels = mod.render_levels = level
    hidden = ob.hide_viewport
    ob.hide_viewport = False
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    m = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    if mod:
        ob.modifiers.remove(mod)
    ob.hide_viewport = hidden
    return m


def corners(ob):
    """World positions of a mesh object's vertices."""
    v = np.empty(len(ob.data.vertices) * 3)
    ob.data.vertices.foreach_get("co", v)
    M = np.array(ob.matrix_world)
    return v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]


def render(path, size):
    s = bpy.context.scene
    s.render.resolution_x = s.render.resolution_y = size
    s.render.resolution_percentage = 100
    s.render.filepath = str(path)
    for attempt in range(3):
        bpy.ops.render.render(write_still=True)
        if exposed(path):
            return
        # A starved GPU returns black frames without raising an error.
        print("BLANK", path, attempt, flush=True)
        time.sleep(3)
    raise RuntimeError(f"{path} rendered blank three times")


def exposed(path):
    """True when the picture has a lit subject on a clear background."""
    im = bpy.data.images.load(str(path))
    px = np.empty(len(im.pixels), np.float32)
    im.pixels.foreach_get(px)
    bpy.data.images.remove(im)
    px = px.reshape(-1, 4)
    solid = px[:, 3] > 0.9
    return 0.004 < solid.mean() < 0.95 and px[solid, :3].max(axis=1).mean() > 0.06
