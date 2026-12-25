"""Ten foliage types in metres. The origin sits where a flower head would."""

from petals import *

ROUND_LEAF = [(0, 0.16), (0.12, 0.62), (0.45, 1), (0.78, 0.86), (0.95, 0.42), (1, 0.14)]
LANCE = [(0, 0.12), (0.2, 0.62), (0.45, 1), (0.75, 0.62), (0.94, 0.16), (1, 0.02)]
BLADE = [(0, 0.55), (0.3, 1), (0.7, 0.72), (1, 0.03)]


def spine(B, height, sway, r=0.0016, foot=-0.075, n=18):
    line = bend((0, 0, foot), (sway * 0.4, sway * 0.2, height), (sway, sway * 0.3, 0), n)
    tube(B, line, r, "Stem", B.res(7, 5), taper=r * 0.45)

    def at(t):
        k = min(n - 1e-6, t * n)
        i = int(k)
        p = line[i] * (1 - k + i) + line[i + 1] * (k - i)
        d = line[i + 1] - line[i]
        return p, d / np.linalg.norm(d)

    return at


def eucalyptus(B):
    """Silver dollar: opposite round leaves, each pair turned from the last."""
    at = spine(B, 0.108, 0.010)
    n = 11
    for i in range(n):
        t = 0.12 + 0.86 * i / (n - 1)
        p, d = at(t)
        size = 0.041 * (1 - 0.60 * t**1.8)
        for k in (0, 1):
            with B.at(p, d):
                leaf(
                    B, (0, 0, 0), i * 1.35 + k * pi + rand(-0.25, 0.25), size * rand(0.9, 1.08), size * rand(0.92, 1.06),
                    [(0, 44 + 26 * t), (0.5, 26 + 26 * t), (1, 4 + 30 * t + rand(-12, 12))], ROUND_LEAF, 0.0045,
                    kap=0.35 / size, ruffle=0.012, crease=0.05, layer=t, roll=rand(-0.75, 0.75), res=B.res((10, 12), (6, 7)),
                )


def fern(B):
    """Arching frond with toothed pinnae in one plane."""
    at = spine(B, 0.110, 0.018, 0.0014)
    n = B.count(26, 20)
    for i in range(n):
        t = 0.10 + 0.90 * i / n
        p, d = at(t)
        L = 0.050 * sin(pi * min(1, 0.16 + 0.84 * t) ** 0.85) ** 0.8 * (1.06 - 0.45 * t) + 0.004
        for k in (-1, 1):
            petal_at(B, p, d, k, 38 + 22 * t, L, L * 0.30, [(0, 0.8), (0.15, 1), (0.6, 0.7), (1, 0.04)], teeth=11, droop=-10, layer=t)


def petal_at(B, p, d, side, lift, L, W, prof, teeth=0, droop=0, layer=0.5, res=None, plane=0.0):
    """Leaflet leaving a rachis sideways. Serration narrows the blade between lobes."""
    x = np.array([cos(plane), sin(plane), 0.0])
    f = along(prof)
    shape = f if not teeth else lambda t: f(t) * (1 - 0.34 * np.abs(np.sin(np.pi * teeth * np.asarray(t))) ** 6)
    with B.at(p, (d[0] * 0.3, d[1] * 0.3, 1)):
        petal(
            B, plane + (0 if side > 0 else pi) + rand(-0.06, 0.06), L * rand(0.95, 1.05), W, [(0, lift), (1, lift + droop + rand(-6, 6))], shape,
            cup=0, kap=0.4 / W, crease=0.10, drop=0, mat="Leaf", layer=layer, roll=side * (pi / 2 - 0.42), res=res or B.res((4, 22 if teeth else 9), (2, 11 if teeth else 5)),
        )


def ruscus(B):
    at = spine(B, 0.112, 0.012)
    n = 17
    for i in range(n):
        t = 0.10 + 0.90 * i / (n - 1)
        p, d = at(t)
        L = 0.040 * (1 - 0.42 * t**2)
        with B.at(p, d):
            leaf(B, (0, 0, 0), i * pi + rand(-0.5, 0.5) + 0.3 * i, L * rand(0.9, 1.1), L * 0.46, [(0, 48 + 20 * t), (0.5, 32 + 24 * t), (1, 14 + 26 * t)], LANCE, 0.002, crease=0.14, layer=t, roll=rand(-0.6, 0.6))


def olive(B):
    at = spine(B, 0.116, 0.014, 0.0013)
    n = 14
    for i in range(n):
        t = 0.08 + 0.92 * i / (n - 1)
        p, d = at(t)
        L = 0.040 * (1 - 0.30 * t)
        for k in (0, 1):
            with B.at(p, d):
                leaf(B, (0, 0, 0), i * 1.5 + k * pi + rand(-0.3, 0.3), L * rand(0.88, 1.1), L * 0.215, [(0, 58), (0.5, 44 + 10 * t), (1, 32 + 14 * t + rand(-10, 10))], LANCE, 0.002, crease=0.08, layer=t, res=B.res((6, 11), (4, 6)))
    for t, a in [(0.34, 0.6), (0.52, 3.4), (0.63, 5.0)]:
        p, d = at(t)
        q = p + np.array([cos(a) * 0.010, sin(a) * 0.010, -0.004])
        tube(B, bend(p, q, (0, 0, 0.002), 3), 0.0005)
        bead(B, q + np.array([0, 0, -0.006]), 0.0050, 0.0075, "Fruit", B.res(12, 7))


def monstera(B):
    """Single heart-shaped blade. Deep slits run between the side veins."""
    line = bend((0, 0, -0.075), (0, -0.004, -0.028), (0, 0.004, 0), 6)
    tube(B, line, 0.0022, "Stem")
    slits = [0.22, 0.35, 0.48, 0.61, 0.74, 0.86]
    base = curve([(0, 0.30), (0.1, 0.78), (0.32, 1), (0.6, 0.86), (0.85, 0.46), (1, 0.03)])
    nu, nv = B.res((26, 120), (14, 64))
    S, T = np.meshgrid(np.linspace(-1, 1, nu + 1), np.linspace(0, 1, nv + 1))
    cut = np.ones(T.shape)
    for j, c in enumerate(slits):
        for sg in (-1, 1):
            k = (S * sg > 0) & True
            centre = c + 0.013 * sg
            depth = 0.56 - 0.18 * abs(c - 0.5)
            cut = np.where(k, cut * (1 - depth * np.exp(-(((T - centre) / 0.0125) ** 4))), cut)
    lobe = 1 + 0.045 * np.cos(2 * pi * (T - 0.285) / 0.13)
    h = 0.066 * base(T) * cut * lobe
    x = S * h
    lift = 0.30 * np.abs(x)
    y0 = 0.148 * T - 0.034
    P = np.stack([x * 1.02, 0.020 * np.sin(T * 2.6) - 0.05 * T**2 + 0.10 * np.abs(x) - 0.004 + 0.0016 * np.sin(T * 48) * np.abs(S), y0 + lift - 0.030 * np.exp(-T * 9) * np.abs(S) ** 1.5], -1)
    uv = np.stack([(np.clip(x / 0.066, -1, 1) + 1) / 2, T], -1)
    B.grid(P, "Leaf", None, uv, (0.5, 0.6))


def leatherleaf(B):
    """Triangular frond, divided twice, broadest at the base."""
    at = spine(B, 0.115, 0.012, 0.0015)
    n = B.count(15, 13)
    for i in range(n):
        t = 0.20 + 0.80 * i / n
        p, d = at(t)
        L = 0.056 * (1 - t) ** 0.85 + 0.006
        for k in (-1, 1):
            up = np.radians(34 + 16 * t)
            tip = p + np.array([k * cos(up), rand(-0.08, 0.02), sin(up)]) * L
            rib = bend(p, tip, (0, 0, -L * 0.04), 6)
            tube(B, rib, 0.00055, "Stem", 4, taper=0.0002)
            m = max(3, int(L / (0.0052 if B.high else 0.0066)))
            for j in range(m):
                q = (j + 0.6) / m
                c = rib[0] * (1 - q) + rib[-1] * q
                for sd in (-1, 1):
                    l2 = 0.0145 * (1 - q) ** 0.7 * min(1, L / 0.04 + 0.25) + 0.0028
                    ang = up * 1.0 + sd * 0.92
                    e = np.array([k * cos(ang), rand(-0.12, 0.12), sin(ang)])
                    blade(B, c, e, l2, l2 * 0.50, t)


def blade(B, p, d, L, W, layer=0.5, mat="Leaf"):
    """Small flat leaflet facing the viewer, a few triangles each."""
    d = np.array(d, float) / np.linalg.norm(d)
    w = np.cross(d, [0, 1, 0])
    w /= np.linalg.norm(w)
    n = np.cross(w, d)
    prof = [0.25, 0.95, 0.85, 0.05]
    rows = []
    for t, h in zip((0, 0.33, 0.68, 1), prof):
        c = p + d * L * t + n * L * 0.10 * sin(pi * t)
        rows.append([c - w * W * h / 2 + n * W * 0.08, c, c + w * W * h / 2 + n * W * 0.08])
    B.grid(np.array(rows), mat, data=(rand(0, 1), layer))


def ivy(B):
    at = spine(B, 0.104, 0.024, 0.0012)
    n = 15
    lobes = curve([(0, 1.0), (0.28, 0.50), (0.62, 0.80), (0.98, 0.50), (1.38, 0.62), (2.2, 0.40), (3.1416, 0.14)])
    for i in range(n):
        t = 0.04 + 0.96 * i / (n - 1)
        p, d = at(t)
        size = 0.030 * (1 - 0.48 * t) * rand(0.88, 1.1)
        a = i * G
        with B.at(p, d):
            out = np.array([cos(a) * 0.016, sin(a) * 0.016, 0.009])
            tube(B, bend((0, 0, 0), out, (0, 0, 0.003), 4), 0.0005, "Stem", 4)
            with B.at(out, (cos(a) * 0.75, sin(a) * 0.75, 0.75), 0):
                m, r = B.res((44, 6), (26, 4))
                ang = np.linspace(-pi, pi, m + 1)
                rad = np.linspace(0, 1, r + 1)
                q = lobes(np.abs(ang))[None] * rad[:, None] * size
                # Local x points away from the stem so the longest lobe hangs outward.
                dirx = np.cos(ang)[None] * q
                diry = np.sin(ang)[None] * q
                P = np.stack([diry, -dirx, 0.10 * size * np.cos(ang * 5)[None] * rad[:, None] ** 2 - 0.22 * q**2 / size], -1)
                uv = np.stack([0.5 + diry / size / 1.8, 0.25 + dirx / size * 0.7], -1)
                B.grid(P[::-1], "Leaf", None, uv[::-1], (rand(0, 1), t))


def palm(B):
    at = spine(B, 0.130, 0.014, 0.0019)
    n = B.count(24, 20)
    for i in range(n):
        t = 0.18 + 0.82 * i / n
        p, d = at(t)
        L = 0.078 * sin(pi * (0.20 + 0.62 * t)) ** 0.8
        for k in (-1, 1):
            petal_at(B, p, d, k, 34 + 40 * t, L, 0.0088, [(0, 0.5), (0.2, 1), (0.6, 0.8), (1, 0.03)], droop=-26, layer=t, res=B.res((4, 9), (2, 6)), plane=rand(-0.16, 0.16))


def asparagus(B):
    """Plumosus: feathery sprays of needles held almost flat."""
    at = spine(B, 0.120, 0.020, 0.0010)
    n = B.count(15, 12)
    for i in range(n):
        t = 0.14 + 0.86 * i / n
        p, d = at(t)
        L = 0.062 * (1 - t) ** 0.7 + 0.008
        for k in (-1, 1):
            up = np.radians(24 + 26 * t)
            out = np.array([k * cos(up), rand(-0.22, 0.22), sin(up)])
            rib = bend(p, p + out * L, (0, 0, 0.004), 6)
            tube(B, rib, 0.0004, "Stem", 4, taper=0.00015)
            m = int(L / (0.0028 if B.high else 0.0042))
            for j in range(m):
                q = (j + 0.5) / m
                c = rib[0] * (1 - q) + rib[-1] * q + np.array([0, 0, 0.004]) * 4 * q * (1 - q)
                for sd in range(3 if B.high else 2):
                    ang = up + (-1) ** sd * rand(0.55, 1.05)
                    e = np.array([k * cos(ang), rand(-0.55, 0.55), sin(ang)])
                    e /= np.linalg.norm(e)
                    needle(B, c, e, rand(0.0070, 0.0115) * (1 - 0.35 * q), 0.00055 if B.high else 0.0008, t)


def needle(B, p, d, L, W, layer):
    w = np.cross(d, [0.2, 1, 0.1])
    w /= np.linalg.norm(w)
    B.grid(np.array([[p - w * W, p + w * W], [p + d * L * 0.6 - w * W * 0.8, p + d * L * 0.6 + w * W * 0.8], [p + d * L, p + d * L + w * W * 0.1]]), "Leaf", data=(rand(0, 1), layer))


def grasses(B):
    for i in range(B.count(24, 18)):
        a = i * G
        lean = rand(4, 24)
        petal(
            B, a, rand(0.13, 0.205), rand(0.0028, 0.0050), [(0, 90 - lean * 0.4), (0.5, 88 - lean), (1, 66 - lean * 2.4)], BLADE,
            r0=rand(0.001, 0.004), z0=-0.075, cup=0, kap=160, crease=0.1, drop=0, mat="Leaf", twist=rand(-0.7, 0.7), layer=rand(0.2, 0.9), res=B.res((2, 16), (2, 8)),
        )
    for i in range(6):
        a = i * G + 0.7
        lean = rand(0.10, 0.34)
        top = np.array([cos(a) * lean * 0.16, sin(a) * lean * 0.16, rand(0.105, 0.150)])
        stem = bend((cos(a) * 0.002, sin(a) * 0.002, -0.075), top, (-cos(a) * 0.010, -sin(a) * 0.010, 0), 12)
        tube(B, stem, 0.0007, "Stem", 5, taper=0.0003)
        d = stem[-1] - stem[-3]
        d /= np.linalg.norm(d)
        m = B.count(44, 26)
        for j in range(m):
            q = j / m
            c = top + d * 0.040 * (q - 0.5)
            b = j * G
            w = 0.0048 * sin(pi * (0.08 + 0.88 * q)) ** 0.6
            e = np.array([cos(b), sin(b), 1.7])
            e /= np.linalg.norm(e)
            bead(B, c + np.array([cos(b) * w, sin(b) * w, 0]), 0.0011, 0.0034, "Seed", 4, e, (rand(0, 1), q))


foliage = [eucalyptus, fern, ruscus, olive, monstera, leatherleaf, ivy, palm, asparagus, grasses]
