"""Draws the Home map as stacked sheets of cut paper, the land layered by real height,
and writes the art the app loads (same names and sizes every time):

    src/assets/maps/us-map-wide.webp, us-map-wide-night.webp
    src/assets/maps/tiles/{day,night}-ROW-COL.webp      (4 x 8, 3 px bleed; see src/data/mapTiles.ts)

    python docs/mocks/home/art-src/paper.py [output folder]     (default: src/assets/maps)

Needs numpy, scipy and Pillow. State outlines come from ../states-10m.json. Lakes, rivers and
neighbouring countries (Natural Earth) and elevation tiles (AWS Terrain Tiles) are downloaded
into paper-data/ on the first run. The projection and where everything sits are the same as in
geo.py, opt2.py and make_wide.py, so pins and secrets (src/data/mapSecrets.ts) still line up.
Lists of elements are in "hp": half map units, measured from the main map's top left corner.
"""
import json, math, os, sys, glob, urllib.request
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../../..')).replace(os.sep, '/') + '/'
OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + 'src/assets/maps'
DL = DEM = HERE + '/paper-data'

def fetch(url, name):
    if not os.path.exists(f'{DL}/{name}'):
        urllib.request.urlretrieve(url, f'{DL}/{name}.part')
        os.replace(f'{DL}/{name}.part', f'{DL}/{name}')

os.makedirs(DL, exist_ok=True)
with open(f'{DL}/.gitignore', 'w') as f: f.write('*\n')
for n in ('ne_50m_lakes', 'ne_50m_rivers_lake_centerlines', 'ne_50m_admin_0_countries'):
    fetch(f'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/{n}.geojson', f'{n}.geojson')
# name, zoom, west, east, south, north
for name, z, w, e, lo, hi in (('main', 6, -126, -66, 24, 50), ('ak', 4, -180, -129, 51, 72), ('hi', 7, -161, -154, 18.5, 22.5)):
    tx = lambda lon: int((lon + 180) / 360 * 2 ** z)
    ty = lambda lat: int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2 ** z)
    for x in range(tx(w), tx(e) + 1):
        for y in range(ty(hi), ty(lo) + 1):
            fetch(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', f'{name}_{z}_{x}_{y}.png')
S = 6.4                                   # px per map unit (the app's detail tiles are 6.4)
OX, OY, WW, WH = 180, 220, 720, 1180      # world margins and size, map units
W, H = int(WW * S), int(WH * S)

def hx(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
def mix(a, b, t): return '#%02x%02x%02x' % tuple(int(v) for v in hx(a) * (1 - t) + hx(b) * t)

canvas = np.zeros((H, W, 3), np.float32)
egg = np.zeros((H, W), np.float32)        # where the four secrets are, so night can keep them findable
marking = False

# ------------------------------------------------------------------ paper primitive
def composite(mask, y0, x0, color, lift, shadow=.26, edge=.5, rim=.16):
    """mask: float 0..1 covering canvas[y0:,x0:]. lift: sheet height in map units."""
    h, w = mask.shape
    reg = canvas[y0:y0 + h, x0:x0 + w]
    if shadow and lift:
        dy, dx = max(1, int(round(lift * S))), max(0, int(round(lift * S * .45)))
        sh = np.zeros_like(mask)
        sh[dy:, dx:] = mask[:h - dy, :w - dx]
        sh = nd.gaussian_filter(sh, lift * S * .55)
        reg *= (1 - shadow * sh * (1 - mask))[..., None]
    col = np.broadcast_to(hx(color), (h, w, 3))
    reg += (col - reg) * mask[..., None]
    if marking:
        e = egg[y0:y0 + h, x0:x0 + w]; np.maximum(e, mask, out=e)
    if edge:
        t = max(1, int(round(.34 * S)))
        down = np.zeros_like(mask); down[t:, :] = mask[:-t, :]
        top = np.clip(mask - down, 0, 1)                                   # light top cut edge
        inner = np.clip(mask - nd.grey_erosion(mask, size=(t, t)), 0, 1)    # fainter all round
        a = np.clip(top * edge + inner * rim, 0, 1)
        reg += (255 - reg) * a[..., None]

def px(pts):  # hp -> canvas px
    return (np.asarray(pts, float) / 2 + [OX, OY]) * S

def sheet(polys, color, lift=1.0, **k):
    """polys in hp."""
    if isinstance(polys, np.ndarray): polys = [polys]
    q = [px(p) for p in polys]
    a = np.vstack(q); pad = int((lift * 3 + 2) * S)
    x0, y0 = np.floor(a.min(0)).astype(int) - pad; x1, y1 = np.ceil(a.max(0)).astype(int) + pad
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
    if x1 <= x0 or y1 <= y0: return
    ss = 3
    im = Image.new('L', ((x1 - x0) * ss, (y1 - y0) * ss), 0); d = ImageDraw.Draw(im)
    for p in q:
        if len(p) > 2: d.polygon([tuple(v) for v in (p - [x0, y0]) * ss], fill=255)
    m = np.asarray(im.resize((x1 - x0, y1 - y0), Image.LANCZOS), np.float32) / 255
    composite(m, y0, x0, color, lift, **k)

# ------------------------------------------------------------------ shape helpers (hp)
def circ(x, y, a, b=None, n=48):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False); return np.c_[x + a * np.cos(t), y + (b or a) * np.sin(t)]
def smooth(pts, closed=True, n=10):
    p = np.asarray(pts, float)
    if closed: p = np.vstack([p[-1], p, p[:2]])
    else: p = np.vstack([p[0], p, p[-1]])
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1], p[i], p[i + 1], p[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    if not closed: out.append(p[-2])
    return np.array(out)
def stroke(pts, w, taper=False):
    """polygons making a round-capped thick line."""
    p = np.asarray(pts, float)
    d = np.gradient(p, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
    nrm = np.c_[-d[:, 1], d[:, 0]]
    ww = np.full(len(p), w / 2.0)
    if taper: ww = ww * np.linspace(.35, 1.1, len(p))
    q = [np.array([p[i] + nrm[i] * ww[i], p[i + 1] + nrm[i + 1] * ww[i + 1], p[i + 1] - nrm[i + 1] * ww[i + 1], p[i] - nrm[i] * ww[i]]) for i in range(len(p) - 1)]
    return q + [circ(*p[i], ww[i], n=16) for i in range(len(p))]
def line(pts, c, w, lift=.6, **k):
    k.setdefault('edge', 0); sheet(stroke(pts, w, k.pop('taper', False)), c, lift, **k)
def at(q, x, y, k=1, f=1): return np.asarray(q, float) * [k * f, k] + [x, y]
def poly(q, x, y, k=1, f=1): return at(q, x, y, k, f)
rng = np.random.default_rng(8)

# ------------------------------------------------------------------ geography (from geo.py / map.py)
class Albers:
    def __init__(s, p1, p2, l0, f0):
        a, b, s.l0, f = map(math.radians, (p1, p2, l0, f0)); s.n = (math.sin(a) + math.sin(b)) / 2
        s.C = math.cos(a) ** 2 + 2 * s.n * math.sin(a); s.r0 = math.sqrt(s.C - 2 * s.n * math.sin(f)) / s.n
    def __call__(s, lon, lat):
        lon = np.asarray(lon, float); lat = np.asarray(lat, float); lon = np.where((lon > 0) & (lat > 40), lon - 360, lon)
        r = np.sqrt(np.maximum(0, s.C - 2 * s.n * np.sin(np.radians(lat)))) / s.n; t = s.n * (np.radians(lon) - s.l0)
        return r * np.sin(t), -(s.r0 - r * np.cos(t))
    def inv(s, x, y):
        yy = s.r0 + y; r = np.hypot(x, yy); t = np.arctan2(x, yy)
        return np.degrees(t / s.n + s.l0), np.degrees(np.arcsin(np.clip((s.C - (r * s.n) ** 2) / (2 * s.n), -1, 1)))
class Flat:
    def __call__(s, lon, lat): return np.asarray(lon, float), -np.asarray(lat, float) * 1.06
    def inv(s, x, y): return x, -y / 1.06

T = json.load(open(ROOT + 'docs/mocks/home/states-10m.json'))
sx, sy = T['transform']['scale']; tx, ty = T['transform']['translate']
arcs = []
for a in T['arcs']:
    x = y = 0; pts = []
    for dx, dy in a:
        x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)
def ring(ids):
    out = []
    for i in ids:
        p = arcs[i] if i >= 0 else arcs[~i][::-1]
        out += p[1:] if out else p
    return out
states = {g['properties']['name']: [ring(p[0]) for p in ([g['arcs']] if g['type'] == 'Polygon' else g['arcs'])] for g in T['objects']['states']['geometries']}

VI, AS = 'United States Virgin Islands', 'American Samoa'
SKIP = {'Guam', 'Commonwealth of the Northern Mariana Islands', 'Puerto Rico'}
AREAS = [('main', Albers(29.5, 45.5, -96, 37.5), (7, 180, 339, 268), 1.18), ('Alaska', Albers(55, 65, -154, 50), (4, 420, 158, 122), 1.0),
         ('Hawaii', Albers(8, 18, -157, 13), (176, 452, 96, 68), 1.0), (VI, Flat(), (286, 458, 58, 36), 1.0), (AS, Flat(), (290, 514, 46, 22), 1.0)]
def keep(n, r):
    if n == 'Hawaii': return min(p[0] for p in r) > -161
    if n == AS: return min(p[0] for p in r) > -171
    return True
fit, polys = {}, {}      # polys in map units
for area, proj, (bx, by, bw, bh), st in AREAS:
    names = [area] if area != 'main' else [n for n in states if n not in {'Alaska', 'Hawaii', VI, AS} | SKIP]
    rs = {n: [np.c_[proj(*np.array(r).T)] * [1, st] for r in states[n] if keep(n, r)] for n in names}
    a = np.vstack([r for v in rs.values() for r in v]); lo, hi = a.min(0), a.max(0)
    k = min(bw / (hi - lo)[0], bh / (hi - lo)[1]); o = np.array([bx, by]) + (np.array([bw, bh]) - (hi - lo) * k) / 2 - lo * k
    fit[area] = (proj, k, o, st)
    for n, v in rs.items(): polys[n] = [r * k + o for r in v if len(r) > 3]
def P(lon, lat, area='main'):
    proj, k, o, st = fit[area]; x, y = proj(lon, lat); return np.stack([x * k + o[0], y * st * k + o[1]], -1)
def A(lo, la, ar='main'): return P(lo, la, ar) * 2          # hp
def _nd(f): return json.load(open(f'{DL}/{f}.geojson', encoding='utf-8'))['features']
def _rings(g): return [r for p in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']) for r in p[:1]]
lakes = []
for f in _nd('ne_50m_lakes'):
    for r in _rings(f['geometry']):
        a = np.array(r)[:, :2]; c = a.mean(0)
        if -130 < c[0] < -64 and 24 < c[1] < 56: lakes.append((f['properties'].get('name') or '', P(*a.T)))
nb = {}
for f in _nd('ne_50m_admin_0_countries'):
    n = f['properties']['ADMIN']
    if n in ('Canada', 'Mexico'):
        for r in _rings(f['geometry']):
            a = np.array(r)[:, :2]
            if a[:, 0].max() > -150 and a[:, 1].min() < 72 and len(a) > 8:
                a[:, 1] = np.minimum(a[:, 1], 74); nb.setdefault(n, []).append(P(*a.T))
rivers = []
for f in _nd('ne_50m_rivers_lake_centerlines'):
    q = f['properties']; g = f['geometry']
    if not g: continue
    for l in ([g['coordinates']] if g['type'] == 'LineString' else g['coordinates']):
        a = np.array(l)[:, :2]
        if a[:, 0].min() > -126 and a[:, 0].max() < -66 and 24 < a[:, 1].mean() < 50 and q['scalerank'] <= 5:
            rivers.append((q.get('name') or '', q['scalerank'], P(*a.T)))

# ------------------------------------------------------------------ masks on the whole canvas
def rast(pls):
    ss = 2
    im = Image.new('L', (W * ss, H * ss), 0); d = ImageDraw.Draw(im)
    for p in pls:
        if len(p) > 2: d.polygon([tuple(v) for v in (np.asarray(p) + [OX, OY]) * S * ss], fill=255)
    return np.asarray(im.resize((W, H), Image.BOX), np.float32) / 255
def round_(m, r):
    """smooth a mask's outline, radius r map units"""
    g = nd.gaussian_filter(m, r * S)
    return np.clip((g - .5) * (r * S * 2.2) + .5, 0, 1).astype(np.float32)
def big(m, color, lift, **k):
    ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
    if not len(ys): return
    pad = int((lift * 3 + 2) * S)
    y0, y1, x0, x1 = max(0, ys[0] - pad), min(H, ys[-1] + pad), max(0, xs[0] - pad), min(W, xs[-1] + pad)
    composite(m[y0:y1, x0:x1], y0, x0, color, lift, **k)

SEA = '#A9CBD0'
canvas[:] = hx(SEA)
US = [q for n, v in polys.items() if n not in ('Alaska', 'Hawaii', VI, AS) for q in v]
LAND = [q for v in polys.values() for q in v]
yy = (np.arange(H, dtype=np.float32) / S - OY)[:, None]; xx = (np.arange(W, dtype=np.float32) / S - OX)[None, :]
usm = rast(US); land = rast(LAND)
big_lakes = ('Superior', 'Michigan', 'Huron', 'Erie', 'Ontario')
lk = rast([q for n, q in lakes if any(k in n for k in big_lakes)])
ca = np.maximum(rast(nb['Canada']), usm * (yy < 350))
ca = round_(ca, 1.0) * (1 - lk * (1 - usm))
mx = np.maximum(rast(nb['Mexico']), usm * (yy > 300))
mx = round_(mx, 1.0) * (yy < 391 + 4.5 * np.sin(xx / 9.5) + 2.5 * np.sin(xx / 3.65))
anyland = np.maximum(np.maximum(land, ca), mx).astype(np.float32)

# two paper shallows hug every coast
small = anyland[::4, ::4]
dist = nd.distance_transform_edt(small < .5).astype(np.float32) / (S / 4)
for rad, col in ((13, '#B2D2D5'), (6, '#BEDADA')):
    m = np.asarray(Image.fromarray((dist < rad).astype(np.uint8) * 255).resize((W, H), Image.BILINEAR), np.float32) / 255
    big(round_(m, 2.0), col, 1.0, shadow=.13, edge=.28, rim=.08)

# ------------------------------------------------------------------ waves (paper slivers), only in open water
def wave(x, y, c):
    t = np.linspace(0, 1, 40); q = np.c_[x + t * 46, y + 3.4 * np.sin(t * 4 * np.pi)]
    line(q, c, 2.6, lift=.45, shadow=.16)
def open_water(x, y):
    ix, iy = int((x / 2 + OX) * S / 4), int((y / 2 + OY) * S / 4)
    return 0 <= iy < dist.shape[0] and 0 <= ix < dist.shape[1] and dist[iy, ix] > 22
for row, y in enumerate(np.arange(20 - 440, 1480 + 440, 96)):
    for x0 in np.arange(-390 + (row % 2) * 105, 1090, 210):
        x = x0 + rng.normal(0, 12)
        if all(open_water(x + d, y) for d in (0, 23, 46)): wave(x, y + rng.normal(0, 4), '#C6DDDE' if rng.random() < .75 else '#97BCC2')

# ------------------------------------------------------------------ neighbours and land
big(ca.astype(np.float32), '#DCDDC4', 2.0, shadow=.22)
big(mx.astype(np.float32), '#E9DDBB', 2.0, shadow=.22)
lkm = round_(lk, .5) * (1 - nd.grey_erosion((usm > .5).astype(np.float32), size=5))
big(lkm.astype(np.float32), SEA, 0, edge=0)
# the cream sheet everything American is mounted on
back = np.clip((nd.gaussian_filter(land, 1.5 * S) - .1) * 9, 0, 1) * (1 - lk * (1 - land))
big(back.astype(np.float32), '#F7EFD9', 2.6, shadow=.28)

full = round_(usm, .45)
SHEETS = ['#8FAE7C', '#A9C08C', '#C3D09F', '#DDDCB0', '#EBD9AE', '#E9C796', '#F1DDBB']
LEVELS = [150, 350, 650, 1100, 1700, 2500]
def elev(prefix, area, mask, sm):
    fs = glob.glob(f'{DEM}/{prefix}_*.png'); z = int(fs[0].split('_')[-3])
    xs = sorted({int(f.split('_')[-2]) for f in fs}); ys = sorted({int(f.split('_')[-1][:-4]) for f in fs})
    d = np.zeros((len(ys) * 256, len(xs) * 256), np.float32)
    for x in xs:
        for y in ys:
            q = np.asarray(Image.open(f'{DEM}/{prefix}_{z}_{x}_{y}.png').convert('RGB'), np.float32)
            d[(y - ys[0]) * 256:(y - ys[0] + 1) * 256, (x - xs[0]) * 256:(x - xs[0] + 1) * 256] = q[..., 0] * 256 + q[..., 1] + q[..., 2] / 256 - 32768
    yi, xi = np.where(mask > 0)
    y0, y1, x0, x1 = yi.min(), yi.max() + 1, xi.min(), xi.max() + 1
    proj, k, o, st = fit[area]
    gy, gx = np.mgrid[y0:y1:4, x0:x1:4].astype(np.float32)
    lon, lat = proj.inv((gx / S - OX - o[0]) / k, (gy / S - OY - o[1]) / k / st)
    n = 2 ** z; r = np.radians(np.clip(lat, -80, 80))
    col = ((lon + 180) / 360 * n - xs[0]) * 256; row = ((1 - np.arcsinh(np.tan(r)) / np.pi) / 2 * n - ys[0]) * 256
    v = nd.map_coordinates(np.maximum(d, 0), [row, col], order=1, mode='nearest').astype(np.float32)
    v = nd.gaussian_filter(v, sm * S / 4)
    out = np.zeros((H, W), np.float32)
    big_ = np.asarray(Image.fromarray(v).resize((v.shape[1] * 4, v.shape[0] * 4), Image.BILINEAR), np.float32)[:y1 - y0, :x1 - x0]
    out[y0:y0 + big_.shape[0], x0:x0 + big_.shape[1]] = big_
    return out
big(full, SHEETS[0], 1.6, shadow=.28)
z = elev('main', 'main', full, 1.6)
for i, lv in enumerate(LEVELS):
    big((np.clip((z - lv) / 30 + .5, 0, 1) * full).astype(np.float32), SHEETS[i + 1], 1.1, shadow=.27, edge=.45, rim=.1)
for n, pre, sm in (('Alaska', 'ak', 1.0), ('Hawaii', 'hi', .8)):
    m = round_(rast(polys[n]), .35); big(m, SHEETS[0], 1.5, shadow=.25); z = elev(pre, n, m, sm)
    for i, lv in enumerate([200, 600, 1200, 2200]):
        big((np.clip((z - lv) / 30 + .5, 0, 1) * m).astype(np.float32), SHEETS[i + 1 if i < 2 else i + 2], 1.0, shadow=.25, edge=.45, rim=.1)
for n in (VI, AS): big(round_(rast(polys[n]), .35), SHEETS[1], 1.5, shadow=.25)

# state borders: thin light scores where the felt map had stitching
inner = nd.binary_erosion(full[::2, ::2] > .5, iterations=int(1.6 * S / 2))
bim = Image.new('L', (W, H), 0); bd = ImageDraw.Draw(bim)
for n, v in polys.items():
    if n in ('Alaska', 'Hawaii', VI, AS): continue
    for q in v:
        if np.ptp(q, axis=0).max() < 4: continue
        p = (q + [OX, OY]) * S
        bd.line([tuple(a) for a in np.vstack([p, p[:1]])], fill=255, width=int(.62 * S), joint='curve')
bm = nd.gaussian_filter(np.asarray(bim, np.float32) / 255, .12 * S)
bm *= np.repeat(np.repeat(inner, 2, 0), 2, 1)
canvas += (hx('#FFF8E6') - canvas) * (bm * .42)[..., None]

# rivers and small lakes
def resample(q, step=.8):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    n = max(3, int(d[-1] / step)); t = np.linspace(0, d[-1], n)
    return np.c_[np.interp(t, d, q[:, 0]), np.interp(t, d, q[:, 1])]
rp = []
for n, k, q in rivers:
    if k > 4 and n not in ('Colorado', 'Tennessee'): continue
    r = nd.gaussian_filter1d(resample(q * 2), 2.6, axis=0, mode='nearest')
    rp += stroke(r, {1: 3.4, 2: 3.2, 3: 2.8}.get(k, 2.4))
sheet(rp, '#86B6C2', .35, shadow=.2, edge=0)
for n, q in lakes:
    if n and any(k in n for k in ('Great Salt', 'Okeechobee')): sheet(smooth(resample(q * 2, 3), n=4), SEA, .5, edge=.3)

# ------------------------------------------------------------------ elements
def pine(x, y, z, c='#4F8264'):
    sheet(poly([[-.035, -.2], [.035, -.2], [.035, .02], [-.035, .02]], x, y, z), '#8B6340', .4, edge=0)
    for i, (top, bot, w) in enumerate(((.66, .12, .34), (.84, .36, .27), (1.02, .60, .20))):
        sheet(smooth([[0, -top], [w * .55, -(bot + .14)], [w, -bot], [w * .5, -(bot - .02)], [0, -(bot - .025)], [-w * .5, -(bot - .02)], [-w, -bot], [-w * .55, -(bot + .14)]], n=5) * z + [x, y],
              mix(c, '#FFFFFF', i * .07), .6, shadow=.3)
def rtree(x, y, z, c=None):
    c = c or ['#7BA562', '#94B56B', '#6B9A5E', '#CDA552'][rng.integers(4)]
    sheet(poly([[-.045, -.4], [.045, -.4], [.06, .02], [-.06, .02]], x, y, z), '#8B6340', .4, edge=0)
    sheet([circ(x - .17 * z, y - .5 * z, .23 * z), circ(x + .18 * z, y - .49 * z, .23 * z), circ(x, y - .71 * z, .26 * z), circ(x, y - .46 * z, .22 * z)], c, .8, shadow=.3)
    sheet(circ(x - .05 * z, y - .68 * z, .14 * z, .12 * z), mix(c, '#FFFFFF', .16), .4, edge=0)
def forest(x, y, ww, n, z=22, con=.8, ground=True):
    pts = []
    for _ in range(n * 30):
        if len(pts) >= n: break
        t = rng.random(); q = (x + rng.uniform(-.5, .5) * ww, y - ww * .34 * (1 - t))
        if all(math.hypot(q[0] - u, (q[1] - v) * 1.7) > z * .46 for u, v, _ in pts): pts.append((*q, t))
    if ground:
        t = np.linspace(0, 2 * np.pi, 9, endpoint=False)
        sheet(smooth(np.c_[x + np.cos(t) * ww * .62 * (1 + rng.normal(0, .08, 9)), y - ww * .14 + np.sin(t) * ww * .25]), '#789E68', 1.0)
    for u, v, t in sorted(pts, key=lambda q: q[1]):
        zz = z * (.75 + .35 * t) * rng.uniform(.9, 1.1)
        if rng.random() < con: pine(u, v, zz, ['#3F7455', '#4C8060', '#356549', '#5B8C63'][rng.integers(4)])
        else: rtree(u, v, zz)
def peak(x, y, ww, trees=4, snow=True, g='#C3BAA9', d='#98A2AC', sn='#FBF5E8', h=.62, z=14, broad=0):
    """mountain: base centre (x,y), width ww. Three layered sheets."""
    v = rng.uniform(-.06, .06)
    pts = np.array([[-.5, 0], [-.30, -.50], [-.2 + v, -.46], [v, -1.0 + broad], [.17, -.64], [.25, -.72], [.5, 0]])
    k = np.array([ww, ww * h])
    sheet(np.vstack([pts, [[.3, .03], [-.3, .03]]]) * k + [x, y], g, 1.2, shadow=.32)
    sheet(np.array([[v, -1 + broad], [.17, -.64], [.25, -.72], [.5, 0], [.12, 0], [.14, -.3], [.02, -.52], [.07, -.7]]) * k + [x, y], d, .5, edge=.25)
    if snow:
        tip = -1.0 + broad
        sheet(np.array([[v, tip], [(v + .17) * .72, tip + .20], [.09, tip + .33], [.035 + v, tip + .24], [-.02 + v, tip + .37], [-.075 + v, tip + .27], [-.135 + v, tip + .34]]) * k + [x, y], sn, .5, edge=0)
    for u in sorted(rng.uniform(-.46, .46, trees), key=lambda u: -abs(u)):
        pine(x + u * ww, y + rng.uniform(0, .05) * ww, z * rng.uniform(.85, 1.15))
def hill(x, y, ww, trees=5):
    for dx, w, hh, c in ((-.2, .66, .34, '#7FA673'), (.18, .72, .40, '#6E986A'), (0, .60, .24, '#96B67C')):
        q = [[-.5, 0], [-.28, -.62], [0, -1], [.28, -.62], [.5, 0]]
        sheet(smooth(q, n=8) * [ww * w, ww * hh] + [x + dx * ww, y], c, 1.0)
    for u in sorted(rng.uniform(-.42, .42, trees), key=lambda u: -abs(u)):
        (pine if rng.random() < .5 else rtree)(x + u * ww, y + rng.uniform(0, .05) * ww, 12)
def mesa(x, y, ww, z, c='#CC7049'):
    sheet(np.array([[-.33, -1], [.02, -1.04], [.32, -.98], [.36, -.5], [.54, 0], [-.54, 0], [-.37, -.5]]) * [ww, z] + [x, y], c, 1.1, shadow=.3)
    sheet(np.array([[.04, -1.03], [.32, -.98], [.36, -.5], [.54, 0], [.14, 0], [.02, -.5]]) * [ww, z] + [x, y], '#B2583B', .4, edge=.2)
    for v, hw, cc in ((.80, .36, '#EBBE90'), (.38, .44, '#E2A070')):
        sheet(np.array([[-hw, -v], [hw, -v], [hw + .02, -v + .10], [-hw - .02, -v + .10]]) * [ww, z] + [x, y], cc, .35, edge=0)
def cactus(x, y, z):
    c = '#4F8259'
    q = [at([[0, -.32], [-.27, -.34], [-.27, -.64]], x, y, z), at([[0, -.45], [.25, -.47], [.25, -.78]], x, y, z), at([[0, 0], [0, -.5], [0, -1]], x, y, z)]
    sheet(stroke(q[0], z * .14) + stroke(q[1], z * .14) + stroke(q[2], z * .2), c, .9, shadow=.3)
def palm(x, y, z):
    line(smooth(at([[0, 0], [.06, -.4], [.16, -.74]], x, y, z), False), '#A9733F', z * .11, lift=.7)
    X, Y = x + z * .16, y - z * .75
    for i, a in enumerate((-3.0, -2.35, -1.57, -.8, -.12)):
        e = np.array([np.cos(a), np.sin(a) * .62 + .16]) * z * .44; n = np.array([-e[1], e[0]]) * .24
        sheet(smooth(np.array([[0, 0], e * .5 + n + [0, -z * .05], e, e * .5 - n + [0, -z * .05]]) + [X, Y], n=6), '#4C8A5C' if i % 2 else '#5F9A66', .6)
    sheet(circ(X, Y, z * .065), '#D9A441', .4, edge=0)
def bison(x, y, k, f=1):
    g = lambda q: smooth(at(q, x, y, k, f), n=6)
    sheet([at([[a, -7], [a + 3.4, -7], [a + 3, 1], [a + .6, 1]], x, y, k, f) for a in (-14, -8, 5, 10)], '#5E3B28', .6)
    sheet(g([[-18, -10], [-15, -18], [-4, -19], [4, -26], [13, -23], [17, -14], [12, -6], [0, -5], [-14, -5]]), '#8A5A3B', 1.0, shadow=.3)
    sheet(g([[5, -24], [13, -23], [21, -17], [22, -8], [17, -2], [12, -5], [8, -9], [4, -14]]), '#5E3B28', .6)
    line(smooth(at([[15, -19], [20, -20], [21, -25]], x, y, k, f), False), '#F8ECD6', 2 * k, lift=.3)
    sheet(circ(x + 16.5 * k * f, y - 12.5 * k, 1.2 * k), '#F8ECD6', 0, edge=0)
def bear(x, y, k):
    sheet([at([[a, -8], [a + 5, -8], [a + 5, 1], [a, 1]], x, y, k) for a in (-13, -7, 5, 10)], '#6A442D', .6)
    sheet([smooth(at([[-17, -9], [-14, -19], [-3, -21], [7, -20], [14, -14], [13, -6], [0, -5], [-13, -5]], x, y, k))] + [circ(x + a * k, y - 26 * k, 2.6 * k) for a in (11, 18)] + [circ(x + 15 * k, y - 20 * k, 7 * k, 6.6 * k)], '#7B5136', 1.0)
    sheet(circ(x + 18.5 * k, y - 17.6 * k, 3.6 * k, 2.8 * k), '#D9A97C', .3, edge=0)
    for a, b, r in ((20, -18.8, 1.2), (15, -21.5, 1)): sheet(circ(x + a * k, y + b * k, r * k), '#2A1A14', 0, edge=0)
def barn(x, y, z):
    sheet(at([[-.45, 0], [-.45, -.45], [0, -.85], [.45, -.45], [.45, 0]], x, y, z), '#B8543C', 1.0, shadow=.3)
    sheet(at([[-.58, -.40], [0, -.95], [.58, -.40], [.46, -.34], [0, -.74], [-.46, -.34]], x, y, z), '#8B6340', .5)
    sheet(at([[-.14, 0], [-.14, -.34], [.14, -.34], [.14, 0]], x, y, z), '#F8ECD6', .3, edge=0)
def field(x, y, ww, c='#E3B95C'):
    q = lambda u0, u1, v0, v1: at([[u0 + .08, v0], [u1 + .08, v0], [u1 - .08, v1], [u0 - .08, v1]], x, y, ww)
    sheet(q(-.46, .46, -.22, .16), c, .8)
    for i, (u0, u1, v0, v1) in enumerate(((-.46, 0, -.22, -.03), (0, .46, -.03, .16))):
        sheet(at([[u0 + .08 - .16 * (v0 + .22) / .38, v0], [u1 + .08 - .16 * (v0 + .22) / .38, v0], [u1 + .08 - .16 * (v1 + .22) / .38, v1], [u0 + .08 - .16 * (v1 + .22) / .38, v1]], x, y, ww), '#B9BE6A', 0, edge=0)
def grass(x, y, z):
    sheet([p for a in (-.5, 0, .5) for p in stroke(smooth(at([[a * .4, 0], [a * .7, -.5], [a * 1.2, -1]], x, y, z), False, 6), 1.8, True)], '#B8953F', .3, edge=0)
def lighthouse(x, y, z):
    sheet(at([[-.13, 0], [.13, 0], [.085, -.74], [-.085, -.74]], x, y, z), '#FBF3E2', 1.0, shadow=.3)
    for a in (.12, .44):
        w = .13 - .045 * a
        sheet(at([[-w, -a], [w, -a], [w - .008, -a - .15], [-w + .008, -a - .15]], x, y, z), '#B8543C', 0, edge=0)
    sheet(at([[-.08, -.72], [.08, -.72], [.08, -.87], [-.08, -.87]], x, y, z), '#D9A441', .4, edge=0)
    sheet(at([[-.14, -.85], [.14, -.85], [0, -1.05]], x, y, z), '#8B6340', .5)
def geyser(x, y, z):
    sheet(circ(x, y, z * .36, z * .11), '#8FC0C4', .5)
    sheet([at([[-.06, 0], [.06, 0], [.09, -.62], [-.09, -.62]], x, y, z), circ(x - z * .13, y - z * .60, z * .13), circ(x, y - z * .82, z * .18), circ(x + z * .14, y - z * .62, z * .12)], '#FFFFFF', .9)
def cloud(x, y, k):
    base = [circ(x - 14 * k, y + 2 * k, 11 * k, 7.5 * k), circ(x - 1 * k, y - 4 * k, 13 * k, 12 * k), circ(x + 13 * k, y + 1 * k, 12 * k, 8.5 * k),
            at([[-19, 3], [20, 3], [20, 9.5], [-19, 9.5]], x, y, k), circ(x - 19 * k, y + 5 * k, 6 * k, 4.6 * k), circ(x + 20 * k, y + 5 * k, 6 * k, 4.6 * k)]
    sheet(base, '#FBF6EA', 3.0, shadow=.16)
def whale(x, y, k):
    g = lambda q: smooth(at(q, x, y, k), n=8)
    sheet(g([[16, -2], [20, -9], [17, -14], [12, -17], [20, -17], [23, -13], [26, -17], [33, -16], [28, -11], [25, -4], [20, 5]]), '#547F9C', 1.0)
    sheet(g([[-22, 0], [-20, -10], [-9, -15], [4, -12], [14, -4], [21, -4], [22, 2], [12, 8], [-6, 9], [-19, 7]]), '#5E8CA6', 1.4, shadow=.3)
    sheet(g([[-21, 3], [-12, 3], [2, 4], [13, 6], [7, 8.6], [-6, 8.8], [-18, 6.5]]), '#F8ECD6', .4, edge=0)
    sheet(circ(x - 13 * k, y - 3 * k, 1.9 * k), '#2A1A14', 0, edge=0)
    for q in ([[-9, -18], [-10, -24], [-15, -25]], [[-9, -18], [-8, -24], [-3, -25]]): line(smooth(at(q, x, y, k), False), '#FFFFFF', 1.9 * k, lift=.6)
def boat(x, y, k):
    line(smooth(at([[-20, 9], [-10, 6], [0, 9], [10, 6], [20, 9]], x, y, k), False), '#E4F0EC', 2.2 * k, lift=.4)
    sheet(at([[1.5, -30], [1.5, -5], [14, -5]], x, y, k), '#FBF3E2', 1.0)
    sheet(at([[-1, -26], [-1, -5], [-11, -5]], x, y, k), '#D9A441', .8)
    sheet(smooth(at([[-13, -3], [0, -3], [14, -3], [9, 5], [-9, 5]], x, y, k), n=2), '#B8543C', 1.2, shadow=.3)

# --- the Easter eggs (shapes follow make_wide.py)
def bigfoot(x, y, k):
    c, dk = '#7A5236', '#5A3B28'
    for q in ([[-13, 36], [-17, 8], [-8, 8], [-3, 30], [-4, 38], [-14, 39]], [[3, 30], [8, 8], [17, 8], [13, 36], [14, 39], [4, 38]]):
        sheet(smooth(at(q, x, y, k), n=4), dk, 1.2)
    for q in ([[-18, -14], [-31, -2], [-33, 16]], [[18, -14], [32, -22], [35, -40]]):
        line(smooth(at(q, x, y, k), False), '#6B462F', 10 * k, lift=1.4, shadow=.3)
    sheet(smooth(at([[-22, 14], [-20, -12], [-9, -24], [10, -24], [21, -12], [23, 14], [12, 18], [0, 16], [-12, 18]], x, y, k)), c, 2.0, shadow=.3)
    sheet(smooth(at([[-10, -6], [0, -10], [10, -6], [11, 8], [0, 12], [-11, 8]], x, y, k)), '#8C6142', .6, edge=.2)
    sheet(circ(x, y - 32 * k, 14 * k, 15 * k), c, 1.6, shadow=.3)
    sheet(smooth(at([[-9, -33], [-4, -37], [0, -34], [4, -37], [9, -33], [8, -23], [0, -19], [-8, -23]], x, y, k)), '#D9A97C', .7)
    for u in (-4, 4): sheet(circ(x + u * k, y - 30 * k, 1.8 * k), '#2A1A14', 0, edge=0)
    line(smooth(at([[-4, -25], [0, -22.5], [4, -25]], x, y, k), False), '#2A1A14', 1.5 * k, lift=0)
    pine(x - 46 * k, y + 39 * k, 48 * k); pine(x + 48 * k, y + 41 * k, 56 * k)
def serpent(x, y, k):
    g = '#4E8C6A'
    for u, r_ in ((42, 17), (8, 21)):
        t = np.linspace(np.pi, 2 * np.pi, 30); line(np.c_[x + (u + r_ * np.cos(t)) * k, y + r_ * np.sin(t) * k], g, 9.5 * k, lift=1.6, shadow=.3)
        line(np.c_[x + np.linspace(u - r_ - 9, u + r_ + 9, 20) * k, np.full(20, y + 3.5 * k)], '#D8EAE8', 3 * k, lift=.5)
    for a_, b_ in ((-22, -41), (-19, -29), (8, -23), (42, -19)):
        sheet(at([[-5, 3], [0, -9], [5, 2]], x + a_ * k, y + b_ * k, k), '#D9A441', .8)
    line(smooth(at([[-16, 2], [-24, -20], [-22, -40], [-34, -46]], x, y, k), False), g, 10.5 * k, lift=1.6, shadow=.3)
    line(smooth(at([[-52, -44], [-61, -41], [-66, -45]], x, y, k), False), '#B8543C', 1.8 * k, lift=.5)
    sheet(circ(x - 40 * k, y - 47 * k, 13 * k, 9.5 * k), g, 1.2)
    sheet(circ(x - 42 * k, y - 50 * k, 3.6 * k), '#FBF3E2', .3, edge=0); sheet(circ(x - 42.6 * k, y - 50 * k, 2 * k), '#2A1A14', 0, edge=0)
def island(x, y, k):
    sheet(smooth(circ(x, y, 50 * k, 23 * k, 14), n=5), '#C3DEDC', .8, edge=.3)
    sheet(smooth(circ(x, y, 40 * k, 17 * k, 14), n=5), '#EBD29B', 2.0, shadow=.3)
    sheet(smooth(circ(x - 4 * k, y - 3 * k, 25 * k, 9 * k, 12), n=5), '#8FAE7C', 1.0)
    palm(x - 10 * k, y - 6 * k, 46 * k)
    for q in ([[10, -2], [21, 7]], [[21, -2], [10, 7]]): line(np.linspace(*at(q, x, y, k), 8), '#B8543C', 3.2 * k, lift=.4)
    sheet(at([[28, -4], [43, -4], [43, 7], [28, 7]], x, y, k), '#8B6340', 1.0)
    sheet(smooth(at([[28, -4], [30, -9], [35.5, -11], [41, -9], [43, -4]], x, y, k), n=4), '#D9A441', .5)
    sheet(circ(x + 35.5 * k, y - 1 * k, 1.8 * k), '#F8ECD6', 0, edge=0)
def octopus(x, y, k):
    c = '#D9745F'
    for u, v in ((-34, 14), (-22, 30), (-7, 36), (9, 36), (24, 30), (36, 13)):
        line(smooth(at([[u * .3, 2], [u * .7, v * .55], [u, v], [u * 1.22, v - 7]], x, y, k), False), '#C9644F', 7 * k, lift=1.4, shadow=.3)
    sheet(circ(x, y - 12 * k, 20 * k, 22 * k), c, 2.0, shadow=.3)
    for u in (-7, 7):
        sheet(circ(x + u * k, y - 9 * k, 5 * k), '#FBF3E2', .5, edge=0); sheet(circ(x + u * k, y - 8 * k, 2.4 * k), '#2A1A14', 0, edge=0)
    line(smooth(at([[-5, 0], [0, 3.5], [5, 0]], x, y, k), False), '#2A1A14', 1.6 * k, lift=0)

# ------------------------------------------------------------------ placement (lists copied from opt2.py / make_wide.py)
it = []
def put(fn, lo, la, *a, ar='main', **k):
    q = A(lo, la, ar); it.append((q[1], fn, (q[0], q[1]) + a, k))
TR = dict(rainier=(50, 5), hood=(40, 4), shasta=(44, 4), ritter=(52, 5), whitney=(46, 3), glacier=(78, 6), sawtooth=(54, 4), teton=(68, 6), elk=(74, 6), sanjuan=(56, 4), wasatch=(44, 4), sangre=(38, 3))
for lo, la, n in [(-121.6, 46.3, 'rainier'), (-121.8, 43.9, 'hood'), (-122.0, 40.6, 'shasta'), (-119.4, 37.5, 'ritter'), (-117.8, 35.7, 'whitney'), (-114.0, 47.2, 'glacier'),
                  (-114.7, 44.0, 'sawtooth'), (-110.1, 42.7, 'teton'), (-106.3, 38.8, 'elk'), (-107.0, 36.7, 'sanjuan'), (-111.4, 39.9, 'wasatch'), (-105.0, 34.9, 'sangre')]:
    put(peak, lo, la, TR[n][0], TR[n][1], h=.72 if n in ('rainier', 'hood', 'teton', 'shasta') else .6)
for lo, la, ww in [(-83.7, 34.7, 62), (-80.6, 37.3, 60), (-77.6, 40.2, 56), (-74.2, 43.3, 46), (-93.2, 35.0, 48)]: put(hill, lo, la, ww)
put(peak, -71.2, 43.9, 34, 3, snow=False, g='#A9B08F', d='#7F9077')
put(peak, -151.6, 62.0, 84, 7, h=.75, ar='Alaska'); put(peak, -149, 67.5, 74, 3, h=.42, ar='Alaska'); put(forest, -157.2, 60.7, 34, 6, 17, 1., ar='Alaska')
put(peak, -155.5, 19.25, 34, 0, snow=False, g='#B79A80', d='#8E7060', h=.4, ar='Hawaii')
put(mesa, -110.8, 36.8, 34, 21); put(mesa, -108.6, 33.4, 29, 16); put(mesa, -103.6, 30.3, 27, 15); put(mesa, -113.4, 35.2, 26, 14)
for lo, la, z in [(-112.4, 32.5, 21), (-110.4, 31.8, 15), (-114.8, 33.4, 15)]: put(cactus, lo, la, z)
put(bison, -101.4, 44.7, .88); put(bison, -98.4, 43.0, .66, -1); put(bison, -104.0, 43.0, .6); put(geyser, -107.3, 44.4, 24); put(bear, -108.9, 47.0, .62)
put(barn, -94.6, 41.0, 17); put(barn, -86.0, 40.2, 15)
put(field, -96.8, 40.0, 32); put(field, -99.6, 37.0, 32, '#EBCB78'); put(field, -89.3, 39.9, 28, '#D9BE62'); put(field, -98.6, 47.0, 30, '#E0B860')
for lo, la in [(-103.8, 46.8), (-105.6, 45.6), (-100, 40.9), (-102.6, 38.9), (-101.6, 35.2), (-98.4, 34.6), (-100.6, 31.9), (-96.2, 44.6), (-117.2, 40.6), (-115.8, 38.7), (-98.8, 29.6)]: put(grass, lo, la, 9)
for a in [(-123.2, 45.0, 24, 5, 26, 1.), (-123.3, 42.0, 28, 6, 27, 1.), (-117.9, 47.9, 34, 6, 20, 1.), (-94.4, 47.2, 50, 11, 25, 1.), (-90.8, 45.3, 44, 8, 24, .9), (-84.6, 43.4, 34, 7, 23, .8),
          (-69.2, 45.2, 32, 7, 24, 1.), (-94.5, 31.4, 48, 9, 24, .75), (-89.2, 31.5, 46, 9, 24, .7), (-85.4, 32.1, 46, 9, 24, .65), (-81.9, 31.8, 34, 6, 23, .6), (-78.9, 35.0, 34, 6, 23, .7),
          (-86.6, 36.0, 40, 6, 21, .15), (-91.4, 37.4, 38, 6, 21, .2), (-88.2, 33.6, 34, 5, 21, .6), (-83.4, 39.6, 30, 4, 20, .1), (-120.6, 39.4, 24, 4, 18, 1.), (-111.4, 34.0, 28, 4, 16, 1.),
          (-92.8, 43.6, 28, 4, 20, .4), (-75.8, 38.9, 16, 2, 17, .2)]:
    put(forest, *a[:2], *a[2:], ground=False)
for lo, la, z in [(-81.6, 28.2, 21), (-80.7, 25.9, 17), (-82.0, 29.8, 17), (-98, 27.1, 17)]: put(palm, lo, la, z)
for lo, la, ar in [(-156.5, 20.7, 'Hawaii'), (-159.55, 21.95, 'Hawaii'), (-158.0, 21.3, 'Hawaii'), (-64.78, 18.33, VI), (-64.75, 17.72, VI), (-170.75, -14.33, AS)]: put(palm, lo, la, 14, ar=ar)
put(lighthouse, -68.9, 44.4, 23)
# faint far-north woods and ranges
for x, y, z in [(260, 316, 20), (276, 320, 24), (292, 316, 19), (432, 344, 22), (448, 348, 19), (520, 360, 22), (536, 364, 19), (584, 330, 22), (600, 334, 24), (616, 330, 19), (340, 290, 20), (356, 294, 23)]:
    pine(x, y, z, '#AEBB97')
for x, y, ww in [(110, 296, 70), (170, 262, 64)]: peak(x, y, ww, 0, g='#C9C8B2', d='#B6B9AA', sn='#F1EEDF', h=.55)
for q in sorted(it, key=lambda q: q[0]): q[1](*q[2], **q[3])

# margins, only seen by panning
def mforest(x, y, ww, n): forest(x, y, ww / 2 * 2, n, 24, 1.)
for x, y, ww, n in [(-230, -60, 60, 12), (30, -270, 70, 14), (250, -120, 80, 18), (470, -190, 90, 20), (700, -90, 60, 12), (900, -260, 70, 14), (140, -340, 50, 9), (620, -330, 50, 9), (-90, -240, 50, 9)]:
    forest(x, y, ww, n, 24, 1.)
for x, y, ww in [(-160, -300, 80), (560, -90, 70), (820, -150, 90)]: peak(x, y, ww, 3, h=.65, z=16)
marking = True
bigfoot(360, -130, 1.25); serpent(-120, 760, 1.3); island(850, 860, 1.35); octopus(390, 1640, 1.5)
marking = False
whale(46, 852, 1.05); whale(820, 1640, .8); boat(668, 770, 1.0); boat(462, 872, .7); boat(905, 1330, 1.2); boat(-230, 1330, .9)
for x, y, k in [(74, 180, 1.35), (640, 206, 1.3), (372, 190, 1.05), (520, 262, .8), (250, 96, 1.2), (560, 80, 1.4), (90, 60, 1.3), (672, 660, .9), (30, 690, .8), (524, 966, .72), (100, 1150, 1.2),
                (626, 1152, 1.25), (350, 1130, .8), (220, 1400, 1.4), (560, 1420, 1.4), (-250, 330, 1.3), (-120, 1180, 1.0), (850, 420, 1.2), (960, 1150, 1.1), (200, -390, 1.2), (760, -370, 1.0),
                (90, 1780, 1.2), (720, 1700, 1.0), (-200, 1620, .9), (940, 1840, 1.3)]:
    cloud(x, y, k)
for lo, la, k in [(-98.6, 38.9, .62), (-88.3, 38.4, .55), (-117.2, 41.6, .55), (-97.2, 32.6, .55)]: cloud(*A(lo, la), k)

# ------------------------------------------------------------------ night: the same art under moonlight
def moonlight(a):
    """a: rows of the day art, 0..1. The same grade night_wide.py gave the felt art."""
    l = (a @ np.array([.3, .59, .11], np.float32))[..., None]; d = l + (a - l) * .62
    lo, up = hx('#0B1230') / 255, hx('#8E9CCB') / 255
    o = (lo + (up - lo) * np.clip(l, 0, 1) ** 1.7) * .62 + d * np.array([.40, .44, .62], np.float32) * (.25 + .75 * l) * .62
    return o, d

def night(day):
    us = nd.gaussian_filter(land, .4 * S).astype(np.float32)
    other = np.clip(nd.gaussian_filter(anyland, .4 * S) - us, 0, 1).astype(np.float32)
    eggs = nd.gaussian_filter(egg, .2 * S)
    sea = moonlight((hx(SEA) / 255)[None, None, :])[0][0, 0]
    out = np.empty(day.shape, np.uint8)
    for y in range(0, H, 512):                       # in strips, to go easy on memory
        k = slice(y, y + 512)
        a = day[k].astype(np.float32) / 255
        o, d = moonlight(a)
        m = us[k][..., None]
        o = o * (.66 + .30 * m) + m * d * np.array([.08, .14, .10], np.float32)
        # Canada and Mexico stay quiet: a little of them, mostly night sea
        m = other[k][..., None]
        o += m * (sea + (o / .66 * .56 - sea) * .72 - o)
        m = eggs[k][..., None]
        o += m * (np.clip(a * np.array([.56, .62, .82], np.float32), 0, 1) - o) * .75
        out[k] = (np.clip(o, 0, 1) * 255 + .5).astype(np.uint8)
    return out

# ------------------------------------------------------------------ the app's files
COLS, ROWS, BLEED = 4, 8, 3
def write(name, picture, wide):
    im = Image.fromarray(picture)
    tw, th = W // COLS, H // ROWS
    for r in range(ROWS):
        for c in range(COLS):
            im.crop((c * tw, r * th, min(W, (c + 1) * tw + BLEED), min(H, (r + 1) * th + BLEED))).save(f'{OUT}/tiles/{name}-{r}-{c}.webp', quality=86, method=6)
    im.resize((W * 36 // 72, H * 36 // 72), Image.LANCZOS).save(f'{OUT}/{wide}', quality=86, method=6)

os.makedirs(OUT + '/tiles', exist_ok=True)
day = np.clip(canvas + .5, 0, 255).astype(np.uint8)
del canvas
write('day', day, 'us-map-wide.webp')
dark = night(day)
write('night', dark, 'us-map-wide-night.webp')
sea = moonlight((hx(SEA) / 255)[None, None, :])[0][0, 0] * .66
print('sea by day', SEA, 'by night', '#%02X%02X%02X' % tuple(int(v * 255 + .5) for v in np.clip(sea, 0, 1)))
