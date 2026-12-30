"""Joins one park's trail lines into its named routes and renders each route's terrain image and elevation samples.

Run from the working folder used by fetch.py:  python <repo>/scripts/trail-maps/maps.py <park> [trail ...]
Writes ./<park>/data.json and prints figures to check each route against.
"""
import base64, concurrent.futures, hashlib, io, json, math, pathlib, sys, time, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import config, load, hv, ln, parts, graph, route

park = sys.argv[1]
only = sys.argv[2:]
cfg = config(park)
work = pathlib.Path(park)

def lines(name):
    path = work / f'{name}.json'
    return [(f['properties'], l) for f in (load(path) if path.exists() else []) if f.get('geometry') for l in parts(f) if len(l) > 1]

# Trail lines by source: USGS first, then the fallbacks (NPS public trails, then OpenStreetMap).
POOLS = {
    'usgs': [(p.get('name'), l) for p, l in lines('trails')],
    'nps': [(p.get('TRLNAME'), l) for p, l in lines('nps_trails')],
    'osm': [(p.get('name'), l) for p, l in lines('osm')],
}
TR = POOLS['usgs']
RV = [l for _, l in lines('river')]
RD = [l for _, l in lines('roads')]
ROAD_POINTS = [q for l in RD for q in l]
SOURCE = {frozenset(seg) for l in [l for pool in POOLS.values() for _, l in pool] + RV + RD for seg in zip(l, l[1:])}

def sources(spec):
    """Which of the trail sources a route's legs draw on."""
    return {n.split(':', 1)[0] if n[:4] in ('nps:', 'osm:') else spec.get('src', 'usgs')
            for names, _ in spec.get('legs', []) if names not in ('river', 'roads') for n in names}

def build(spec):
    """The route's points, plus notes on how far waypoints snapped and how much was joined across breaks."""
    out, notes = [], []
    for names, pts in spec['legs']:
        bridges = set()
        if names in ('river', 'roads'):
            pool = RV if names == 'river' else RD
        else:
            pool = []
            for name in names:
                src, _, bare = name.partition(':') if name.startswith(('nps:', 'osm:', 'usgs:')) else (spec.get('src', 'usgs'), '', name)
                pool += [l for n, l in POOLS[src] if bare == '*' or (n or '') == bare]
            # Breaks the park config closes by hand (short, and listed in the notes).
            pool += [[tuple(a), tuple(b)] for a, b in spec.get('joins', [])]
        G = graph(pool, bridges)
        for p in pts:
            off = hv(p, min(G, key=lambda n: hv(n, p)))
            if off > .03:
                notes.append(f'waypoint {p} snapped {off:.2f} mi')
        leg = []
        for a, b in zip(pts, pts[1:]):
            r = route(G, a, b)
            for x, y in zip(r, r[1:]):
                if frozenset((x, y)) in bridges:
                    notes.append(f'bridged {hv(x, y) * 5280:.0f} ft at {x}')
            leg += r if not leg else r[1:]
        # A leg that doesn't start where the last one ended is joined by a straight line (see biggest jump).
        out += leg[1:] if out and leg[0] == out[-1] else leg
    if 'extend' in spec:  # carry on up a river until the published distance is reached
        rv = route(graph(RV), *spec['extend'])
        for q in rv:
            if ln(out) >= spec['miles']:
                break
            out.append(q)
    # Every step should be a piece of a USGS line, or a break of a few hundred feet at most.
    for a, b in zip(out, out[1:]):
        if a != b and frozenset((a, b)) not in SOURCE and hv(a, b) > .04:
            notes.append(f'JUMP: {hv(a, b) * 5280:.0f} ft straight line from {a} to {b}')
    notes += [f'joined {hv(a, b) * 5280:.0f} ft gap at {tuple(a)}' for a, b in spec.get('joins', [])]
    return out, notes

U = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage'
CACHE = work / 'dem'
CACHE.mkdir(parents=True, exist_ok=True)

def get(p):
    size = '' if p['size'].startswith(f'{W},') else '-' + p['size'].replace(',', 'x')
    key = CACHE / (p['bbox'].replace(',', '_') + size + '-' + p['format'] + '.bin')
    if key.exists():
        return key.read_bytes()
    for k in range(6):
        try:
            b = urllib.request.urlopen(U + '?' + urllib.parse.urlencode(p), timeout=100).read()
            Image.open(io.BytesIO(b)).load()
            key.write_bytes(b)
            return b
        except Exception as e:
            print('retry', str(e)[:80])
            time.sleep(6)
    raise SystemExit('dem failed')

def hexc(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

# Sheets of cut paper, low ground to high.
SHEETS_OF_PAPER = ['#8FAE7C', '#A9C08C', '#C3D09F', '#DDDCB0', '#EBD9AE', '#E9C796', '#F1DDBB']
WATER = '#A9CBD0'

def paint_lakes(im, px, lakes):
    """Fills lakes (and their islands, as holes) onto the terrain."""
    big = (im.width * 3, im.height * 3)
    mask = Image.new('L', big, 0)
    for f in lakes:
        g = f['geometry']
        for poly in (g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]):
            one = Image.new('L', big, 0)
            draw = ImageDraw.Draw(one)
            for i, ring in enumerate(poly):
                pts = [tuple(3 * v for v in px(c)) for c in ring]
                draw.polygon(pts, fill=0 if i else 255)
            mask.paste(255, (0, 0), one)
    im.paste(Image.new('RGB', im.size, WATER), (0, 0), mask.resize(im.size, Image.LANCZOS))
    return im

W, H = 720, 600
# The full-screen map (src/components/TrailMap.tsx) on the phones it has to fill: box width and height, and the
# top inset it keeps clear; then the heights its pull-up sheet takes. Keep ROOM and MAX_ZOOM the same as there.
SCREENS = [(375, 595, 76), (375, 706, 106), (390, 738, 103), (430, 826, 115)]
SHEETS = [300, 345]
ROOM, MAX_ZOOM = 70, 1.2
# The sheet always hides at least this much of the bottom, even pulled down.
HIDDEN = 100
# Art pixels per map unit.
DETAIL, DETAIL_PLAIN, MOST_PIXELS = 1.15, .9, 2_700_000
# Height samples per art pixel.
SAMPLE = .4

def extent(xs, ys):
    """The part of map space the art must cover: the 720x600 card plus everything a phone screen can show."""
    left, right, top, bottom = min(xs), max(xs), min(ys), max(ys)
    x0, y0, x1, y1 = 0, 0, W, H
    for w, h, inset in SCREENS:
        for sheet in SHEETS:
            clear = h - inset - sheet
            s = min(w / (right - left + ROOM), clear / (bottom - top + ROOM), MAX_ZOOM)
            x, y = w / 2 - (left + right) / 2 * s, inset + clear / 2 - (top + bottom) / 2 * s
            x0, y0 = min(x0, -x / s), min(y0, -y / s)
            x1, y1 = max(x1, (w - x) / s), max(y1, (h - HIDDEN - y) / s)
    return [math.floor(x0) - 4, math.floor(y0) - 4, math.ceil(x1 - x0) + 8, math.ceil(y1 - y0) + 8]

NAMED_RIVERS = "gnis_name LIKE '%River%'"
MAP = 'https://carto.nationalmap.gov/arcgis/rest/services/transportation/MapServer/37/query'
NHD = 'https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/'

def layer(url, bb, where):
    """Features of one map layer inside a box, kept in ./<park>/bg/."""
    base = dict(geometry=','.join(f'{v:.5f}' for v in bb), geometryType='esriGeometryEnvelope', inSR=4326,
                spatialRel='esriSpatialRelIntersects', outFields='objectid', outSR=4326, f='geojson', where=where,
                geometryPrecision=5, maxAllowableOffset=f'{(bb[2] - bb[0]) / 1500:.7f}')
    key = work / 'bg' / (hashlib.md5((url + json.dumps(base)).encode()).hexdigest() + '.json')
    if key.exists():
        return load(key)
    found = []
    while True:
        for k in range(6):
            try:
                d = json.loads(urllib.request.urlopen(url + '?' + urllib.parse.urlencode(dict(base, resultOffset=len(found), resultRecordCount=1000)), timeout=100).read())
                page = d['features']
                break
            except Exception as e:
                print('retry', str(e)[:80])
                time.sleep(6)
        else:
            raise SystemExit('failed ' + url)
        found += page
        if not page or (len(page) < 1000 and not d.get('exceededTransferLimit') and not d.get('properties', {}).get('exceededTransferLimit')):
            break
    key.parent.mkdir(exist_ok=True)
    key.write_text(json.dumps(found))
    return found

def dem_request(bb, width):
    return dict(bbox=','.join(map(str, bb)), bboxSR=4326, imageSR=4326,
                size=f'{width},{max(1, round(width * (bb[3] - bb[1]) / (bb[2] - bb[0])))}', f='image')

def elevation(req):
    """Heights in feet. The server leaves out tiles that are all sea, which Pillow would fill with junk."""
    data = get(dict(req, format='tiff', pixelType='F32'))
    im = Image.open(io.BytesIO(data))
    tags = im.tag_v2
    if 322 not in tags:
        return np.asarray(im).astype(float) * 3.28084
    (w, h), tw, th = im.size, tags[322], tags[323]
    out = np.full((h, w), -9999.0)
    order = '<' if data[:2] == b'II' else '>'
    for i, (at, count) in enumerate(zip(tags[324], tags[325])):
        if count:
            y, x = divmod(i, -(-w // tw)); y *= th; x *= tw
            out[y:y + th, x:x + tw] = np.frombuffer(data, order + 'f4', tw * th, at).reshape(th, tw)[:h - y, :w - x]
    return out * 3.28084

def soften(a, n):
    """Mean over a square reaching n samples each way."""
    near = np.pad(a, n, mode='edge'); c = np.cumsum(np.cumsum(np.pad(near, ((1, 0), (1, 0))), 0), 1); k = 2 * n + 1
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / k ** 2

def stack(z, low, high):
    """Height as stacked sheets of paper: each higher sheet has a lit edge and throws a shadow down and right."""
    band = np.floor(np.clip((z - low) / (high - low), 0, .999) * len(SHEETS_OF_PAPER)).astype(int)
    img = np.array([hexc(c) for c in SHEETS_OF_PAPER])[band]
    def shifted(d):
        return np.pad(band, ((d, 0), (d, 0)), mode='edge')[:band.shape[0], :band.shape[1]]
    shadow = np.zeros(band.shape)
    for d in range(2, 15, 2):
        shadow = np.maximum(shadow, (shifted(d) > band) * (1 - d / 16))
    img = img * (1 - .3 * shadow)[..., None] + ((band > shifted(2)) * 26)[..., None]
    return Image.fromarray(np.clip(img, 0, 255).astype('uint8'))

def terrain(bb, size, low, high, plain):
    """The paper terrain picture of a geographic box, size pixels big."""
    # Heights are asked for much coarser than the picture, so the sheets have simple cut edges.
    req = dem_request(bb, round(size[0] * SAMPLE))
    dem = elevation(req)
    gone = ~np.isfinite(dem) | (dem < -1000)
    dem = np.where(gone, low, dem)
    z = Image.fromarray(soften(soften(dem, 4), 4).astype('float32'), 'F')
    im = stack(np.asarray(z.resize(size, Image.BICUBIC)).astype(float), low, high)
    px = lambda q: ((q[0] - bb[0]) / (bb[2] - bb[0]) * size[0], (bb[3] - q[1]) / (bb[3] - bb[1]) * size[1])
    if getattr(cfg, 'SEA', False):
        sea = Image.fromarray(np.where((dem <= .5) | gone, 255, 0).astype('uint8')).filter(ImageFilter.MedianFilter(3))
        im.paste(Image.new('RGB', im.size, WATER), (0, 0), sea.resize(im.size, Image.LANCZOS))
    if getattr(cfg, 'LAKES', False):
        paint_lakes(im, px, layer(NHD + '12/query', bb, 'areasqkm>0.005'))
    return im

def thin(pts, tol):
    """Drops points that sit within tol map units of the line through their neighbours."""
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0]), np.array(pts[-1])
    rel = np.array(pts) - a
    ab = b - a
    t = np.clip(rel @ ab / ((ab @ ab) or 1), 0, 1)
    off = np.hypot(*(rel - t[:, None] * ab).T)
    i = int(off.argmax())
    if off[i] <= tol:
        return [pts[0], pts[-1]]
    return thin(pts[:i + 1], tol)[:-1] + thin(pts[i:], tol)

def render(k, spec, path):
    plain = spec['type'] == 'mapOnly'
    if plain:  # no line: a few miles of country around the spot
        lng, lat = spec['pin']
        hy = spec.get('span', 1.8) / 69.0; wx = hy * W / H; cx, cy = lng, lat
        c = math.cos(math.radians(cy))
    else:
        xs = [a for a, b in path]; ys = [b for a, b in path]
        cx = (min(xs) + max(xs)) / 2; cy = (min(ys) + max(ys)) / 2
        c = math.cos(math.radians(cy))
        wx = (max(xs) - min(xs)) * c; hy = max(ys) - min(ys)
        hy = max(hy * 1.22, wx * 1.22 * H / W, .008); wx = hy * W / H
    bb = (cx - wx / c / 2, cy - hy / 2, cx + wx / c / 2, cy + hy / 2)
    px = lambda q: ((q[0] - bb[0]) / (bb[2] - bb[0]) * W, (bb[3] - q[1]) / (bb[3] - bb[1]) * H)

    # Elevation of the card's own area: the profile is read from it and it sets the colour range.
    dem = elevation(dem_request(bb, W))
    H2, W2 = dem.shape
    real = dem[np.isfinite(dem) & (dem > -1000)]
    if getattr(cfg, 'SEA', False) and (real > .5).any():
        real = real[real > .5]
    low, high = (np.percentile(real, 2), np.percentile(real, 98)) if real.size else (0, 1)
    high = max(high, low + getattr(cfg, 'RELIEF', 1e-9))

    if plain:
        route_box = (160, 560), (100, 500)
    else:
        at = [px(q) for q in path]
        route_box = [p[0] for p in at], [p[1] for p in at]
    art = extent(*route_box)
    detail = DETAIL_PLAIN if plain else DETAIL
    detail = min(detail, (MOST_PIXELS / (art[2] * art[3])) ** .5)
    wide = (bb[2] - bb[0]) / W; tall = (bb[3] - bb[1]) / H
    ab = (bb[0] + art[0] * wide, bb[3] - (art[1] + art[3]) * tall, bb[0] + (art[0] + art[2]) * wide, bb[3] - art[1] * tall)
    im = terrain(ab, (round(art[2] * detail), round(art[3] * detail)), low, high, plain)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=55, method=6)

    inside = lambda q: ab[0] < q[0] < ab[2] and ab[1] < q[1] < ab[3]
    def seen(l):
        """The parts of a background line that reach the picture."""
        keep = [inside(q) or (i > 0 and inside(l[i - 1])) or (i + 1 < len(l) and inside(l[i + 1])) for i, q in enumerate(l)]
        runs, run = [], []
        for q, k_ in zip(l, keep):
            if k_:
                run.append(q)
            elif run:
                runs.append(run); run = []
        if run:
            runs.append(run)
        return [r for r in runs if len(r) > 1]

    def d(l, tol=0):
        o = [px(q) for q in l]
        if tol:
            o = thin(o, tol)
        return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in o)

    # Lines behind the route: every trail in the picture, and its named rivers.
    other = [l for f in layer(MAP, ab, '1=1') if f.get('geometry') for l in parts(f) if len(l) > 1]
    names = getattr(cfg, 'RIVERS', None)
    where = 'gnis_name IN (' + ','.join("'" + n.replace("'", "''") + "'" for n in names) + ')' if names else NAMED_RIVERS
    rivers = [l for f in layer(NHD + '6/query', ab, where) if f.get('geometry') for l in parts(f) if len(l) > 1]
    scale = max(1, art[2] / W)
    behind = dict(other=[d(r, 1.8 * scale) for l in other for r in seen(l)], river=[d(r, 1.8 * scale) for l in rivers for r in seen(l)])
    out = dict(img='data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(), art=art, **behind)
    if plain:
        return dict(out, path='', loop=[], s=[], head=list(spec['pin']))

    # samples every ~1/150 of the route
    cum = [0]
    for a, bq in zip(path, path[1:]):
        cum.append(cum[-1] + hv(a, bq))
    L = cum[-1]; S = []
    for i in range(161):
        s = L * i / 160
        j = min(max(np.searchsorted(cum, s, 'right') - 1, 0), len(path) - 2)
        f = (s - cum[j]) / ((cum[j + 1] - cum[j]) or 1)
        q = (path[j][0] + (path[j + 1][0] - path[j][0]) * f, path[j][1] + (path[j + 1][1] - path[j][1]) * f)
        x, y = px(q); gy = y * H2 / H; gx = x * W2 / W
        S.append([s, float(dem[min(max(int(gy), 0), H2 - 1), min(max(int(gx), 0), W2 - 1)]), x, y])
    e = np.array([s[1] for s in S])
    e = np.where(np.isfinite(e) & (e > -1000), e, 0)
    e = np.convolve(np.pad(e, 3, mode='edge'), np.ones(7) / 7, 'valid')
    up = down = 0; ref = e[0]
    for v in e:
        if v - ref > 15:
            up += v - ref; ref = v
        elif ref - v > 15:
            down += ref - v; ref = v
    spurs = [l for n, l in TR if 'loop' in spec and n == spec['loop'][0] and ln(l) < spec['loop'][1]]
    total = 2 * L if spec['type'] == 'outAndBack' else L
    total += sum(ln(l) for l in spurs)
    mi = (bb[3] - bb[1]) * 69.0
    return dict(out, path=d(path), loop=[d(l) for l in spurs],
                s=[[round(s[0], 3), round(float(v)), round(float(s[2]), 1), round(float(s[3]), 1)] for s, v in zip(S, e)],
                head=list(path[0]), end=list(path[-1]),
                oneway=round(L, 2), mapped=round(total, 2), up=round(float(up)), down=round(float(down)), scale=round(H / mi, 1),
                gap=round(max(hv(a, bq) for a, bq in zip(path, path[1:])), 2))

def one(item):
    k, spec = item
    if spec['type'] == 'mapOnly':
        return k, spec, render(k, spec, []), []
    try:
        path, notes = build(spec)
    except ValueError as err:
        print(k, 'FAILED', err)
        return k, spec, None, []
    d = render(k, spec, path)
    d['sources'] = sorted(sources(spec))
    return k, spec, d, notes

out = work / 'data.json'
data = load(out) if only and out.exists() else {}
todo = [(k, spec) for k, spec in cfg.TRAILS.items() if not only or k in only]
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    for k, spec, d, notes in pool.map(one, todo):
        if d is None:
            continue
        data[k] = d
        kb = len(d['img']) * 3 // 4000
        if spec['type'] == 'mapOnly':
            print(k, 'map only', kb, 'KB')
            continue
        mapped, want = d['mapped'], spec['miles'] * (2 if spec['type'] == 'outAndBack' else 1)
        print(k, f"mapped {mapped} (config {round(want, 2)}, {100 * (mapped / want - 1):+.0f}%) oneway {d['oneway']} up {d['up']} down {d['down']} biggest jump {d['gap']}", kb, 'KB')
        path0, path1 = d['head'], d['end']
        road = min((hv(path0, q) for q in ROAD_POINTS), default=None)
        print('   head', path0[::-1], 'end', path1[::-1], '' if road is None else f'head to road vertex {road * 5280:.0f} ft')
        for n in dict.fromkeys(notes):
            print('  ', n)
with open(out, 'w') as f:
    json.dump(data, f)
