"""Fitting a hand-drawn Earth map to the real Earth (civ-clone/web-renderer#1555's follow-up): where a latitude and
longitude is on the map, as a smooth warp (a thin-plate spline) from (longitude, latitude) to the map.

Positions on a map are in its own geometry, one square or hex wide: a square (x, y)'s centre is (x + 0.5, y + 0.5); an
odd-r hex's is (x + 0.5 + 0.5 if y is odd, (y + 0.5) * sqrt(3) / 2); a staggered isometric square's is
(x + 0.5 + 0.5 if y is odd, y / 2 + 0.25), rows being half a square apart.

`register` finds where the map has the real land near a grid of places: it starts from a rough projection, paints the
real land (Natural Earth, `land.py`'s grid) onto the map through it, and for each place tries shifts of the window
around it, keeping the one where the map's land and the real land agree best. Run coarse to fine, each pass's warp
fitted through the places and their shifts starting the next."""
import math

SQ3 = math.sqrt(3) / 2
DEG = 180 / math.pi


def merc(lat):
    lat = max(-85.0, min(85.0, lat))
    return math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) * DEG


def _u(r2):
    return 0.0 if r2 <= 0 else r2 * math.log(r2) * 0.5


def _solve(A, b):
    n = len(A)
    M = [row[:] + [b[i]] for i, row in enumerate(A)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(M[r][c]))
        M[c], M[p] = M[p], M[c]
        piv = M[c][c]
        for r in range(c + 1, n):
            f = M[r][c] / piv
            if f:
                Mr, Mc = M[r], M[c]
                for k in range(c, n + 1):
                    Mr[k] -= f * Mc[k]
    x = [0.0] * n
    for r in range(n - 1, -1, -1):
        x[r] = (M[r][n] - sum(M[r][k] * x[k] for k in range(r + 1, n))) / M[r][r]
    return x


class Warp:
    """(latitude, longitude) to a position on a map: a thin-plate spline through `src` (longitude unwrapped from `seam`,
    and latitude, or its Mercator equivalent in degrees), with `lam` smoothing; or, without points, the affine `aff`."""

    def __init__(self, seam, latitude, src=None, dst=None, lam=0.5, aff=None):
        self.seam, self.latitude = seam, latitude
        self.src, self.coef = src or [], None
        if src:
            n = len(src)
            A = [[0.0] * (n + 3) for _ in range(n + 3)]
            for i, (xi, yi) in enumerate(src):
                for j, (xj, yj) in enumerate(src):
                    A[i][j] = _u((xi - xj) ** 2 + (yi - yj) ** 2) + (lam if i == j else 0)
                A[i][n:n + 3] = [1, xi, yi]
                A[n][i], A[n + 1][i], A[n + 2][i] = 1, xi, yi
            self.coef = [_solve(A, [d[k] for d in dst] + [0, 0, 0]) for k in range(2)]
        else:
            n = 0
            self.coef = [[aff[2], aff[0], aff[1]], [aff[5], aff[3], aff[4]]]

    def feature(self, lat, lon):
        return (lon - self.seam) % 360 + self.seam, merc(lat) if self.latitude == 'mercator' else lat

    def __call__(self, lat, lon):
        a, b = self.feature(lat, lon)
        n = len(self.src)
        w = [_u((a - x) ** 2 + (b - y) ** 2) for x, y in self.src]
        return tuple(sum(c[i] * w[i] for i in range(n)) + c[n] + c[n + 1] * a + c[n + 2] * b for c in self.coef)


class Map:
    """A map's land, on its grid ('square', 'hex' for odd-r, 'iso' for staggered isometric)."""

    def __init__(self, grid, land):
        self.grid, self.land = grid, land
        self.H, self.W = len(land), len(land[0])
        self.Hg = {'square': self.H, 'hex': self.H * SQ3, 'iso': self.H * 0.5}[grid]

    def centre(self, x, y):
        if self.grid == 'square':
            return x + 0.5, y + 0.5
        if self.grid == 'hex':
            return x + 0.5 + 0.5 * (y & 1), (y + 0.5) * SQ3
        return x + 0.5 + 0.5 * (y & 1), y * 0.5 + 0.25

    def cells(self):
        return ((x, y) for y in range(self.H) for x in range(self.W))

    def nearest(self, X, Y):
        """The square or hex whose centre is nearest (X, Y), the short way round east to west."""
        X %= self.W
        Y = max(0.0, min(self.Hg - 1e-9, Y))
        if self.grid == 'square':
            return int(X) % self.W, int(Y)
        step = SQ3 if self.grid == 'hex' else 0.5
        row = int(Y / step)
        best = None
        for y in range(row - 2, row + 3):
            if not 0 <= y < self.H:
                continue
            for x in range(int(X) - 2, int(X) + 3):
                cx, cy = self.centre(x % self.W, y)
                dx = (cx - X + self.W / 2) % self.W - self.W / 2
                d = dx * dx + (cy - Y) ** 2
                if best is None or d < best[0] - 1e-12:
                    best = (d, x % self.W, y)
        return best[1], best[2]


def lstsq_affine(src, dst):
    def fit(k):
        S = [[0.0] * 3 for _ in range(3)]
        v = [0.0] * 3
        for (a, b), d in zip(src, dst):
            f = (a, b, 1)
            for i in range(3):
                v[i] += f[i] * d[k]
                for j in range(3):
                    S[i][j] += f[i] * f[j]
        return _solve(S, v)
    return fit(0) + fit(1)


class Painted:
    """The real land, painted onto the map through `warp`, a quarter of a square at a time."""

    def __init__(self, m, warp, is_land, res=4, step=0.5):
        self.W, self.res = m.W, res
        self.RW, self.RH = m.W * res, int(m.Hg * res) + 1
        acc = [[0, 0] for _ in range(self.RW * self.RH)]
        lat = -90 + step / 2
        while lat < 90:
            lon = -180 + step / 2
            while lon < 180:
                X, Y = warp(lat, lon)
                i, j = int((X % m.W) * res) % self.RW, int(Y * res)
                if 0 <= j < self.RH:
                    c = acc[j * self.RW + i]
                    c[1] += 1
                    c[0] += is_land(lat, lon)
                lon += step
            lat += step
        self.value = [c[0] / c[1] if c[1] else 0.0 for c in acc]

    def __call__(self, X, Y):
        j = int(Y * self.res)
        if not 0 <= j < self.RH:
            return 0.0
        return self.value[j * self.RW + int((X % self.W) * self.res) % self.RW]


def agreement(m, warp, is_land):
    painted = Painted(m, warp, is_land)
    cells = list(m.cells())
    return sum((painted(*m.centre(x, y)) >= 0.5) == m.land[y][x] for x, y in cells) / len(cells)


def register(m, warp, is_land, spacing, radius, reach, penalty=0.05):
    """[((lat, lon), (X, Y))]: places on a grid `spacing` degrees apart near the real coasts, each where the map has
    it: shifted from `warp`'s position by up to `reach`, matching the land within `radius`."""
    painted = Painted(m, warp, is_land)
    cells = [(m.centre(x, y), m.land[y][x]) for x, y in m.cells()]
    found = []
    lat = -75.0
    while lat <= 82:
        count = max(1, int(360 * math.cos(math.radians(lat)) / spacing))
        for k in range(count):
            lon = -180 + (k + 0.5) * 360 / count
            if not any(is_land(lat + dy, lon + dx) for dy in (-4, 0, 4) for dx in (-4, 0, 4)):
                continue
            gx, gy = warp(lat, lon)
            if not 0 <= gy <= m.Hg:
                continue
            window = []
            for (X, Y), land in cells:
                dx = (X - gx + m.W / 2) % m.W - m.W / 2
                dy = Y - gy
                if abs(dx) <= radius + reach and abs(dy) <= radius + reach:
                    window.append((dx, dy, X, Y, land))
            best = None
            steps = int(reach * 2)
            for i in range(-steps, steps + 1):
                sx = i / 2
                for j in range(-steps, steps + 1):
                    sy = j / 2
                    cost, n = 0.0, 0
                    for dx, dy, X, Y, land in window:
                        if (dx - sx) ** 2 + (dy - sy) ** 2 <= radius * radius:
                            cost += (land - painted(X - sx, Y - sy)) ** 2
                            n += 1
                    if n:
                        c = cost / n + penalty * (sx * sx + sy * sy) / reach ** 2
                        if best is None or c < best[0]:
                            best = (c, sx, sy)
            if best and best[0] < 0.2:
                found.append(((lat, lon), (gx + best[1], gy + best[2])))
        lat += spacing
    return found


def warp_through(m, seam, latitude, places, lam):
    """A warp through `places` ([((lat, lon), (X, Y))]), with each copied a world east and west near the seam."""
    plain = Warp(seam, latitude, aff=[1, 0, 0, 0, 1, 0])
    src, dst = [], []
    for (lat, lon), (X, Y) in places:
        a, b = plain.feature(lat, lon)
        for k in (-1, 0, 1):
            if seam - 40 <= a + 360 * k <= seam + 400:
                src.append((a + 360 * k, b))
                dst.append((X + m.W * k, Y))
    return Warp(seam, latitude, src, dst, lam)


def fit(m, start, is_land, scale, passes=((12, 9, 8, 60), (8, 6, 4, 20), (7, 4, 2, 5)), log=print):
    """Coarse to fine from `start`: each pass `(spacing in degrees, radius, reach, smoothing)`, radius and reach in
    squares, times `scale` (the map's width over the width the numbers are for)."""
    warp = start
    log(f'  agreement with the real land, from the start: {agreement(m, warp, is_land):.3f}')
    for spacing, radius, reach, lam in passes:
        places = register(m, warp, is_land, spacing, radius * scale, reach * scale)
        warp = warp_through(m, warp.seam, warp.latitude, places, lam)
        log(f'  {spacing} degrees apart: {len(places)} places, agreement {agreement(m, warp, is_land):.3f}')
    return warp


def numbers(values, digits=9, per_line=8):
    """Numbers for a template string, `per_line` to a line."""
    text = [f'{v:.{digits}g}' for v in values]
    return '\n'.join(' '.join(text[i:i + per_line]) for i in range(0, len(text), per_line))


def typescript_projection(warp, indent='  '):
    """A warp as a `Projection` (`lib/projection.ts`): the numbers in strings, which `projection` reads once."""
    return '\n'.join([
        '{',
        f"{indent}  seam: {warp.seam},",
        f"{indent}  latitude: '{warp.latitude}',",
        f"{indent}  centres: `{numbers([v for p in warp.src for v in p])}`,",
        f"{indent}  x: `{numbers(warp.coef[0])}`,",
        f"{indent}  y: `{numbers(warp.coef[1])}`,",
        f'{indent}}}',
    ])
