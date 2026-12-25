"""Photographs the catalogue bouquets from the geometry the live engine builds.

ONLY=garden-party  limit to a few bouquets
LOOK=dir           write previews there instead of blender/
SIZE, SAMPLES      picture size and quality
"""

import sys, os, json, shutil, subprocess, tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector as V
import look
from botany import mesh, root
from petals import Build, tube

# The site is Y up, Blender is Z up.
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
zup = lambda p: np.asarray(p, float).reshape(-1, 3)[:, [0, 2, 1]] * [1, -1, 1]


def scenes():
    node = os.environ.get("NODE") or shutil.which("node")
    if not node:
        raise RuntimeError("Node is needed to lay out the bouquets")
    folder = tempfile.mkdtemp(prefix="florea-")
    try:
        subprocess.run([node, str(root / "scripts/scene.mjs"), folder], check=True, cwd=root)
        return {p.stem: json.loads(p.read_text()) for p in sorted(Path(folder).glob("*.json"))}
    finally:
        shutil.rmtree(folder)


def solid(name, points, index, uv, material):
    m = bpy.data.meshes.new(name)
    faces = np.asarray(index).reshape(-1, 3)
    m.from_pydata(zup(points).tolist(), [], faces.tolist())
    m.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
    loop = np.empty(len(m.loops), int)
    m.loops.foreach_get("vertex_index", loop)
    m.uv_layers.new(name="UVMap").data.foreach_set("uv", np.asarray(uv, float).reshape(-1, 2)[loop].ravel())
    m.uv_layers.new(name="Data").data.foreach_set("uv", np.full(len(loop) * 2, 0.5))
    m.materials.append(material)
    return m


def shade(code, tone):
    """Neighbouring blooms of one colour differ slightly, as they do in the live scene."""
    k = 1 + (tone - 1) * 0.05
    c = [int(code.strip("#")[i : i + 2], 16) for i in (0, 2, 4)]
    return "".join(f"{max(0, min(255, round(v * k))):02x}" for v in c)


if __name__ == "__main__":
    out = Path(os.environ.get("LOOK", root / "blender"))
    only = set(filter(None, os.environ.get("ONLY", "").split(",")))
    shots = scenes()
    blade = shots.pop("leaf")
    bpy.ops.wm.open_mainfile(filepath=str(root / "blender/projects/flowers.blend"))
    with bpy.data.libraries.load(str(root / "blender/projects/finishing.blend")) as (src, dest):
        dest.objects = [n for n in src.objects if n.startswith(("Band", "Bow", "Vessel"))]
    for ob in list(bpy.data.objects):
        if ob.users_scene:
            if ob.type != "MESH":
                bpy.data.objects.remove(ob, do_unlink=True)
            else:
                ob.hide_render = True
    look.studio(96)
    look.lights(2.3, (0, 0, 0.16))
    stage = bpy.context.scene.collection.objects
    green = solid("Leaf", blade["position"], blade["index"], [v if k % 2 == 0 else 1 - v for k, v in enumerate(blade["uv"])], look.material("Leaf"))
    grown = {}

    def head(s):
        key = (s["flower"], s["color"], s["tone"], s["stage"])
        if key not in grown:
            ob = bpy.data.objects[s["flower"]]
            if ob.data.shape_keys:
                ob.data.shape_keys.animation_data_clear()
                ob.data.shape_keys.key_blocks["Bud"].value = {"Bud": 0.96, "Opening": 0.46}.get(s["stage"], 0)
            m = look.smooth(ob, limit=16000)
            probe = bpy.data.objects.new("Probe", m)
            look.dress(probe, shade(s["color"], s["tone"]), s.get("look"), s["foliage"])
            bpy.data.objects.remove(probe)
            grown[key] = m
        return grown[key]

    for id, d in shots.items():
        if only and id not in only:
            continue
        parts, fresh = [], []

        def show(m, matrix=Matrix(), own=True):
            ob = bpy.data.objects.new("Part", m)
            ob.matrix_world = matrix
            stage.link(ob)
            parts.append(ob)
            if own:
                fresh.append(m)
            return ob

        for s in d["stems"]:
            x, y, z, w = s["turn"]
            p = s["position"]
            show(head(s), Matrix.LocRotScale(V((p[0], -p[2], p[1])), Quaternion((w, x, -z, y)), V([s["scale"]] * 3)), False)
            B = Build(True)
            tube(B, zup(s["line"]), s["girth"], "Stem", 12)
            stem, _ = mesh("Stem", B)
            look.dress(stem)
            parts.append(stem)
            fresh.append(stem.data)
        for e in d["leaves"]:
            show(green, C @ Matrix(np.array(e).reshape(4, 4).T.tolist()) @ C.inverted(), False)
        if d["sheet"]:
            for g in d["sheet"]["groups"]:
                part = d["sheet"]["index"][g["start"] : g["start"] + g["count"]]
                show(solid("Sheet", d["sheet"]["position"], part, d["sheet"]["uv"], look.paper(d["wrap"], d["wrapColor"], g["tone"])))
        m = d["mount"]

        def goods(name, tint, variant, matrix):
            ob = show(bpy.data.objects[name].data.copy(), matrix)
            for slot in ob.material_slots:
                slot.material = look.goods(slot.material.name.split(".")[0], tint, variant)
            return ob

        if d["wrap"] >= 8:
            goods(f"Vessel{d['wrap']}", d["wrapColor"], d["wrap"], Matrix.Diagonal((m["width"], m["width"], 1, 1)))
        if d["ribbon"]:
            lift = Matrix.Translation((0, 0, m["y"]))
            if m["tie"]:
                band = goods(f"Band{d['ribbon']}", d["ribbonColor"], d["ribbon"], lift @ Matrix.Diagonal((1, 1, m["bow"], 1)))
                # Widen the loop without making the ribbon itself any thicker.
                p = np.empty(len(band.data.vertices) * 3)
                band.data.vertices.foreach_get("co", p)
                p = p.reshape(-1, 3)
                r = np.hypot(p[:, 0], p[:, 1])
                p[:, :2] *= ((r + m["tie"] - 0.03) / r)[:, None]
                band.data.vertices.foreach_set("co", p.ravel())
                band.data.update()
            goods(f"Bow{d['ribbon']}", d["ribbonColor"], d["ribbon"], lift @ Matrix.Translation((0, -m["front"], 0)) @ Matrix.Rotation(m.get("tilt", 0), 4, "X") @ Matrix.Scale(m["bow"], 4))
        bpy.context.view_layer.update()
        look.frame(np.concatenate([look.corners(p) for p in parts]), (0.04, -1, 0.5), 78, 0.035)
        look.render(out / (id + ".png"), int(os.environ.get("SIZE", "1300")))
        print("SHOT", id, flush=True)
        for ob in parts:
            bpy.data.objects.remove(ob, do_unlink=True)
        for m in fresh:
            bpy.data.meshes.remove(m)
