"""Photographs every flower and leaf on its own cut stem.

ONLY=peony,tulip  limit to a few plants
LOOK=dir          write previews there instead of blender/
SIZE, SAMPLES     picture size and quality
"""

import sys, os, json
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import bpy
import numpy as np
from math import cos, pi, radians, sin
import look, petals
from botany import STEM, data, mesh, root
from petals import Build, leaf, lathe, rand, tube
from species import OVATE

# How far each head leans towards the camera, in degrees. Flat faces turn to be seen.
LEAN = {
    "daisy": 34, "cosmos": 36, "gerbera": 34, "sunflower": 44, "anemone": 30, "poppy": 28, "orchid": 62, "chrysanthemum": 22, "dahlia": 26,
    "marigold": 18, "ranunculus": 16, "garden-rose": 16, "classic-rose": 10, "peony": 16, "lotus": 6, "tulip": 0, "iris": 0, "calla-lily": 8,
    "oriental-lily": 30, "hydrangea": 6, "carnation": 12, "lavender": 0, "babys-breath": 0, "waxflower": 0, "spray-rose": 6,
}
ROSES = ("garden-rose", "classic-rose", "spray-rose")
LANCE = [(0, 0.12), (0.12, 0.5), (0.4, 1), (0.75, 0.66), (1, 0.02)]
BLADE = [(0, 0.12), (0.12, 0.6), (0.45, 1), (0.8, 0.62), (0.94, 0.24), (1, 0.03)]


def arc(a, b, c, d, n=22):
    t = np.linspace(0, 1, n + 1)[:, None]
    a, b, c, d = (np.array(q, float) for q in (a, b, c, d))
    return a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t**2 * (1 - t) + d * t**3


def compound(B, pos, az, size, pairs=1):
    """A rose leaf: toothed leaflets in pairs along one stalk."""
    out = np.array([cos(az), sin(az), 0])
    side = np.array([-sin(az), cos(az), 0])
    reach = size * (0.72 + 0.5 * pairs)
    line = arc(pos, pos + out * reach * 0.3 + [0, 0, reach * 0.34], pos + out * reach * 0.62 + [0, 0, reach * 0.42], pos + out * reach * 0.92 + [0, 0, reach * 0.36], 10)
    tube(B, line, 0.0009, "Stem", 7, taper=0.0006)
    kw = dict(teeth=0.05, tn=21, ruffle=0.02, crease=0.12, drop=0.16, kap=0.6 / size, res=(16, 26))
    leaf(B, line[-1], az, size * 1.12, size * 0.74, [(0, 6), (0.5, -10), (1, -34)], **kw)
    for k in range(pairs):
        p = line[int(10 * (0.42 + 0.34 * k))]
        for sgn in (-1, 1):
            q = size * (0.78 + 0.12 * k)
            leaf(B, p, az + sgn * rand(0.95, 1.2), q, q * 0.66, [(0, 16), (0.5, -6), (1, -30 + rand(-8, 8))], petiole=size * 0.07, **kw)


def greenery(B, id, line, R):
    """Leaves that belong to the species, set along the upper stem."""
    at = lambda t: line[int(t * (len(line) - 1))]
    if id in ROSES:
        compound(B, at(0.46), radians(-38), 0.034)
        compound(B, at(0.64), radians(212), 0.036)
        return
    if id == "tulip":
        for az, h, L in ((-34, 0.86, 0.112), (212, 0.95, 0.098)):
            leaf(B, at(h), radians(az), L, 0.032, [(0, 86), (0.45, 70), (0.8, 46), (1, 16)], BLADE, kap=[(0, 150), (0.3, 60), (1, 16)], drop=0.2, ruffle=0.02, res=(14, 30))
        return
    if id == "iris":
        for az, h, L in ((8, 0.9, 0.13), (190, 0.96, 0.11)):
            leaf(B, at(h), radians(az), L, 0.015, [(0, 86), (0.7, 75), (1, 58)], BLADE, crease=0.16, drop=0.2, res=(10, 26))
        return
    if id in ("calla-lily", "orchid", "lotus", "lavender", "babys-breath", "waxflower"):
        return
    if id == "oriental-lily":
        for k in range(6):
            leaf(B, at(0.34 + 0.1 * k), k * 2.4 + 0.3, rand(0.056, 0.07), 0.015, [(0, 34), (0.5, 8), (1, -26)], LANCE, drop=0.2, res=(10, 22))
        return
    if id in ("cosmos", "daisy", "poppy", "anemone", "ranunculus"):
        for k in range(4):
            az, p = k * 2.4 + 0.4, at(0.42 + 0.13 * k)
            for turn, size in ((0, 1), (0.62, 0.62), (-0.62, 0.62)):
                leaf(B, p, az + turn, 0.034 * size * (1 + R * 4), 0.0058, [(0, 40), (0.5, 16), (1, -16)], LANCE, drop=0.2, res=(6, 16))
        return
    if id in ("sunflower", "hydrangea"):
        for az, h in ((-36, 0.5), (214, 0.66)):
            leaf(B, at(h), radians(az), R * 1.12, R * 0.92, [(0, 30), (0.4, 4), (1, -38)], OVATE, petiole=R * 0.28, teeth=0.012, tn=25, drop=0.14, ruffle=0.03, res=(18, 26))
        return
    if id == "carnation":
        for k in range(4):
            leaf(B, at(0.5 + 0.22 * (k // 2)), (k % 2) * pi + 0.5 * (k // 2), 0.048, 0.0055, [(0, 70), (0.5, 40), (1, -20)], BLADE, drop=0.2, res=(6, 18))
        return
    # Peony, dahlia, chrysanthemum, marigold and gerbera: lobed leaves in threes.
    for az, h in ((-40, 0.46), (214, 0.62)):
        for turn, size in ((0, 1), (0.66, 0.74), (-0.66, 0.74)):
            q = (0.03 + R * 0.62) * size
            leaf(B, at(h), radians(az) + turn, q, q * 0.4, [(0, 26), (0.45, 4), (1, -32 + rand(-6, 6))], LANCE, petiole=q * 0.3, teeth=0.012, tn=13, drop=0.16, ruffle=0.02, res=(12, 22))


def cut(f, neck):
    """Stem and leaves for one bloom whose head sits at the origin and whose own stalk ends at neck."""
    R, r = f["radius"], STEM.get(f["id"], 0.0021)
    tilt = radians(LEAN.get(f["id"], 12))
    B = Build(True)
    down = np.array([0, sin(tilt), -cos(tilt)])
    long = 0.05 + 1.35 * R + (0.02 if f["id"] in ("tulip", "iris", "calla-lily", "lavender") else 0)
    if f["id"] in ("babys-breath", "waxflower", "spray-rose", "lavender"):
        long *= 0.62
    top = down * neck
    foot = top + np.array([rand(-0.012, 0.012), down[1] * long * 0.5, -long])
    line = arc(top, top + down * long * 0.42, foot + [0.004, -0.006, long * 0.42], foot)
    tube(B, line, r, "Stem", 14)
    with B.at(line[-1], (0.25, -0.35, -1)):
        lathe(B, [(r * 1.02, 0.0004), (r * 0.7, 0.0009), (1e-5, 0.001)], "Pale", 14)
    greenery(B, f["id"], line, R)
    return B, tilt


if __name__ == "__main__":
    out = Path(os.environ.get("LOOK", root / "blender"))
    only = set(filter(None, os.environ.get("ONLY", "").split(",")))
    bpy.ops.wm.open_mainfile(filepath=str(root / "blender/projects/flowers.blend"))
    for ob in list(bpy.data.objects):
        if ob.type != "MESH":
            bpy.data.objects.remove(ob, do_unlink=True)
        else:
            ob.hide_render = True
    look.studio(128)
    look.lights(1.25)
    palette = json.loads((root / "blender/colors.json").read_text())
    for i, f in enumerate(data):
        if only and f["id"] not in only:
            continue
        petals.seed(400 + i)
        grown = i >= 25
        head = bpy.data.objects.new("Head", look.smooth(bpy.data.objects[f["id"]]))
        bpy.context.scene.collection.objects.link(head)
        look.dress(head, palette[f["color"]], f.get("look"), grown)
        parts = [head]
        if not grown:
            # Sprays carry their own long stalk. Single blooms end just below the petals.
            low = -min(v.co.z for v in head.data.vertices)
            B, tilt = cut(f, low - 0.004 if f["id"] in ("babys-breath", "waxflower", "spray-rose", "lavender", "hydrangea") else 0.012)
            # Turn about the stem first, then lean, so head and stem stay in line.
            head.rotation_mode = "ZYX"
            head.rotation_euler = (tilt, 0, 0 if f["id"] == "orchid" else 0.4)
            stem, _ = mesh("Cut", B)
            look.dress(stem)
            parts.append(stem)
        bpy.context.view_layer.update()
        rise = 0.16 if grown or f["id"] in ("tulip", "iris", "lavender", "babys-breath", "waxflower", "calla-lily") else 0.42
        look.frame(np.concatenate([look.corners(p) for p in parts]), (0.06, -1, rise), 85, 0.045)
        look.render(out / (f["id"] + ".png"), int(os.environ.get("SIZE", "1000")))
        # The bloom alone, for bouquets layered without WebGL.
        if out == root / "blender":
            for p in parts[1:]:
                p.hide_render = True
            look.frame(look.corners(head), (0.06, -1, rise), 85, 0.02)
            look.render(out / "heads" / (f["id"] + ".png"), 320)
        print("SHOT", f["id"], flush=True)
        for p in parts:
            m = p.data
            bpy.data.objects.remove(p, do_unlink=True)
            bpy.data.meshes.remove(m)
