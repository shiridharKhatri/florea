"""Ribbons, vessels and the card. Paper wraps are cut at runtime by src/engine/wrapping.js."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import bpy
import numpy as np
from math import pi, sin, cos
import petals
from petals import Build, tube, lathe, bend, bead, rand
import look

root = look.root


def strip(B, path, across, width, n=60, m=10, gather=0.0, notch=0.0, shade=None):
    """Ribbon swept along path(t). across(t) points over its width, gather pinches folds at the knot."""
    t = np.linspace(0, 1, n + 1)
    c = np.array([path(k) for k in t])
    tan = np.gradient(c, axis=0)
    tan /= np.linalg.norm(tan, axis=1)[:, None]
    rows, uv, mask = [], [], []
    for i, k in enumerate(t):
        w = np.array(across(k), float)
        w -= tan[i] * (w @ tan[i])
        w /= np.linalg.norm(w)
        nrm = np.cross(tan[i], w)
        q = np.linspace(-1, 1, m + 1)
        h = width(k) / 2
        fold = gather * np.cos(q * 7.5 + 0.6) * np.exp(-(min(k, 1 - k if notch == 0 else k) / 0.13) ** 2)
        curl = 0.05 * h * q * q
        end = notch * (1 - np.abs(q)) * max(0, (k - 0.9) / 0.1)
        rows.append(c[i] + q[:, None] * h * w + (fold + curl)[:, None] * nrm - end[:, None] * tan[i])
    B.grid(np.array(rows), "Ribbon")


def band(B, k):
    """Three quarter turns of ribbon at the binding point. Radius 30 mm, scaled to the bouquet."""
    if k == 4:
        for j in range(5):
            a = np.linspace(0, 2 * pi, 65)
            tube(B, np.column_stack([np.cos(a) * 0.0300, np.sin(a) * 0.0300, (j - 2) * 0.0022 + 0.0006 * np.sin(a + j)]), 0.0012, "Ribbon", 6)
        return
    w = {1: 0.021, 2: 0.024, 3: 0.018, 5: 0.028, 6: 0.022, 7: 0.020, 8: 0.016}[k]
    for j, (z, tilt) in enumerate([(-0.003, 0.0035), (0.003, -0.003)]):
        a = np.linspace(0, 2 * pi, 97)
        q = np.linspace(-1, 1, 11)
        A, Q = np.meshgrid(a, q)
        r = 0.0300 + 0.0007 * j + 0.0007 * np.cos(Q * 6 + 1.2 * np.sin(A * 2 + j)) - 0.0010 * Q**4
        B.grid(np.stack([r * np.cos(A), r * np.sin(A), z + tilt * np.sin(A + j) + Q * w / 2], -1)[::-1], "Ribbon")


def bow(B, k):
    """Knot at the origin, front toward -Y."""
    if k == 4:
        cord(B)
        return
    W = {1: 0.027, 2: 0.031, 3: 0.023, 5: 0.038, 6: 0.032, 7: 0.026, 8: 0.018}[k]
    L = {1: 0.060, 2: 0.066, 3: 0.054, 5: 0.072, 6: 0.074, 7: 0.062, 8: 0}[k]
    drop = {1: 0.150, 2: 0.190, 3: 0.130, 5: 0.180, 6: 0.150, 7: 0.140, 8: 0.105}[k]
    pairs = [] if k == 8 else [(1.0, 0.10, 0.0)] + ([(0.80, 0.62, -0.006)] if k == 7 else [])
    for size, lift, back in pairs:
        for sg in (-1, 1):
            reach = L * size * (1 + 0.05 * sg)

            def path(t, sg=sg, reach=reach, lift=lift, back=back):
                s = sin(pi * t)
                x = reach * s**0.85
                depth = 0.017 * sin(2 * pi * t) + 0.006 * s
                sag = -0.42 * x * x / reach + lift * x
                return np.array([sg * (0.004 + x), -0.007 - depth - back, sag + 0.0035 * cos(2 * pi * t)])

            strip(
                B, path, lambda t, sg=sg: (sg * 0.24, -0.42 + 0.30 * cos(pi * t), 1), lambda t: W * (0.36 + 0.72 * sin(pi * t) ** 0.55), 64, 12, 0.0022,
            )
    for sg in (-1, 1):
        l = drop * (1.0 if sg > 0 else 0.82)
        ph = 0.6 if sg > 0 else 2.0

        def path(t, sg=sg, l=l, ph=ph):
            return np.array(
                [sg * (0.004 + 0.034 * t**0.75 + 0.010 * sin(5.0 * t + ph) * t), -0.007 - 0.030 * t**0.6 + 0.010 * sin(5.6 * t + ph) * t, -l * t - 0.002]
            )

        strip(
            B, path, lambda t, sg=sg, ph=ph: (1, 0.75 * sin(4.4 * t + ph), 0.22 * sg), lambda t: W * (0.40 + 0.56 * min(1, t / 0.24) ** 0.7), 70, 10, 0.0016, 0.012,
        )
    # Knot: a short turn of ribbon folded over the crossing.
    a = np.linspace(0, 2 * pi, 29)
    q = np.linspace(-1, 1, 11)
    A, Q = np.meshgrid(a, q)
    r = 1 - 0.10 * np.cos(Q * 7) * np.abs(np.sin(A)) - 0.22 * Q**4
    B.grid(np.stack([Q * W * 0.30, -0.0085 + 0.0072 * r * np.cos(A), 0.0112 * r * np.sin(A) * (1 + 0.1 * Q)], -1), "Ribbon")


def cord(B):
    for sg in (-1, 1):
        for size in (1.0, 0.76):
            t = np.linspace(0, 1, 40)
            x = 0.048 * size * np.sin(pi * t) ** 0.9
            tube(B, np.column_stack([sg * (0.002 + x), -0.005 - 0.005 * size - 0.004 * np.sin(2 * pi * t), 0.017 * size * np.sin(2 * pi * t) - 5.5 * x * x]), 0.0011, "Ribbon", 6)
        t = np.linspace(0, 1, 34)
        l = 0.112 if sg > 0 else 0.088
        tube(B, np.column_stack([sg * (0.002 + 0.026 * t**0.8 + 0.006 * np.sin(6 * t)), -0.006 - 0.020 * t**0.7, -l * t]), 0.0011, "Ribbon", 6)
        bead(B, (sg * (0.028 + 0.006 * sin(6)), -0.026, -l), 0.0021, 0.0026, "Ribbon", 7)
    bead(B, (0, -0.005, 0), 0.0050, 0.0042, "Ribbon", 12)


def turned(B, outer, wall, mat, sides=96):
    """Closed vessel: outer profile up, over a rounded lip, back down inside."""
    inner = [(max(0.001, r - wall), z + (wall if i == 0 else 0)) for i, (r, z) in enumerate(outer)]
    r, z = outer[-1]
    lip = [(r - wall * (0.5 - 0.5 * cos(a)), z + wall * 0.5 * sin(a)) for a in np.linspace(0, pi, 7)[1:-1]]
    lathe(B, [(0.001, outer[0][1])] + outer + lip + inner[::-1] + [(0.001, outer[0][1] + wall)], mat, sides)


def smooth(points, n=44):
    c = petals.curve([(i / (len(points) - 1), p[0]) for i, p in enumerate(points)])
    d = petals.curve([(i / (len(points) - 1), p[1]) for i, p in enumerate(points)])
    t = np.linspace(0, 1, n)
    return list(zip(c(t).tolist(), d(t).tolist()))


def vessel(B, k):
    if k == 8:
        turned(B, [(0.1155, -0.050), (0.1175, -0.0485), (0.1180, -0.046)] + [(0.1180, z) for z in np.linspace(-0.04, 0.160, 12)], 0.0028, "Paper")
        turned(B, [(0.1192, -0.052), (0.1200, -0.051)] + [(0.1200, z) for z in np.linspace(-0.05, -0.024, 4)], 0.0016, "Paper")
    if k == 9:
        def side(a):
            return 0.116 / (abs(cos(a)) ** 14 + abs(sin(a)) ** 14) ** (1 / 14)

        a = np.linspace(0, 2 * pi, 193)
        R = np.array([side(q + pi / 4 * 0) for q in a])
        prof = [(0.0, -0.050), (0.985, -0.050), (1, -0.047)] + [(1, z) for z in np.linspace(-0.04, 0.150, 10)] + [(0.99, 0.1515), (0.975, 0.150)] + [(0.975, z) for z in np.linspace(0.14, -0.045, 6)] + [(0, -0.045)]
        rows = [np.column_stack([R * s * np.cos(a), R * s * np.sin(a), np.full(len(a), z)]) for s, z in prof]
        B.grid(np.array(rows)[:, ::-1], "Paper")
    if k == 10:
        turned(B, smooth([(0.040, -0.150), (0.052, -0.145), (0.078, -0.095), (0.082, -0.030), (0.056, 0.040), (0.044, 0.078), (0.050, 0.100)]), 0.0040, "Ceramic")
    if k == 11:
        p = smooth([(0.046, -0.150), (0.056, -0.144), (0.060, -0.080), (0.056, 0.000), (0.055, 0.060), (0.064, 0.100)])
        turned(B, p, 0.0026, "Glass")
        lathe(B, [(0.001, -0.146)] + [(r - 0.0034, z) for r, z in p if -0.146 < z < 0.030] + [(0.001, 0.030)], "Water", 64)
    if k == 12:
        rows, over = 30, 34
        a = np.linspace(0, 2 * pi, over * 8 + 1)
        z = np.linspace(-0.050, 0.150, rows * 6 + 1)
        A, Z = np.meshgrid(a, z)
        row = np.floor((Z + 0.05) / 0.2 * rows - 1e-6)
        weave = np.sin(A * over / 2 + pi * (row % 2))
        reed = np.abs(np.sin((Z + 0.05) / 0.2 * rows * pi)) ** 0.6
        r = 0.092 + 0.026 * (Z + 0.05) / 0.2 + 0.0030 * weave * reed + 0.0018 * reed
        B.grid(np.stack([r * np.cos(A), r * np.sin(A), Z], -1)[:, ::-1], "Weave", mask=None)
        lathe(B, [(0.001, -0.050), (0.092, -0.050)], "Weave", 64)
        lathe(B, [(0.112, 0.150), (0.090, -0.046)], "Weave", 64)
        for j in range(3):
            q = np.linspace(0, 2 * pi, 241)
            tw = q * 26 + j * 2 * pi / 3
            rr = 0.1185 + 0.0026 * np.cos(tw)
            tube(B, np.column_stack([rr * np.cos(q), rr * np.sin(q), 0.151 + 0.0026 * np.sin(tw)]), 0.0024, "Weave", 7)
        for j in range(3):
            q = np.linspace(0, pi, 121)
            tw = q * 15 + j * 2 * pi / 3
            rr = 0.116 + 0.0030 * np.cos(tw)
            tube(B, np.column_stack([rr * np.cos(q), 0.0030 * np.sin(tw), 0.135 + (rr + 0.150) * np.sin(q)]), 0.0028, "Weave", 7)


def solid(name, B):
    rows, faces = B.arrays()
    m = bpy.data.meshes.new(name)
    m.from_pydata(rows[:, :3].tolist(), [], faces.tolist())
    names = list(dict.fromkeys(B.mats))
    for n in names:
        mat = bpy.data.materials.get(n) or bpy.data.materials.new(n)
        mat.use_nodes = True
        m.materials.append(mat)
    m.polygons.foreach_set("material_index", [names.index(n) for n in B.mats])
    m.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
    loop = np.empty(len(m.loops), int)
    m.loops.foreach_get("vertex_index", loop)
    m.uv_layers.new(name="UVMap").data.foreach_set("uv", rows[loop][:, 6:8].ravel())
    ob = bpy.data.objects.new(name, m)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def shaded(ob, reach=0.05):
    s = bpy.context.scene
    s.cycles.samples = 48
    s.world.light_settings.distance = reach
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    c = ob.data.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    ob.data.color_attributes.active_color = c
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    v = np.empty(len(ob.data.vertices) * 4, np.float32)
    c.data.foreach_get("color", v)
    v = v.reshape(-1, 4)
    v[:, :3] = 0.30 + 0.70 * v[:, :3]
    v[:, 3] = 1
    c.data.foreach_set("color", v.ravel())


def export(obs, path):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in obs:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(root / ("public/models" + path)), use_selection=True, export_format="GLB", export_animations=False,
        export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_materials="EXPORT",
    )


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    look.studio()
    petals.seed(5)
    for k in range(1, 9):
        parts = []
        for name, fn in (("Band", band), ("Bow", bow)):
            B = Build()
            fn(B, k)
            ob = solid(name, B)
            parts.append(ob)
        export(parts, f"/ribbons/{k}.glb")
        for ob, name in zip(parts, ("Band", "Bow")):
            ob.name = f"{name}{k}"
            ob.location = (k * 0.2, 0, 0.6)
            ob.hide_render = True
    for k in range(8, 13):
        B = Build()
        vessel(B, k)
        ob = solid(f"Vessel{k}", B)
        if k in (8, 9, 12):
            shaded(ob)
        export([ob], f"/wrapping/{k}.glb")
        ob.location = (k * 0.4, 0.5, 0)
        ob.hide_render = True
    B = Build()
    B.grid(np.array([[(x, -0.0008 * sin(3 * z / 0.056) * 2, z) for x in np.linspace(0, 0.088, 7)] for z in np.linspace(0, 0.056, 5)]), "Card")
    tube(B, bend((0.010, 0, 0.050), (-0.010, 0.016, 0.066), (0, 0, 0.004), 8), 0.0005, "Gold", 6)
    lathe(B, [(0.0008, 0)] * 2, "Gold", 6)
    ob = solid("Note", B)
    export([ob], "/accessories/card.glb")
    ob.hide_render = True
    bpy.ops.wm.save_as_mainfile(filepath=str(root / "blender/projects/finishing.blend"), compress=True)
    print("FINISHING DONE")
