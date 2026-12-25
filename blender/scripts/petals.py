"""Surface primitives shared by every plant. Unit scale, Z up, numpy only."""

import numpy as np
from math import pi, sin, cos

G = 2.39996323
rng = np.random.default_rng(1)


def seed(n):
    global rng
    rng = np.random.default_rng(n)


def rand(a, b):
    return float(rng.uniform(a, b))


def curve(pts):
    """Monotone cubic through (t, value) pairs. No overshoot, so petals never kink."""
    x, y = (np.array(c, float) for c in zip(*pts))
    h = np.diff(x)
    d = np.diff(y) / h
    m = np.empty(len(x))
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(d)):
        a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
        m[i] = (a + b) / (a / d[i - 1] + b / d[i]) if d[i - 1] * d[i] > 0 else 0

    def f(t):
        t = np.clip(np.asarray(t, float), x[0], x[-1])
        i = np.clip(np.searchsorted(x, t, side="right") - 1, 0, len(h) - 1)
        s = (t - x[i]) / h[i]
        return (
            (2 * s**3 - 3 * s**2 + 1) * y[i]
            + (s**3 - 2 * s**2 + s) * h[i] * m[i]
            + (3 * s**2 - 2 * s**3) * y[i + 1]
            + (s**3 - s**2) * h[i] * m[i + 1]
        )

    return f


def along(v):
    if callable(v):
        return v
    if isinstance(v, (list, tuple)):
        return curve(v)
    return lambda t: np.full(np.shape(t), float(v))


def frame(axis, turn=0.0):
    z = np.array(axis, float)
    z /= np.linalg.norm(z)
    x = np.cross([0, 1, 0] if abs(z[1]) < 0.9 else [1, 0, 0], z)
    x /= np.linalg.norm(x)
    y = np.cross(z, x)
    c, s = cos(turn), sin(turn)
    return np.column_stack([x * c + y * s, y * c - x * s, z])


class Build:
    def __init__(self, high=True):
        self.high = high
        self.rows = []
        self.faces = []
        self.mats = []
        self.n = 0
        self.R = np.eye(3)
        self.T = np.zeros(3)

    # Detail helper: segments for close-up and bouquet meshes.
    def res(self, a, b):
        return a if self.high else b

    def count(self, a, b):
        return a if self.high else b

    def at(self, pos, axis=(0, 0, 1), turn=0.0, scale=1.0):
        build = self

        class Local:
            def __enter__(self):
                self.keep = build.R, build.T
                build.T = build.R @ np.array(pos, float) + build.T
                build.R = build.R @ frame(axis, turn) * scale

            def __exit__(self, *_):
                build.R, build.T = self.keep

        return Local()

    def grid(self, P, mat, bud=None, uv=None, data=(0.5, 0.5), mask=None):
        m, n = P.shape[0], P.shape[1]
        if uv is None:
            u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m))
            uv = np.stack([u, v], -1)
        flat = lambda a: a.reshape(-1, 3) @ self.R.T + self.T
        k = m * n
        self.rows.append(
            np.column_stack(
                [
                    flat(P),
                    flat(P if bud is None else bud),
                    uv.reshape(-1, 2),
                    np.full(k, data[0]),
                    np.full(k, data[1]),
                    np.zeros(k) if mask is None else np.clip(mask, 0, 1).reshape(-1),
                ]
            )
        )
        a = (np.arange((m - 1))[:, None] * n + np.arange(n - 1)[None, :]).ravel() + self.n
        self.faces.append(np.column_stack([a, a + n, a + n + 1, a + 1]))
        self.mats += [mat] * len(a)
        self.n += k
        return P

    def arrays(self):
        return np.concatenate(self.rows), np.concatenate(self.faces)

    def fit(self, radius, mat="Petal"):
        """Scale so the widest petals match the catalogue radius."""
        rows, faces = self.arrays()
        used = np.unique(faces[np.array(self.mats) == mat])
        r = np.percentile(np.hypot(rows[used, 0], rows[used, 1]), 99.6)
        rows[:, :6] *= radius / r
        self.rows = [rows]
        self.faces = [faces]
        return radius / r


def petal(
    B,
    az,
    L,
    W,
    th,
    prof,
    r0=0.0,
    z0=0.0,
    cup=0.5,
    kap=None,
    drop=0.2,
    dp=2.2,
    notch=0.0,
    nw=0.2,
    teeth=0.0,
    tn=9,
    curl=0.0,
    cp=3.0,
    ruffle=0.0,
    rf=2.5,
    crease=0.0,
    roll=0.0,
    skew=0.0,
    twist=0.0,
    layer=0.5,
    res=(10, 12),
    mat="Petal",
    bud=None,
    mask=None,
    rnd=None,
):
    """One petal, bent along a midrib and cupped across it.

    th    midrib angle in degrees from horizontal along its length (90 stands upright)
    prof  relative half width along its length
    cup   1 wraps the petal exactly round the flower axis, 0 leaves it flat
    kap   absolute curvature, used instead of cup when given
    drop  how far the corners fall behind the tip, giving a rounded end
    """
    nu, nv = res
    S, T = np.meshgrid(np.linspace(-1, 1, nu + 1), np.linspace(0, 1, nv + 1))
    ph = rng.uniform(0, 2 * pi, 8)
    rnd = rand(0, 1) if rnd is None else rnd
    end = drop * np.abs(S) ** dp + notch * np.exp(-((S / nw) ** 2))
    if teeth:
        saw = np.abs(((S * tn / 2 + ph[5]) % 1) - 0.5) * 2
        end = end + teeth * saw * (0.6 + 0.4 * np.sin(S * 5 + ph[6]))
    te = T - end * T**3
    half = along(prof)(T)
    margin = np.clip(np.abs(S) ** 2.4 * T**0.7 + T**5, 0, 1)
    side = np.sign(S) * np.abs(S) ** 1.5
    wave = (
        0.60 * np.sin(rf * 2.1 * S + ph[0] + 1.3 * T)
        + 0.36 * np.sin(rf * 4.3 * S + ph[1] + 2 * T)
        + 0.17 * np.sin(rf * 7.9 * S + ph[2] - 3 * T)
        + 0.55 * side * np.sin(rf * 3.4 * T + ph[3])
        + 0.25 * side * np.sin(rf * 6.7 * T + ph[4])
    )

    def place(th, cup, kap, L, W, r0, z0, ruffle, curl, roll):
        d = np.linspace(0, 1.12, 81)
        a = np.radians(along(th)(np.minimum(d, 1)))
        step = d[1] * L
        run = lambda q: np.concatenate([[0], np.cumsum((q[1:] + q[:-1]) / 2 * step)])
        R = np.interp(te, d, r0 + run(np.cos(a)))
        Z = np.interp(te, d, z0 + run(np.sin(a)))
        A = np.interp(te, d, a)
        h = W / 2 * half
        K = along(kap)(T) if kap is not None else along(cup)(T) / np.maximum(np.abs(R), 0.13 * L)
        K = np.where(np.abs(K) < 1e-4, 1e-4, K)
        al = np.clip(S * h * K, -2.8, 2.8)
        y = np.sin(al) / K + skew * L * T**2
        dn = (1 - np.cos(al)) / K
        dn = dn + ruffle * L * margin * wave
        dn = dn - curl * h * np.abs(S) ** cp * T**1.5
        dn = dn - crease * h * np.exp(-((S / 0.13) ** 2)) * np.sin(pi * T) ** 0.7
        rho = roll + twist * T
        lat = y * np.cos(rho) - dn * np.sin(rho)
        up = dn * np.cos(rho) + y * np.sin(rho)
        rr = R - up * np.sin(A)
        return np.stack(
            [
                rr * cos(az) - lat * sin(az),
                rr * sin(az) + lat * cos(az),
                Z + up * np.cos(A),
            ],
            -1,
        )

    P = place(th, cup, kap, L, W, r0, z0, ruffle, curl, roll)
    Q = None
    if bud:
        Q = place(
            bud.get("th", th),
            bud.get("cup", cup),
            bud.get("kap", None if "cup" in bud else kap),
            L * bud.get("L", 1),
            W * bud.get("W", 1),
            r0 * bud.get("r0", 1),
            z0 * bud.get("z0", 1),
            ruffle * bud.get("ruffle", 0.4),
            curl * bud.get("curl", 0),
            roll * bud.get("roll", 0.6),
        )
    uv = np.stack([(S + 1) / 2, np.clip(te, 0, 1)], -1)
    B.grid(P, mat, Q, uv, (rnd, layer), None if mask is None else mask(S, T))
    return P


def closed(f, L=0.82, spread=40):
    """Bud pose. Outer petals keep a wider base so the layers stay nested."""
    return dict(
        th=[(0, 82 - spread * f), (0.35, 90 - 5 * f), (1, 99)],
        cup=1.04,
        L=L,
        W=0.94,
        r0=0.6,
    )


def tube(B, pts, r, mat="Stem", sides=None, taper=None, data=(0.5, 0.5)):
    p = np.array(pts, float)
    sides = sides or B.res(8, 5)
    r = np.broadcast_to(np.asarray(r, float), (len(p),)) if taper is None else np.linspace(r, taper, len(p))
    tan = np.gradient(p, axis=0)
    tan /= np.linalg.norm(tan, axis=1)[:, None] + 1e-12
    n = np.cross(tan[0], [0.31, 0.95, 0.11])
    n /= np.linalg.norm(n)
    rows = []
    ang = np.linspace(0, 2 * pi, sides + 1)
    for i, t in enumerate(tan):
        n = n - t * (n @ t)
        n /= np.linalg.norm(n)
        b = np.cross(t, n)
        rows.append(p[i] + r[i] * (np.cos(ang)[:, None] * n + np.sin(ang)[:, None] * b))
    B.grid(np.array(rows)[:, ::-1], mat, data=data)


def bend(a, b, sag=(0, 0, 0), n=6):
    t = np.linspace(0, 1, n + 1)[:, None]
    return np.array(a, float) * (1 - t) + np.array(b, float) * t + np.array(sag, float) * 4 * t * (1 - t)


def lathe(B, prof, mat, sides=None, wob=0.0, data=(0.5, 0.5), mask=None):
    sides = sides or B.res(20, 10)
    a = np.linspace(0, 2 * pi, sides + 1)
    r = np.array([q[0] for q in prof], float)[:, None]
    z = np.array([q[1] for q in prof], float)[:, None]
    rr = r * (1 + wob * np.sin(5 * a)[None])
    P = np.stack([rr * np.cos(a), rr * np.sin(a), np.broadcast_to(z, rr.shape)], -1)
    B.grid(P[:, ::-1], mat, data=data, mask=None if mask is None else np.full(P.shape[:2], mask))


def bead(B, pos, r, h, mat, n=None, axis=(0, 0, 1), data=(0.5, 0.5)):
    n = n or B.res(6, 4)
    m = max(3, n // 2 + 1)
    t = np.linspace(0, pi, m + 1)
    with B.at(pos, axis):
        lathe(B, [(max(1e-5, r * sin(q)), -h * cos(q)) for q in t], mat, n, data=data)


LEAF = [(0, 0.05), (0.1, 0.42), (0.36, 1), (0.7, 0.72), (0.9, 0.28), (1, 0.02)]


def leaf(B, pos, az, L, W, th, prof=LEAF, petiole=0.0, res=None, **kw):
    """Leaf blade with an optional petiole starting at pos."""
    kw = {"cup": 0, "kap": 0.9 / W, "crease": 0.1, "drop": 0, "ruffle": 0.012, "mat": "Leaf", **kw}
    first = np.radians(along(th)(0.0))
    with B.at(pos):
        if petiole:
            d = np.array([cos(az) * cos(first), sin(az) * cos(first), sin(first)]) * petiole
            tube(B, [d * k for k in (0, 0.5, 1.03)], W * 0.035, "Stem", B.res(6, 4))
            kw["r0"], kw["z0"] = petiole * cos(first), petiole * sin(first)
        return petal(B, az, L, W, th, prof, res=res or B.res((8, 14), (4, 7)), **kw)


def sepals(B, n, L, W, th, r0=0.05, z0=0.0, spin=0.0, **kw):
    for i in range(n):
        petal(
            B,
            spin + 2 * pi * i / n + rand(-0.08, 0.08),
            L * rand(0.92, 1.08),
            W,
            [(t, a + rand(-6, 6) * t) for t, a in th],
            [(0, 0.75), (0.25, 1), (0.6, 0.6), (1, 0.03)],
            r0=r0,
            z0=z0,
            drop=0,
            mat="Leaf",
            res=B.res((6, 9), (3, 5)),
            **{"cup": 0.5, "crease": 0.08, **kw},
        )
