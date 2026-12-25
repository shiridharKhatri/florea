"""Twenty-five flowers. Every recipe is written in units of roughly one head radius."""

from petals import *

ROSE = [(0, 0.30), (0.22, 0.62), (0.62, 1), (0.9, 0.95), (1, 0.70)]
ROUND = [(0, 0.26), (0.25, 0.60), (0.62, 1), (0.88, 0.94), (1, 0.66)]
STRAP = [(0, 0.45), (0.2, 0.82), (0.7, 1), (0.93, 0.86), (1, 0.6)]
OVATE = [(0, 0.34), (0.3, 0.86), (0.52, 1), (0.8, 0.64), (0.95, 0.22), (1, 0.03)]


def mix(a, b, t):
    return a + (b - a) * t


def stamens(B, n, r, h, reach, mat, tip, bead_r, lean=0.0, base=0.0, tall=None, wire=0.006):
    """Ring of filaments with anthers. r and h are ranges."""
    for i in range(n):
        a = i * G + rand(-0.2, 0.2)
        q, k = rand(*r), rand(*h)
        end = np.array([cos(a) * q, sin(a) * q, k])
        start = np.array([cos(a) * base, sin(a) * base, 0.02])
        tube(B, bend(start, end, (cos(a) * reach, sin(a) * reach, 0), B.res(5, 3)), wire, mat, B.res(5, 3))
        bead(B, end, bead_r, tall or bead_r * 1.7, tip, B.res(6, 4), (cos(a) * lean, sin(a) * lean, 1))


def disc(B, n, r, dome, size, mat, rim=None, z=0.0, tall=1.0, dark=0.0):
    """Phyllotactic disc of tiny florets on a domed base."""
    lathe(B, [(max(1e-4, r * k), z + dome * (1 - k * k) - size * 0.4) for k in np.linspace(0, 1, 7)], mat)
    for i in range(n):
        f = (i + 0.5) / n
        k = f**0.5
        a = i * G
        s = size * mix(0.62, 1.15, k)
        slope = 2 * dome * k / r
        bead(
            B,
            (cos(a) * r * k, sin(a) * r * k, z + dome * (1 - k * k)),
            s * 0.62,
            s * tall * rand(0.85, 1.2),
            rim if rim and f > rand(0.74, 0.86) else mat,
            B.res(5, 4),
            (cos(a) * slope, sin(a) * slope, 1),
            data=(rand(0, 1), k),
        )


def rose_calyx(B, r=0.2):
    lathe(B, [(0.05, -0.20), (r * 0.62, -0.15), (r * 0.8, -0.05), (r * 0.9, 0.03), (r * 0.6, 0.08)], "Leaf")
    sepals(B, 5, 0.62, 0.2, [(0, 10), (0.4, -18), (1, -55)], r0=r * 0.55, z0=0.0)


# ---------------------------------------------------------------- roses


def garden_rose(B, k=1.0, detail=1.0):
    """Old-fashioned rosette: a cup of round guard petals around a folded, quartered heart."""
    n = int(B.count(64, 40) * k)
    for i in range(n):
        f = (i + 0.5) / n
        petal(
            B,
            i * G + rand(-0.3, 0.3),
            mix(0.50, 0.86, f**0.8) * rand(0.94, 1.06),
            mix(0.30, 0.84, f) * rand(0.9, 1.1),
            [(0, mix(74, 34, f)), (0.3, mix(90, 74, f)), (0.72, mix(94, 86, f)), (1, mix(112, 78, f) + rand(-9, 9))],
            ROSE,
            r0=0.03 + 0.30 * f**0.8,
            z0=0.02,
            cup=mix(1.3, 0.98, f),
            drop=0.16,
            ruffle=0.018,
            roll=rand(-0.32, 0.32) * (1 - 0.55 * f),
            layer=f * 0.62,
            res=B.res((9, 11), (5, 5)),
            bud=closed(f * 0.7),
        )
    for j, (m, L, W, a, b, c) in enumerate(
        [(6, 1.04, 1.02, 40, 78, 88), (6, 1.16, 1.12, 32, 64, 66), (6, 1.22, 1.16, 20, 44, 26)]
    ):
        for i in range(m):
            petal(
                B,
                2 * pi * (i + j * 0.5) / m + rand(-0.12, 0.12),
                L * rand(0.95, 1.05),
                W * rand(0.94, 1.06),
                [(0, 6), (0.3, a + rand(-4, 4)), (0.7, b + rand(-6, 6)), (1, c + rand(-12, 12))],
                ROSE,
                r0=0.12,
                cup=[(0, 0.95), (0.55, 0.86 - 0.1 * j), (1, 0.52 - 0.1 * j)],
                curl=0.04 + 0.08 * j,
                ruffle=0.016,
                roll=0.13,
                drop=0.22,
                layer=0.7 + 0.1 * j,
                res=B.res((16, 16), (8, 8)),
                bud=closed(0.75 + 0.1 * j, 0.80),
            )
    rose_calyx(B)


def classic_rose(B, k=1.0):
    """Hybrid tea: a high spiral centre, broad outer petals with rolled-back margins."""
    n = int(B.count(36, 27) * k)
    for i in range(n):
        f = (i + 0.35) / n
        g = f**1.5
        petal(
            B,
            i * G + rand(-0.12, 0.12),
            mix(0.98, 1.16, f) * rand(0.96, 1.04),
            mix(0.44, 1.26, f**0.8) * rand(0.95, 1.05),
            [
                (0, mix(80, 4, f**0.8)),
                (0.28, mix(87, 40, g) + rand(-3, 3)),
                (0.7, mix(91, 54, g) + rand(-4, 4)),
                (1, mix(99, -26, f**1.7) + rand(-9, 9)),
            ],
            ROSE,
            r0=0.025 + 0.13 * f,
            cup=[(0, 1.05), (0.6, mix(1.12, 0.8, f)), (1, mix(1.1, 0.42, f))],
            curl=0.36 * g,
            cp=2.6,
            notch=-0.05 * f,
            nw=0.3,
            drop=0.24,
            roll=0.16,
            ruffle=0.008,
            layer=f,
            res=B.res((15, 17), (8, 8)),
            bud=closed(f, 0.84, 34),
        )
    rose_calyx(B)


def spray_rose(B):
    """Several small rosettes and two buds branching from one stem."""
    heads = [(0.0, 0.04, 0.62, 0.40), (0.62, 0.5, 0.40, 0.36), (2.4, 0.56, 0.34, 0.37), (4.1, 0.54, 0.44, 0.35), (5.3, 0.62, 0.12, 0.30)]
    fork = np.array([0, 0, -0.62])
    for a, r, z, s in heads:
        c = np.array([cos(a) * r, sin(a) * r, z])
        ax = np.array([cos(a) * r * 1.0, sin(a) * r * 1.0, 0.75])
        ax /= np.linalg.norm(ax)
        tube(B, bend(fork, c - ax * 0.03, (cos(a) * 0.05, sin(a) * 0.05, -0.04), 8), 0.026, "Stem", taper=0.02)
        with B.at(c, ax, a * 3, s):
            garden_rose(B, 0.52)
    for a, r, z in [(1.5, 0.66, 0.66), (3.3, 0.72, 0.14)]:
        c = np.array([cos(a) * r, sin(a) * r, z])
        tube(B, bend(fork, c, (0, 0, -0.06), 8), 0.02, "Stem", taper=0.014)
        with B.at(c, (cos(a) * 0.5, sin(a) * 0.5, 1), 0, 0.15):
            for i in range(9):
                f = i / 8
                petal(B, i * G, 1.15, 0.9, closed(f)["th"], ROSE, r0=0.04 + 0.14 * f, cup=1.04, res=B.res((7, 8), (4, 5)), layer=f)
            sepals(B, 5, 0.95, 0.34, [(0, 40), (0.5, 72), (1, 66)], r0=0.2)
    for i in range(5):
        a = i * G + 0.8
        leaf(B, (0, 0, -0.62 + 0.03 * i), a, 0.52, 0.24, [(0, 34), (1, -8)], petiole=0.12)


# ---------------------------------------------------------------- cups


def tulip(B):
    for w in (0, 1):
        for i in range(3):
            petal(
                B,
                2 * pi * i / 3 + w * pi / 3 + rand(-0.05, 0.05),
                (1.74 + 0.05 * w) * rand(0.98, 1.03),
                1.18 + 0.30 * w,
                # The inner three leave the stem more steeply, so they nest inside the outer three.
                [(0, -4), (0.07 + 0.03 * w, 34 - 8 * w), (0.2 + 0.05 * w, 72 - 6 * w), (0.5, 87 - w), (0.8, 99 - 3 * w), (1, 100 - 10 * w + rand(-4, 4))],
                [(0, 0.42), (0.18, 0.82), (0.45, 1), (0.75, 0.88), (0.93, 0.6), (1, 0.36)],
                r0=0.10,
                cup=[(0, 0.8), (0.4, 0.94), (1, 0.74)],
                crease=0.07,
                drop=0.12,
                notch=-0.03,
                nw=0.14,
                ruffle=0.006,
                roll=0.09,
                curl=0.05,
                layer=0.35 + 0.5 * w,
                res=B.res((20, 26), (10, 12)),
                bud=dict(th=[(0, 4), (0.07 + 0.03 * w, 44 - 6 * w), (0.2 + 0.05 * w, 78 - 4 * w), (0.5, 91), (0.8, 101), (1, 104)], cup=1.03, L=0.94, W=0.96, roll=1),
            )
    lathe(B, [(0.07, 0.04), (0.10, 0.3), (0.09, 0.6), (0.14, 0.7), (0.05, 0.76)], "Style", 9, 0.12)
    for i in range(6):
        a = i * pi / 3
        tube(B, bend((cos(a) * 0.09, sin(a) * 0.09, 0.05), (cos(a) * 0.23, sin(a) * 0.23, 0.42), n=3), 0.02, "Style")
        bead(B, (cos(a) * 0.25, sin(a) * 0.25, 0.56), 0.035, 0.17, "Ink", None, (cos(a) * 0.2, sin(a) * 0.2, 1))


def peony(B):
    """Broad cupped guards, a loose crown of notched inner petals, gold stamens beneath."""
    stamens(B, B.count(110, 46), (0.05, 0.30), (0.34, 0.54), 0.02, "Pollen", "Pollen", 0.017, 0.2, 0.06, 0.036, 0.0045)
    for i in range(4):
        a = i * pi / 2 + 0.3
        bead(B, (cos(a) * 0.05, sin(a) * 0.05, 0.22), 0.045, 0.18, "Style", 7)
    n = B.count(50, 32)
    for i in range(n):
        f = (i + 0.5) / n
        petal(
            B,
            i * G + rand(-0.3, 0.3),
            mix(0.60, 0.98, f) * rand(0.88, 1.08),
            mix(0.44, 0.86, f) * rand(0.86, 1.14),
            [(0, 22), (0.28, mix(74, 58, f)), (0.65, mix(94, 82, f) + rand(-6, 6)), (1, mix(118, 84, f) + rand(-18, 18))],
            ROUND,
            r0=0.17 + 0.16 * f,
            z0=0.03,
            cup=mix(1.15, 0.9, f) * rand(0.85, 1.1),
            notch=rand(0.02, 0.13),
            nw=rand(0.12, 0.3),
            teeth=0.05,
            tn=5,
            ruffle=0.030,
            rf=2.1,
            roll=rand(-0.25, 0.3),
            drop=0.16,
            layer=0.08 + 0.5 * f,
            res=B.res((14, 14), (7, 6)),
            bud=closed(f * 0.6),
        )
    for j, (m, L, W, a, b, c) in enumerate(
        [(7, 1.10, 1.06, 42, 76, 90), (8, 1.22, 1.14, 30, 58, 64), (8, 1.28, 1.16, 16, 34, 26)]
    ):
        for i in range(m):
            petal(
                B,
                2 * pi * (i + j * 0.5) / m + rand(-0.12, 0.12),
                L * rand(0.94, 1.06),
                W * rand(0.92, 1.08),
                [(0, 2), (0.3, a + rand(-5, 5)), (0.68, b + rand(-8, 8)), (1, c + rand(-14, 14))],
                ROUND,
                r0=0.13,
                cup=[(0, 0.95), (0.55, 0.88 - 0.08 * j), (1, 0.6 - 0.1 * j)],
                notch=rand(0.0, 0.08),
                nw=rand(0.12, 0.25),
                teeth=0.022,
                tn=7,
                ruffle=0.022,
                rf=2.0,
                roll=0.13,
                drop=0.2,
                layer=0.66 + 0.12 * j,
                res=B.res((20, 18), (9, 8)),
                bud=closed(0.72 + 0.12 * j, 0.78),
            )
    lathe(B, [(0.05, -0.12), (0.16, -0.07), (0.2, 0.02), (0.1, 0.05)], "Leaf")
    sepals(B, 5, 0.46, 0.34, [(0, 4), (0.5, 16), (1, 30)], r0=0.1, z0=-0.03)


def ranunculus(B):
    """Paper-thin shells packed concentrically around a green eye."""
    n = B.count(96, 58)
    for i in range(n):
        f = (i + 0.5) / n
        rs = 0.07 + 0.80 * f**0.86
        arc = mix(146, 100, f**0.7) - (24 * max(0, f - 0.8) / 0.2)
        top = 0.94 + 0.10 * sin(pi * min(1, f * 1.15)) - 0.30 * f**5
        start = 10
        ang = np.radians(np.linspace(start, arc, 40))
        rise = rs * (cos(np.radians(start)) - cos(np.radians(arc)))
        petal(
            B,
            i * G + rand(-0.15, 0.15),
            rs * np.radians(arc - start) * rand(0.97, 1.03),
            mix(1.9, 1.42, f) * rs * rand(0.94, 1.08),
            [(0, start), (1, arc + rand(-4, 4))],
            [(0, 0.35), (0.3, 0.74), (0.65, 1), (0.9, 0.93), (1, 0.7)],
            r0=0.015,
            z0=top - rise,
            cup=[(0, 1), (0.7, 1.0), (1, 0.96)],
            drop=0.14,
            ruffle=0.006 + 0.01 * f,
            roll=0.07,
            layer=f,
            res=B.res((14, 13), (7, 7)),
            bud=dict(th=[(0, start), (1, min(152, arc + 26))], cup=1.0, L=0.9, W=1.05),
        )
    disc(B, B.count(26, 12), 0.09, 0.05, 0.028, "Style", z=0.82)
    sepals(B, 5, 0.5, 0.34, [(0, 0), (0.5, 24), (1, 20)], r0=0.05, z0=-0.02)


def calla(B):
    """One continuous spathe, overlapping at the front and drawn to a curled tip."""
    nu, nv = B.res((72, 34), (34, 16))
    U, T = np.meshgrid(np.linspace(-1, 1, nu + 1), np.linspace(0, 1, nv + 1))

    def spathe(flare, wide, overlap):
        a = U * pi * overlap
        back = np.clip((1 + np.cos(a)) / 2, 0, 1)
        length = 1.32 + 1.02 * back**1.6 + 0.24 * np.exp(-((U / 0.09) ** 2))
        d = np.linspace(0, 1, 60)
        out = np.zeros(U.shape + (3,))
        for i in range(nu + 1):
            b = back[0, i]
            th = curve([(0, 84), (0.4, 80 - 6 * flare), (0.68, 66 - 22 * flare), (0.88, 46 - 34 * flare * (0.8 + 0.4 * b)), (1, 34 - 78 * flare * (0.6 + 0.5 * b))])
            t = np.radians(th(d))
            run = lambda q: np.concatenate([[0], np.cumsum((q[1:] + q[:-1]) / 2 * d[1])])
            r = 0.10 + run(np.cos(t)) * length[0, i] * wide
            z = run(np.sin(t)) * length[0, i]
            rr = np.interp(T[:, i], d, r) + 0.035 * (U[0, i] + 1) * T[:, i] ** 0.6
            ang = a[0, i] + pi / 2
            out[:, i] = np.column_stack([rr * cos(ang), rr * sin(ang), np.interp(T[:, i], d, z)])
        out[..., 2] += 0.018 * np.sin(U * 9 + 1) * T**4
        return out

    uv = np.stack([(U + 1) / 2, T], -1)
    B.grid(spathe(1.0, 1.0, 1.13)[:, ::-1], "Petal", spathe(-0.12, 0.42, 1.55)[:, ::-1], uv, (0.5, 0.9))
    pts = bend((0, 0, 0.05), (0.02, 0.05, 1.22), (0, 0.03, 0), 12)
    tube(B, pts, [0.075] * 9 + [0.07, 0.058, 0.036, 0.004], "Pollen", B.res(14, 8))
    if B.high:
        for i in range(260):
            z = 0.12 + 1.02 * i / 260
            a = i * G
            bead(B, (cos(a) * 0.074 + 0.018 * z, sin(a) * 0.074 + 0.045 * z + 0.02 * sin(z * 2), z), 0.014, 0.014, "Pollen", 4)


# ---------------------------------------------------------------- stars and discs


def sunflower(B):
    m = B.count(21, 17)
    for j in (1, 0):
        for i in range(m):
            droop = rand(-22, 12)
            petal(
                B,
                2 * pi * (i + 0.5 * j) / m + rand(-0.07, 0.07),
                (0.70 - 0.05 * j) * rand(0.9, 1.08),
                0.245 * rand(0.86, 1.12),
                [(0, 30 + 12 * j), (0.35, 10 + 14 * j), (1, droop + 10 * j)],
                [(0, 0.5), (0.3, 0.95), (0.5, 1), (0.8, 0.66), (0.95, 0.24), (1, 0.05)],
                r0=0.37,
                z0=0.02 + 0.03 * j,
                cup=0,
                kap=[(0, 5), (1, 2.5 + rand(-2, 3))],
                crease=0.10,
                drop=0,
                ruffle=0.012,
                rf=2,
                twist=rand(-0.4, 0.4),
                skew=rand(-0.06, 0.06),
                layer=0.8 - 0.3 * j,
                res=B.res((8, 16), (4, 7)),
                bud=dict(th=[(0, 80), (0.4, 104), (1, 122)], r0=0.95),
            )
    disc(B, B.count(640, 190), 0.43, 0.085, 0.024 if B.high else 0.038, "Disc", "Pollen", 0.05, 1.5)
    lathe(B, [(0.06, -0.14), (0.28, -0.08), (0.42, 0.0), (0.40, 0.05)], "Leaf")
    for j in range(2):
        sepals(B, 14, 0.36, 0.15, [(0, -4), (0.5, 8), (1, 28)], r0=0.32, z0=-0.03 - 0.03 * j, spin=0.2 * j)


def daisy(B):
    m = B.count(23, 19)
    for j in (1, 0):
        for i in range(m if not j else m - 7):
            petal(
                B,
                2 * pi * (i + 0.4 * j) / (m if not j else m - 7) + rand(-0.06, 0.06),
                0.75 * rand(0.92, 1.05),
                0.185 * rand(0.9, 1.1),
                [(0, 22 + 12 * j), (0.35, 6 + 10 * j), (1, -9 + 12 * j + rand(-9, 9))],
                STRAP,
                r0=0.25,
                z0=0.01 + 0.02 * j,
                cup=0,
                kap=3,
                crease=0.09,
                drop=0.12,
                teeth=0.03,
                tn=3,
                twist=rand(-0.16, 0.16),
                layer=0.8 - 0.25 * j,
                res=B.res((6, 12), (4, 6)),
                bud=dict(th=[(0, 74), (0.5, 98), (1, 116)], r0=0.9),
            )
    disc(B, B.count(240, 90), 0.27, 0.10, 0.026 if B.high else 0.036, "Pollen", z=0.04, tall=1.2)
    lathe(B, [(0.05, -0.1), (0.2, -0.06), (0.28, 0.02)], "Leaf")


def gerbera(B):
    for j, (m, L, W, a, b) in enumerate([(27, 0.86, 0.165, 10, -6), (25, 0.76, 0.155, 18, 5), (26, 0.38, 0.09, 40, 26)]):
        m = B.count(m, int(m * 0.82))
        for i in range(m):
            petal(
                B,
                2 * pi * (i + 0.5 * (j % 2)) / m + rand(-0.05, 0.05),
                L * rand(0.93, 1.05),
                W * rand(0.92, 1.08),
                [(0, a + 14), (0.35, a), (1, b + rand(-9, 9))],
                STRAP,
                r0=0.17 - 0.01 * j,
                z0=0.02 + 0.03 * j,
                cup=0,
                kap=4.5,
                crease=0.12,
                drop=0.16,
                teeth=0.03,
                tn=3,
                twist=rand(-0.18, 0.18),
                layer=0.9 - 0.32 * j,
                res=B.res((6, 13), (3, 6)),
                bud=dict(th=[(0, 76), (0.5, 96), (1, 112)], r0=0.9),
            )
    for i in range(B.count(60, 26)):
        a, q = i * G, rand(0.10, 0.19)
        petal(B, a, rand(0.10, 0.17), 0.035, [(0, 72), (1, 50)], STRAP, r0=q, z0=0.06, kap=20, res=(2, 3), layer=0.1)
    disc(B, B.count(150, 60), 0.13, 0.03, 0.018, "Disc", "Pollen", 0.07, 1.6)
    lathe(B, [(0.05, -0.12), (0.15, -0.07), (0.2, 0.02)], "Leaf")


def cosmos(B):
    for i in range(8):
        petal(
            B,
            2 * pi * i / 8 + rand(-0.05, 0.05),
            0.90 * rand(0.95, 1.05),
            0.72 * rand(0.94, 1.06),
            [(0, 20 + 5 * (i % 2)), (0.4, 9), (1, -7 + rand(-8, 8))],
            [(0, 0.18), (0.3, 0.52), (0.7, 0.95), (0.9, 1), (1, 0.84)],
            r0=0.09,
            z0=0.012 * (i % 2),
            cup=0,
            kap=0.7,
            crease=0.05,
            drop=0.10,
            teeth=0.075,
            tn=3,
            ruffle=0.018,
            rf=2.6,
            roll=0.07,
            layer=0.8,
            res=B.res((18, 16), (9, 8)),
            bud=dict(th=[(0, 66), (0.4, 92), (1, 106)], cup=1.0),
        )
    disc(B, B.count(90, 40), 0.135, 0.05, 0.026, "Pollen", z=0.03, tall=1.7)
    sepals(B, 8, 0.26, 0.09, [(0, 0), (1, -12)], r0=0.04, z0=-0.02)


def anemone(B):
    for j in (1, 0):
        m = 5 + (not j)
        for i in range(m):
            petal(
                B,
                2 * pi * (i + 0.5 * j) / m + rand(-0.09, 0.09),
                (1.0 - 0.07 * j) * rand(0.95, 1.05),
                (0.92 - 0.06 * j) * rand(0.94, 1.06),
                [(0, 14 + 14 * j), (0.4, 24 + 10 * j), (0.8, 14 + 14 * j), (1, 4 + 18 * j + rand(-9, 9))],
                ROUND,
                r0=0.06,
                z0=0.02 * j,
                cup=[(0, 0.6), (1, 0.38)],
                ruffle=0.016,
                roll=0.10,
                drop=0.2,
                layer=0.85 - 0.3 * j,
                res=B.res((18, 18), (9, 9)),
                bud=closed(0.8, 0.84),
            )
    disc(B, B.count(110, 44), 0.12, 0.09, 0.02, "Ink", z=0.07, tall=1.2)
    stamens(B, B.count(84, 40), (0.19, 0.33), (0.10, 0.20), 0.0, "Ink", "Ink", 0.017, 0.4, 0.09, 0.03)
    for i in range(3):
        for k in range(5):
            leaf(B, (0, 0, -0.26), 2 * pi * i / 3 + (k - 2) * 0.26, 0.62 - 0.06 * abs(k - 2), 0.12, [(0, 24), (1, 0)], ruffle=0.03)


def poppy(B):
    for j in (1, 0):
        for i in range(3):
            petal(
                B,
                2 * pi * (i + 0.5 * j) / 3 + rand(-0.1, 0.1),
                (1.04 - 0.06 * j) * rand(0.96, 1.05),
                1.42 * rand(0.95, 1.05),
                [(0, 14), (0.35, 40 + 9 * j), (0.75, 34 + 12 * j), (1, 10 + 20 * j + rand(-9, 9))],
                [(0, 0.16), (0.25, 0.55), (0.65, 0.98), (0.88, 1), (1, 0.78)],
                r0=0.05,
                z0=0.015 * j,
                cup=[(0, 0.95), (0.6, 0.82), (1, 0.6)],
                ruffle=0.030,
                rf=3.6,
                teeth=0.02,
                tn=11,
                drop=0.17,
                roll=0.08,
                layer=0.85 - 0.3 * j,
                res=B.res((30, 24), (13, 11)),
                mask=lambda S, T: 1 - np.clip((T - 0.16) / 0.13, 0, 1),
                bud=closed(0.7, 0.8),
            )
    lathe(B, [(0.04, 0.02), (0.10, 0.09), (0.12, 0.17), (0.10, 0.23), (0.135, 0.245), (0.02, 0.27)], "Style", 14, 0.03)
    stamens(B, B.count(130, 56), (0.17, 0.31), (0.15, 0.29), 0.01, "Ink", "Ink", 0.014, 0.3, 0.09, 0.03, 0.0045)


def lotus(B):
    for j, (m, L, a, b, c) in enumerate([(5, 0.94, 52, 72, 86), (7, 1.08, 36, 58, 70), (8, 1.18, 18, 40, 48), (7, 1.16, 2, 18, 16)]):
        for i in range(m):
            petal(
                B,
                2 * pi * (i + 0.5 * j) / m + rand(-0.09, 0.09),
                L * rand(0.95, 1.05),
                0.66 * rand(0.93, 1.07),
                [(0, a - 10), (0.4, a + rand(-4, 4)), (0.75, b + rand(-4, 4)), (1, c + rand(-7, 7))],
                [(0, 0.28), (0.22, 0.7), (0.52, 1), (0.8, 0.74), (0.95, 0.28), (1, 0.05)],
                r0=0.15,
                z0=0.05 - 0.02 * j,
                cup=0,
                kap=[(0, 3.4), (0.6, 2.5), (1, 2.6)],
                crease=0.04,
                drop=0,
                ruffle=0.007,
                roll=0.06,
                layer=0.3 + 0.2 * j,
                res=B.res((14, 20), (7, 9)),
                bud=dict(th=[(0, 40 - 8 * j), (0.4, 84), (0.75, 98), (1, 104)], cup=0.95, L=0.95),
            )
    lathe(B, [(0.08, 0.0), (0.13, 0.12), (0.19, 0.26), (0.185, 0.285), (0.001, 0.28)], "Style", B.res(28, 14))
    for i in range(17):
        k = ((i + 0.5) / 17) ** 0.5 * 0.155
        bead(B, (cos(i * G) * k, sin(i * G) * k, 0.285), 0.014, 0.012, "Pollen")
    stamens(B, B.count(120, 52), (0.24, 0.36), (0.16, 0.28), 0.03, "Pollen", "Pollen", 0.013, 0.5, 0.12, 0.045, 0.006)


def lily(B):
    """Six recurved tepals, raised freckles and swinging russet anthers."""
    for w in (1, 0):
        for i in range(3):
            P = petal(
                B,
                2 * pi * i / 3 + w * pi / 3 + rand(-0.05, 0.05),
                1.36 * rand(0.97, 1.03),
                0.46 if w else 0.66,
                [(0, 70), (0.22, 50 - 6 * w), (0.48, 18 - 4 * w), (0.78, -20 + rand(-6, 6)), (1, -66 + rand(-12, 12))],
                [(0, 0.32), (0.25, 0.76), (0.48, 1), (0.74, 0.78), (0.93, 0.28), (1, 0.03)],
                r0=0.05,
                z0=-0.01 * w,
                cup=0,
                kap=[(0, 5.0), (0.4, 1.8), (1, 1.0)],
                crease=0.16,
                drop=0,
                ruffle=0.026,
                rf=4.0,
                layer=0.8 - 0.3 * w,
                res=B.res((18, 30), (9, 13)),
                bud=dict(th=[(0, 74), (0.22, 84), (0.6, 94), (1, 102)], cup=1.0, kap=None, W=0.95),
            )
            nv, nu = P.shape[0] - 1, P.shape[1] - 1
            for _ in range(B.count(34, 14)):
                t, s = rand(0.16, 0.58), rand(-0.62, 0.62)
                a, b = t * nv, (s + 1) / 2 * nu
                j, k = int(a), int(b)
                p = P[j, k] * (1 - (a - j)) * (1 - (b - k)) + P[j + 1, k] * (a - j) * (1 - (b - k)) + P[j, k + 1] * (1 - (a - j)) * (b - k) + P[j + 1, k + 1] * (a - j) * (b - k)
                bead(B, p, 0.0095 * rand(0.7, 1.4), 0.007, "Lip", 5)
    for i in range(6):
        a = i * pi / 3 + 0.26
        end = np.array([cos(a) * 0.46, sin(a) * 0.46, 0.80 + rand(-0.05, 0.05)])
        tube(B, bend((cos(a) * 0.03, sin(a) * 0.03, 0.05), end, (-cos(a) * 0.07, -sin(a) * 0.07, 0.06), 9), 0.013, "Style", taper=0.008)
        bead(B, end, 0.030, 0.105, "Anther", 8, (-sin(a) + 0.3 * cos(a), cos(a) + 0.3 * sin(a), 0.35))
    tube(B, bend((0, 0, 0.05), (0.10, -0.12, 0.98), (-0.03, 0.03, 0), 9), 0.02, "Style")
    bead(B, (0.10, -0.12, 0.99), 0.045, 0.028, "Style", 9)


def iris(B):
    for i in range(3):
        a = 2 * pi * i / 3
        P = petal(
            B, a, 1.42 * rand(0.97, 1.03), 0.94,
            [(0, 40), (0.25, 26), (0.5, -22), (0.8, -70), (1, -84 + rand(-8, 8))],
            [(0, 0.22), (0.25, 0.4), (0.6, 0.96), (0.85, 1), (1, 0.74)],
            r0=0.06, cup=0, kap=[(0, 5), (0.45, -0.4), (1, -1.2)], ruffle=0.034, rf=3.2, drop=0.18, crease=0.05, layer=0.8,
            res=B.res((20, 26), (10, 12)), mask=lambda S, T: np.exp(-((S / 0.30) ** 2)) * np.clip(1 - np.abs(T - 0.34) / 0.22, 0, 1),
            bud=dict(th=[(0, 70), (0.5, 90), (1, 104)], cup=1.0, W=0.9),
        )
        mid = P.shape[1] // 2
        for k in range(B.count(46, 18)):
            t = 0.12 + 0.34 * k / B.count(46, 18)
            p = P[int(t * (P.shape[0] - 1)), mid] + np.array([-sin(a), cos(a), 0]) * rand(-0.03, 0.03)
            tube(B, [p, p + np.array([cos(a) * 0.02, sin(a) * 0.02, rand(0.05, 0.085)])], 0.008, "Pollen", 3, taper=0.004)
        petal(
            B, a + pi / 3, 1.32 * rand(0.97, 1.03), 0.94,
            [(0, 54), (0.25, 62), (0.6, 91), (0.85, 110), (1, 122 + rand(-6, 6))],
            [(0, 0.18), (0.25, 0.42), (0.62, 1), (0.88, 0.9), (1, 0.6)],
            r0=0.05, cup=[(0, 0.6), (0.5, 0.94), (1, 0.8)], ruffle=0.014, rf=3, drop=0.18, crease=0.06, roll=0.11, layer=0.4,
            res=B.res((18, 22), (9, 10)), bud=dict(th=[(0, 80), (0.5, 92), (1, 106)], cup=1.0, W=0.85),
        )
        petal(
            B, a, 0.66, 0.30, [(0, 56), (0.5, 26), (0.85, 26), (1, 78)], STRAP, r0=0.04, z0=0.07, cup=0, kap=5, notch=0.14, nw=0.25,
            ruffle=0.02, drop=0.1, layer=0.55, res=B.res((8, 12), (4, 6)),
        )
    lathe(B, [(0.045, -0.44), (0.09, -0.3), (0.10, -0.1), (0.07, 0.04)], "Leaf", 9)
    for k in (0, 1):
        petal(B, k * pi + 0.5, 0.62, 0.4, [(0, 84), (1, 80)], OVATE, r0=0.07, z0=-0.52, cup=1.0, drop=0, mat="Leaf", res=B.res((8, 9), (4, 5)))


def orchid(B):
    """Moth orchid seen from the front: three sepals, two broad petals, a lobed lip."""
    for az, L, W, z in [(pi / 2, 0.98, 0.66, -0.02), (pi * 1.18, 0.98, 0.64, -0.02), (pi * 1.82, 0.98, 0.64, -0.02), (0.20, 1.04, 1.22, 0.02), (pi - 0.20, 1.04, 1.22, 0.02)]:
        big = W > 1
        petal(
            B, az, L, W, [(0, 26), (0.3, 14), (0.7, 2), (1, -16 + rand(-6, 6))],
            [(0, 0.16), (0.2, 0.6), (0.5, 1), (0.8, 0.88), (1, 0.42)] if big else [(0, 0.3), (0.25, 0.75), (0.55, 1), (0.85, 0.76), (1, 0.36)],
            r0=0.05, z0=z, cup=0, kap=[(0, 1.6), (1, 0.5)], ruffle=0.010, drop=0.16, crease=0.05, roll=0.0, layer=0.9 if big else 0.6,
            res=B.res((18, 18), (9, 9)), bud=dict(th=[(0, 70), (0.4, 92), (1, 112)], cup=1.0, W=0.8),
        )
    for sgn in (-1, 1):
        petal(B, -pi / 2 + sgn * 0.95, 0.36, 0.30, [(0, 40), (0.5, 72), (1, 108)], ROUND, r0=0.06, z0=0.04, cup=0, kap=3.4, drop=0.2, mat="Lip", res=B.res((9, 10), (5, 5)))
    petal(
        B, -pi / 2, 0.46, 0.34, [(0, 30), (0.4, 6), (1, 34)], [(0, 0.35), (0.35, 0.6), (0.62, 1), (0.85, 0.5), (1, 0.16)],
        r0=0.06, z0=0.02, cup=0, kap=2.4, notch=0.1, nw=0.3, drop=0.05, mat="Lip", res=B.res((10, 12), (5, 6)),
    )
    for sgn in (-1, 1):
        tube(B, bend((sgn * 0.03, -0.46, 0.17), (sgn * 0.13, -0.50, 0.30), (sgn * 0.05, -0.03, 0.02), 6), 0.010, "Lip", 5, taper=0.003)
    bead(B, (0, -0.12, 0.10), 0.05, 0.05, "Pollen", 9)
    bead(B, (0, 0.0, 0.13), 0.062, 0.13, "Pale", 10, (0, -0.45, 1))
    bead(B, (0, -0.055, 0.235), 0.040, 0.026, "Pale", 9)


# ---------------------------------------------------------------- dense heads


def carnation(B):
    n = B.count(46, 34)
    for i in range(n):
        f = (i + 0.4) / n
        petal(
            B,
            i * G + rand(-0.25, 0.25),
            mix(0.74, 1.10, f) * rand(0.94, 1.05),
            mix(0.62, 1.02, f) * rand(0.9, 1.1),
            [(0, 86), (0.35, mix(88, 62, f)), (0.7, mix(90, 22, f**1.1)), (1, mix(98, -22, f**1.1) + rand(-12, 12))],
            [(0, 0.10), (0.3, 0.24), (0.62, 0.68), (0.88, 0.98), (1, 1)],
            r0=0.02 + 0.09 * f,
            cup=0,
            kap=[(0, 6), (0.5, 2.2), (1, 0.5)],
            drop=0.17,
            teeth=0.050,
            tn=17,
            ruffle=mix(0.074, 0.060, f),
            rf=3.1,
            roll=rand(-0.2, 0.25),
            layer=f,
            res=B.res((34, 13), (15, 7)),
            bud=closed(f * 0.7, 0.84, 20),
        )
    lathe(B, [(0.06, -0.40), (0.115, -0.36), (0.135, -0.18), (0.15, 0.02), (0.185, 0.16)], "Leaf", B.res(20, 10))
    sepals(B, 5, 0.16, 0.18, [(0, 66), (1, 44)], r0=0.165, z0=0.12)


def chrysanthemum(B):
    n = B.count(190, 118)
    for i in range(n):
        f = (i + 0.5) / n
        g = f**0.8
        petal(
            B,
            i * G + rand(-0.05, 0.05),
            mix(0.24, 0.84, g) * rand(0.94, 1.06),
            mix(0.12, 0.20, g),
            [(0, mix(86, -10, g)), (0.4, mix(96, 6, g)), (0.8, mix(122, 24, g)), (1, mix(150, 46, g) + rand(-9, 9))],
            [(0, 0.5), (0.25, 0.8), (0.7, 1), (0.93, 0.82), (1, 0.5)],
            r0=0.30 * f**0.6,
            z0=0.34 * (1 - f**1.3),
            cup=0,
            kap=mix(13, 7, g),
            drop=0.16,
            layer=f,
            res=B.res((5, 9), (3, 5)),
            bud=dict(th=[(0, mix(86, 14, g)), (0.4, mix(96, 66, g)), (1, mix(140, 118, g))], L=0.92),
        )
    lathe(B, [(0.05, -0.14), (0.2, -0.09), (0.32, 0.02), (0.2, 0.12)], "Leaf")
    sepals(B, 10, 0.24, 0.13, [(0, 0), (1, 12)], r0=0.22, z0=-0.04)


def dahlia(B):
    n = B.count(126, 88)
    for i in range(n):
        f = (i + 0.5) / n
        g = f**0.72
        w = mix(0.10, 0.36, g)
        petal(
            B,
            i * G,
            mix(0.17, 0.80, g) * rand(0.97, 1.03),
            w,
            [(0, mix(84, -20, g)), (0.35, mix(92, -2, g)), (0.8, mix(112, 12, g)), (1, mix(128, 4, g) + rand(-5, 5))],
            [(0, 0.5), (0.3, 0.84), (0.58, 1), (0.82, 0.72), (0.95, 0.28), (1, 0.05)],
            r0=0.27 * f**0.6,
            z0=0.36 * (1 - f**1.2),
            cup=0,
            kap=[(0, 3.0 / w), (0.45, 1.8 / w), (1, 1.1 / w)],
            crease=0.05,
            drop=0,
            layer=f,
            res=B.res((9, 11), (5, 6)),
            bud=dict(th=[(0, mix(84, 10, g)), (0.4, mix(94, 70, g)), (1, mix(128, 116, g))], L=0.92),
        )
    lathe(B, [(0.05, -0.14), (0.18, -0.10), (0.30, 0.0), (0.2, 0.12)], "Leaf")
    sepals(B, 8, 0.30, 0.2, [(0, -20), (1, -30)], r0=0.2, z0=-0.05)


def marigold(B):
    n = B.count(118, 78)
    for i in range(n):
        f = (i + 0.5) / n
        g = f**0.85
        petal(
            B,
            i * G + rand(-0.2, 0.2),
            mix(0.44, 0.78, g) * rand(0.92, 1.08),
            mix(0.30, 0.52, g) * rand(0.9, 1.12),
            [(0, mix(88, 8, g)), (0.4, mix(90, 18, g)), (0.8, mix(94, 4, g)), (1, mix(104, -34, g) + rand(-14, 14))],
            [(0, 0.22), (0.35, 0.5), (0.75, 0.96), (0.92, 1), (1, 0.8)],
            r0=0.20 * f**0.6,
            z0=0.42 * (1 - f**1.4),
            cup=0,
            kap=[(0, 7), (0.6, 3), (1, 0.8)],
            drop=0.16,
            teeth=0.03,
            tn=5,
            ruffle=0.058,
            rf=2.6,
            roll=rand(-0.25, 0.25),
            layer=f,
            res=B.res((12, 9), (6, 5)),
            bud=dict(th=[(0, mix(88, 30, g)), (0.4, mix(92, 74, g)), (1, mix(104, 96, g))], L=0.9),
        )
    lathe(B, [(0.08, -0.55), (0.14, -0.48), (0.17, -0.2), (0.21, 0.04)], "Leaf")


def hydrangea(B):
    n = B.count(104, 70)
    for i in range(n):
        f = (i + 0.5) / n
        c = 1 - 1.12 * f
        s = (1 - c * c) ** 0.5
        a = i * G
        d = np.array([cos(a) * s, sin(a) * s, c])
        pos = d * np.array([0.80, 0.80, 0.62]) * rand(0.90, 1.07) + np.array([0, 0, 0.12])
        if i % 2 == 0:
            tube(B, bend((0, 0, -0.42), pos * 0.985, (0, 0, -0.06), 4), 0.011, "Stem", 4)
        shade = rand(0, 1)
        with B.at(pos, d + np.array([rand(-0.36, 0.36), rand(-0.36, 0.36), 0.14]), rand(0, 6.3), rand(0.82, 1.16)):
            for k in range(4):
                petal(
                    B, k * pi / 2 + rand(-0.07, 0.07), 0.178, 0.198 * rand(0.92, 1.08),
                    [(0, 24 - 14 * (k % 2)), (0.5, 8), (1, -14 + rand(-12, 12))],
                    [(0, 0.2), (0.3, 0.7), (0.62, 1), (0.88, 0.8), (1, 0.42)],
                    r0=0.006, z0=0.003 * (k % 2), cup=0, kap=2.4, drop=0.14, notch=-0.03, crease=0.05, ruffle=0.02,
                    rnd=shade, layer=0.4 + 0.6 * f, res=B.res((6, 7), (4, 4)),
                )
            bead(B, (0, 0, 0.012), 0.015, 0.016, "Pale", 6)


# ---------------------------------------------------------------- sprays


def lavender(B):
    for s, (x, y, h, lean) in enumerate([(0, 0, 3.9, 0.05), (0.42, 0.2, 3.1, 0.24), (-0.36, 0.3, 3.4, -0.2), (0.1, -0.42, 2.9, 0.1)]):
        line = bend((x * 0.1, y * 0.1, -2.6), (x * 1.5 + lean, y * 1.5, h - 1.0), (x * 0.3, y * 0.3, 0), 16)
        tube(B, line, 0.034, "Stem", taper=0.02)
        whorls = 12
        for j in range(whorls):
            q = 0.46 + 0.54 * (j / (whorls - 1)) ** 0.92
            c = line[min(16, int(q * 16))] * (1 - (q * 16) % 1) + line[min(16, int(q * 16) + 1)] * ((q * 16) % 1)
            m = 8 if j < whorls - 2 else 5
            size = mix(1.0, 0.62, j / whorls)
            for i in range(m):
                a = 2 * pi * i / m + j * 0.5
                d = np.array([cos(a) * 0.72, sin(a) * 0.72, 0.8])
                p = c + d * 0.14 * size
                bead(B, p, 0.072 * size, 0.150 * size, "Petal", B.res(6, 4), d, (rand(0, 1), 0.12))
                if j < whorls - 1 and (i + j) % 2 == 0:
                    with B.at(c + d * 0.26 * size, d, rand(0, 6), size):
                        for k in range(5):
                            petal(B, k * 2 * pi / 5, 0.15, 0.12, [(0, 45), (1, -10)], ROUND, r0=0.01, kap=4, res=B.res((3, 3), (2, 2)), layer=0.95)
    for i in range(7):
        leaf(B, (0, 0, -2.5 + 0.12 * i), i * G, 1.3, 0.11, [(0, 74), (1, 48)], [(0, 0.4), (0.4, 1), (1, 0.05)])


def twig(B, a, b, r, sag=0.05):
    a, b = np.array(a, float), np.array(b, float)
    tube(B, bend(a, b, (rand(-sag, sag), rand(-sag, sag), -sag), B.res(5, 3)), r, "Stem", B.res(5, 3), taper=r * 0.7)


def babys_breath(B):
    base = (0, 0, -0.95)
    for i in range(9):
        a = i * G
        q = 0.10 + 0.38 * (i / 8)
        n1 = np.array([cos(a) * q, sin(a) * q, rand(-0.08, 0.22)])
        twig(B, base, n1, 0.012)
        for j in range(5):
            b = a + (j - 2) * 0.62 + rand(-0.2, 0.2)
            n2 = n1 + np.array([cos(b) * rand(0.14, 0.32), sin(b) * rand(0.14, 0.32), rand(0.14, 0.42)])
            twig(B, n1, n2, 0.007)
            for k in range(3):
                c = b + (k - 1) * 1.2
                n3 = n2 + np.array([cos(c) * rand(0.06, 0.16), sin(c) * rand(0.06, 0.16), rand(0.04, 0.20)])
                twig(B, n2, n3, 0.0045, 0.02)
                size = rand(0.078, 0.118)
                shade = rand(0, 1)
                if rand(0, 1) < 0.2:
                    bead(B, n3, size * 0.4, size * 0.5, "Petal", 5, data=(shade, 0.3))
                    continue
                with B.at(n3, (cos(c) * 0.5, sin(c) * 0.5, 1), rand(0, 6), size):
                    for m in range(B.count(11, 7)):
                        f = m / B.count(11, 7)
                        petal(
                            B, m * G, mix(0.6, 1.0, f), mix(0.6, 0.92, f), [(0, 74 - 40 * f), (0.5, 66 - 52 * f), (1, 70 - 84 * f)], ROUND,
                            r0=0.04, kap=1.2, notch=0.12, ruffle=0.05, res=B.res((4, 4), (2, 3)), layer=f, rnd=shade,
                        )
                    bead(B, (0, 0, -0.1), 0.24, 0.36, "Leaf", 5)


def waxflower(B):
    base = (0, 0, -0.95)
    for i in range(6):
        a = i * G
        q = 0.2 + 0.36 * i / 5
        n1 = np.array([cos(a) * q, sin(a) * q, 0.02 + 0.16 * (i % 3)])
        twig(B, base, n1, 0.017)
        for j in range(5):
            leaf(B, tuple(np.array(base) * (1 - (0.4 + 0.12 * j)) + n1 * (0.4 + 0.12 * j)), a + j * G, 0.24, 0.028, [(0, 50), (1, 34)], [(0, 0.5), (0.5, 1), (1, 0.1)], res=(2, 4))
        for j in range(5):
            b = a + (j - 2) * 0.66
            n2 = n1 + np.array([cos(b) * rand(0.14, 0.36), sin(b) * rand(0.14, 0.36), rand(0.12, 0.44)])
            twig(B, n1, n2, 0.0085)
            shade = rand(0, 1)
            if j == 4:
                bead(B, n2, 0.05, 0.07, "Petal", 7, (cos(b) * 0.4, sin(b) * 0.4, 1), (shade, 0.2))
                continue
            with B.at(n2, (cos(b) * 0.55, sin(b) * 0.55, 1), rand(0, 6), rand(0.155, 0.195)):
                for k in range(5):
                    petal(
                        B, k * 2 * pi / 5, 0.82, 0.84, [(0, 24), (0.5, 12), (1, 22)], [(0, 0.3), (0.3, 0.8), (0.65, 1), (0.9, 0.8), (1, 0.5)],
                        r0=0.16, kap=0.9, drop=0.16, res=B.res((7, 7), (4, 4)), layer=0.8, rnd=shade,
                    )
                lathe(B, [(0.12, -0.36), (0.26, -0.16), (0.30, 0.04), (0.24, 0.09), (0.12, 0.02), (0.001, 0.02)], "Lip", B.res(12, 7))
                bead(B, (0, 0, 0.12), 0.035, 0.09, "Pale", 5)
                for k in range(10):
                    q2 = k * pi / 5
                    bead(B, (cos(q2) * 0.29, sin(q2) * 0.29, 0.13), 0.028, 0.04, "Pale", 4)


flowers = [
    garden_rose, classic_rose, spray_rose, tulip, peony, sunflower, lily, calla, orchid, daisy, gerbera, hydrangea, carnation,
    chrysanthemum, dahlia, ranunculus, lavender, babys_breath, anemone, iris, marigold, lotus, cosmos, poppy, waxflower,
]
