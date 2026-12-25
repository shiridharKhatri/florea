"""Builds every flower and leaf, bakes light occlusion and exports GLBs.

DETAIL=high|low   mesh density, one per process so both can run side by side
ONLY=peony,tulip  limit to a few plants
LOOK=dir          render quick studio previews there and skip the export
"""

import sys, os, json
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import bpy
import numpy as np
import petals
from petals import Build, tube, lathe, bend
from species import flowers
from greens import foliage
import look

root = look.root
data = json.loads((root / "blender/flowers.json").read_text())
HIGH = os.environ.get("DETAIL", "high") == "high"
CLUSTER = {"lavender": 24, "babys-breath": 54, "waxflower": 52, "spray-rose": 53}
STEM = {"babys-breath": 0.0011, "waxflower": 0.0013, "lavender": 0.0011, "cosmos": 0.0013, "daisy": 0.0014, "ranunculus": 0.0018, "poppy": 0.0016,
        "hydrangea": 0.0030, "peony": 0.0027, "sunflower": 0.0034, "lotus": 0.0030, "calla-lily": 0.0036, "tulip": 0.0027}


def build(i, f):
    petals.seed(i * 13 + 27)
    B = Build(HIGH)
    if i >= 25:
        foliage[i - 25](B)
        return B
    flowers[i](B)
    k = B.fit(f["radius"])
    r = STEM.get(f["id"], 0.0021)
    low = min(-0.03, B.arrays()[0][:, 2].min()) if f["id"] in CLUSTER else -0.034
    if f["id"] not in ("lavender",):
        foot = {"babys-breath": -0.95 * k, "waxflower": -0.95 * k, "spray-rose": -0.62 * k, "hydrangea": -0.42 * k}.get(f["id"], 0.004)
        tube(B, [(0, 0, foot - q) for q in (0.04, 0.02, 0)], r, "Stem")
    return B


def mesh(name, B):
    rows, faces = B.arrays()
    m = bpy.data.meshes.new(name)
    m.from_pydata(rows[:, :3].tolist(), [], faces.tolist())
    names = list(dict.fromkeys(B.mats))
    for n in names:
        mat = bpy.data.materials.get(n) or bpy.data.materials.new(n)
        mat.use_nodes = True
        mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = look.linear(look.FIXED.get(n, (look.LEAF if n == "Leaf" else "ffffff",))[0])
        m.materials.append(mat)
    m.polygons.foreach_set("material_index", [names.index(n) for n in B.mats])
    m.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
    loop = np.empty(len(m.loops), int)
    m.loops.foreach_get("vertex_index", loop)
    for title, col in (("UVMap", 6), ("Data", 8)):
        m.uv_layers.new(name=title).data.foreach_set("uv", rows[loop][:, col : col + 2].ravel())
    c = m.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    rgba = np.ones((len(rows), 4))
    rgba[:, 2] = rows[:, 10]
    c.data.foreach_set("color", rgba.ravel())
    ob = bpy.data.objects.new(name, m)
    bpy.context.scene.collection.objects.link(ob)
    return ob, rows


def occlusion(ob, reach):
    """Red holds the light reaching a petal's face, green the light reaching its back."""
    s = bpy.context.scene
    s.cycles.samples = 48
    s.world.light_settings.distance = reach
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    m = ob.data
    n = len(m.vertices)
    keep = np.empty(n * 4, np.float32)
    m.color_attributes["Color"].data.foreach_get("color", keep)
    keep = keep.reshape(-1, 4)
    for ch in (0, 1):
        a = m.color_attributes.new("Bake", "FLOAT_COLOR", "POINT")
        m.color_attributes.active_color = a
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        got = np.empty(n * 4, np.float32)
        m.color_attributes["Bake"].data.foreach_get("color", got)
        keep[:, ch] = got.reshape(-1, 4)[:, 0]
        m.color_attributes.remove(m.color_attributes["Bake"])
        m.flip_normals()
    m.color_attributes["Color"].data.foreach_set("color", keep.ravel())
    m.color_attributes.active_color = m.color_attributes["Color"]


def export(ob, path):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    dst = root / ("public" + path)
    dst.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(dst), use_selection=True, export_format="GLB", export_animations=False, export_vertex_color="ACTIVE",
        export_all_vertex_colors=False, export_materials="EXPORT", export_morph_normal=True, export_tangents=False,
    )


def bud(ob, rows):
    ob.shape_key_add(name="Open")
    key = ob.shape_key_add(name="Bud")
    key.value = 0
    key.data.foreach_set("co", rows[:, 3:6].ravel())
    for frame, value in [(1, 1), (22, 0.6), (58, 0)]:
        key.value = value
        key.keyframe_insert("value", frame=frame)
    bpy.context.scene.frame_set(58)
    key.value = 0


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    look.studio()
    only = set(filter(None, os.environ.get("ONLY", "").split(",")))
    shot = os.environ.get("LOOK")
    palette = json.loads((root / "blender/colors.json").read_text())
    if shot:
        look.lights()
    for i, f in enumerate(data):
        if only and f["id"] not in only:
            continue
        ob, rows = mesh(f["id"], build(i, f))
        print("BUILT", f["id"], len(ob.data.vertices), "verts", flush=True)
        if shot:
            look.dress(ob, palette[os.environ.get("TINT", f["color"])], f.get("look"), i >= 25)
            r = f["radius"]
            tall = i >= 25 or i in (16,)
            look.camera((0.05, -0.62, 0.52) if not tall else (0.02, -0.8, 0.16), (0, 0, r * 0.35 if not tall else 0.02), max(0.1, r * 2.5) if not tall else 0.24)
            look.render(Path(shot) / (f["id"] + ".png"), int(os.environ.get("SIZE", "420")))
            ob.hide_render = True
            continue
        occlusion(ob, max(0.02, f["radius"] * 0.6))
        if i < 25 and i not in (2, 11, 16, 17, 24):
            bud(ob, rows)
        export(ob, f["model" if HIGH else "lod"])
        ob.location = (i % 7 * 0.23, i // 7 * 0.23, 0.26)
        ob.hide_render = True
    if not shot and not only:
        bpy.ops.wm.save_as_mainfile(filepath=str(root / f"blender/projects/{'flowers' if HIGH else 'composition'}.blend"), compress=True)
