"""Measures a park's trails the same way every time and compares them with the published figures.

    python scripts/park-maps/measure.py <park> --work <folder> [trail-id ...]

Reads scripts/park-maps/trails/<park>.json. Downloads map lines and heights into <work> (kept, so reruns are fast)
and writes <work>/<park>.results.json.

A recipe's points are [lon, lat], "way:Name" (the whole of a named path) or the name of a mapped place.
Optional per trail: "canyon": true (walled canyon: take the floor, not the walls), "roads": true (the hike really
does use a road), "accepted": {"why": "...", "miles"/"climb": "published" or "measured"} once a difference is reviewed.
"""
import argparse, hashlib, heapq, json, math, pathlib, sys, time, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'trail-maps'))
from common import graph, hv

STEP = 10 / 1609.344          # miles between height samples (10 m)
SMOOTH = 2                    # samples each side
RISE = 5                      # feet a climb or drop must reach to count; filters height noise
OVERPASS = ['https://overpass.private.coffee/api/interpreter', 'https://overpass-api.de/api/interpreter',
            'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
USGS_LINES = 'https://carto.nationalmap.gov/arcgis/rest/services/transportation/MapServer/37/query'
HEIGHTS = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/getSamples'
FOOT = ('path', 'footway', 'steps', 'bridleway', 'cycleway')


def fetch(url, data, tries=8):
    for k in range(tries):
        at = url[k % len(url)] if isinstance(url, list) else url
        try:
            req = urllib.request.Request(at, urllib.parse.urlencode(data).encode(), {'User-Agent': 'trail-map-builder'})
            out = json.load(urllib.request.urlopen(req, timeout=150))
            if 'error' in out:
                raise OSError(str(out['error'])[:80])
            return out
        except Exception as e:
            print('  retry', str(e)[:70])
            time.sleep(8)
    raise SystemExit(f'download failed: {at}')


def cached(path, make):
    if path.exists():
        return json.loads(path.read_text(encoding='utf-8'))
    out = make()
    path.write_text(json.dumps(out), encoding='utf-8')
    return out


def osm(bb):
    box = f'{bb[1]},{bb[0]},{bb[3]},{bb[2]}'
    q = f'''[out:json][timeout:120];(way["highway"]({box});node["name"]["tourism"]({box});node["name"]["highway"="trailhead"]({box});
node["name"]["information"="trailhead"]({box});node["name"]["natural"]({box}););out geom;'''
    return fetch(OVERPASS, {'data': q})['elements']


def usgs(bb):
    found = []
    while True:
        d = fetch(USGS_LINES, dict(geometry=','.join(map(str, bb)), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326,
                                    spatialRel='esriSpatialRelIntersects', outFields='name', f='geojson', where='1=1',
                                    resultOffset=len(found), resultRecordCount=1000))
        found += d['features']
        if len(d['features']) < 1000:
            return found


class Lines:
    """One map source as a routable network."""

    road_cost = 3

    def __init__(self, rows):  # rows: (name, is_road, points)
        self.names, lines = {}, []
        for name, road, pts in rows:
            pts = [(round(a, 6), round(b, 6)) for a, b in pts]
            lines.append(pts)
            for a, b in zip(pts, pts[1:]):
                self.names[frozenset((a, b))] = (name, road)
        self.G = graph(lines)
        self.cells = {}  # nearby segments, for comparing lines
        for pts in lines:
            for a, b in zip(pts, pts[1:]):
                x, y = int(a[0] / .004), int(a[1] / .004)
                for i in (x - 1, x, x + 1):
                    for j in (y - 1, y, y + 1):
                        self.cells.setdefault((i, j), []).append((a, b))

    def near(self, p):
        return min(self.G, key=lambda n: hv(n, p))

    def route(self, a, b, used):
        """Shortest way from a to b, preferring paths over roads and ground not yet walked."""
        Q, D, P = [(0, a)], {a: 0}, {}
        while Q:
            d, n = heapq.heappop(Q)
            if n == b:
                break
            for m, w in self.G[n].items():
                _, road = self.names.get(frozenset((n, m)), ('', False))
                c = d + w * (self.road_cost if road else 1) * (6 if frozenset((n, m)) in used else 1)
                if c < D.get(m, 1e9):
                    D[m], P[m] = c, n
                    heapq.heappush(Q, (c, m))
        if a != b and b not in P:
            raise ValueError('no connected line')
        r = [b]
        while r[-1] != a:
            r.append(P[r[-1]])
        return r[::-1]

    def walk(self, points, loop):
        line, snapped = [], 0
        for a, b in zip(points, points[1:]):
            na, nb = self.near(a), self.near(b)
            snapped = max(snapped, hv(a, na), hv(b, nb))
            used = {frozenset(s) for s in zip(line, line[1:])} if loop else set()
            leg = self.route(na, nb, used)
            line += leg if not line else leg[1:]
        return line, snapped


def resolve(points, elements):
    """Turns "way:Name" and place names into coordinates."""
    out = []
    for p in points:
        if not isinstance(p, str):
            out.append(tuple(p))
        elif p.startswith('way:'):
            name = p[4:]
            pts = [(g['lon'], g['lat']) for e in elements if e['type'] == 'way' and e.get('tags', {}).get('name') == name for g in e['geometry']]
            if not pts:
                raise ValueError(f'no mapped path named {name}')
            if out:  # carry on to the far end of the path
                out.append(max(pts, key=lambda q: hv(out[-1], q)))
            else:    # both ends, starting from the one nearest a road
                roads = [(g['lon'], g['lat']) for e in elements if e['type'] == 'way' and e.get('tags', {}).get('highway') not in FOOT for g in e['geometry']]
                a = max(pts, key=lambda q: hv(pts[0], q))
                b = max(pts, key=lambda q: hv(a, q))
                off = lambda q: min((hv(q, r) for r in roads), default=0)
                out += [a, b] if off(a) <= off(b) else [b, a]
        else:
            hit = [e for e in elements if e['type'] == 'node' and e.get('tags', {}).get('name') == p]
            if not hit:
                raise ValueError(f'no mapped place named {p}')
            out.append((hit[0]['lon'], hit[0]['lat']))
    return out


def resample(line, step):
    out, carry = [line[0]], 0
    for a, b in zip(line, line[1:]):
        d, at = hv(a, b), step - carry
        while at <= d:
            out.append((a[0] + (b[0] - a[0]) * at / d, a[1] + (b[1] - a[1]) * at / d))
            at += step
        carry = (carry + d) % step
    if out[-1] != line[-1]:
        out.append(line[-1])
    return out


def heights(points):
    feet = []
    for i in range(0, len(points), 400):
        part = points[i:i + 400]
        d = fetch(HEIGHTS, dict(geometry=json.dumps({'points': part, 'spatialReference': {'wkid': 4326}}),
                                 geometryType='esriGeometryMultipoint', returnFirstValueOnly='true', f='json'))
        got = {s['locationId']: float(s['value']) * 3.28084 for s in d['samples'] if s['value'] not in ('NoData', None)}
        feet += [got.get(j) for j in range(len(part))]
    last = next((v for v in feet if v is not None), 0)
    for i, v in enumerate(feet):
        last = feet[i] = last if v is None else v
    return feet


def clean(e, canyon):
    """Takes out height-grid errors: a jump at a cliff-edge end point, and walls picked up in a slot canyon."""
    e = list(e)
    for order in (range(3, -1, -1), range(len(e) - 4, len(e))):
        for i in order:
            j = i + 1 if i < len(e) / 2 else i - 1
            if 0 <= i < len(e) and 0 <= j < len(e) and abs(e[i] - e[j]) > 40:
                e[i] = e[j]
    if canyon:
        e = [min(e[max(0, i - 15):i + 16]) for i in range(len(e))]
    return e


def rises(e):
    """Every climb and every drop of at least RISE feet."""
    pad = [e[0]] * SMOOTH + e + [e[-1]] * SMOOTH
    s = [sum(pad[i:i + 2 * SMOOTH + 1]) / (2 * SMOOTH + 1) for i in range(len(e))]
    up = down = 0
    ref = s[0]
    for v in s:
        if v - ref > RISE:
            up, ref = up + v - ref, v
        elif ref - v > RISE:
            down, ref = down + ref - v, v
    return up, down, s


def switchbacks(line):
    """Places where the trail doubles back hard: a turn of 120 degrees or more within about 15 m each side."""
    pts = resample(line, 5 / 1609.344)
    k, found, last = 3, [], -10
    for i in range(k, len(pts) - k):
        c = math.cos(math.radians(pts[i][1]))
        a = ((pts[i][0] - pts[i - k][0]) * c, pts[i][1] - pts[i - k][1])
        b = ((pts[i + k][0] - pts[i][0]) * c, pts[i + k][1] - pts[i][1])
        n = math.hypot(*a) * math.hypot(*b)
        if n and i - last > k and math.degrees(math.acos(max(-1, min(1, (a[0] * b[0] + a[1] * b[1]) / n)))) >= 120:
            found.append(pts[i])
            last = i
    return found


def strays(line, other):
    """How much of the line has no line in the second map within 100 ft (but one within 600 ft), as a share."""
    far = seen = 0
    for p in resample(line, STEP * 3):
        k = math.cos(math.radians(p[1])) * 364000
        best = 1e9
        for a, b in other.cells.get((int(p[0] / .004), int(p[1] / .004)), ()):
            ax, ay = (a[0] - p[0]) * k, (a[1] - p[1]) * 364000
            dx, dy = (b[0] - a[0]) * k, (b[1] - a[1]) * 364000
            n = dx * dx + dy * dy
            u = max(0, min(1, -(ax * dx + ay * dy) / n)) if n else 0
            best = min(best, math.hypot(ax + u * dx, ay + u * dy))
        if best < 600:
            seen += 1
            far += best > 100
    return far / seen if seen else 0


def measure(t, sources, elements, store):
    points = resolve(t['points'], elements)
    loop = t['shape'] == 'loop'
    lines = {}
    for name, net in sources.items():
        net.road_cost = 1 if t.get('roads') else 3
        try:
            line, snapped = net.walk(points, loop)
            if snapped < .1 and len(line) > 1:
                lines[name] = (line, sum(hv(a, b) for a, b in zip(line, line[1:])))
        except ValueError:
            pass
    if not lines:
        return dict(t, error='neither source has a connected line')
    double = 2 if t['shape'] == 'outAndBack' else 1
    pub = t['published']

    # OpenStreetMap is also the trail network drawn on the map, so the line sits exactly on it. USGS only
    # stands in where OpenStreetMap has a gap; otherwise its length is kept as a second opinion.
    pick = 'osm' if 'osm' in lines else 'usgs'
    line, one = lines[pick]
    pts = resample(line, STEP)
    raw = cached(store / (hashlib.md5(json.dumps(pts).encode()).hexdigest() + '.json'), lambda: heights(pts))  # kept for retuning
    up, down, smooth = rises(clean(raw, t.get('canyon')))
    climb = up + down if t['shape'] == 'outAndBack' else up
    miles = one * double
    checks = {}
    if pub.get('miles'):
        off = miles - pub['miles']
        checks['miles'] = 'matches' if abs(off) <= max(.15, .1 * pub['miles']) else 'differs'
    if pub.get('climb') is not None:
        checks['climb'] = 'matches' if abs(climb - pub['climb']) <= max(100, .25 * pub['climb']) else 'differs'
    stray = strays(line, sources['usgs']) if pick == 'osm' and 'usgs' in sources else 0
    if stray > .1:
        checks['line'] = 'differs'
    ok = t.get('accepted', {})
    # Elevation gain is always our own sum of every uphill; a published climb only checks the heights look right.
    published = pub.get('miles') is not None and (ok.get('miles') == 'published' or (ok.get('miles') is None and checks.get('miles') == 'matches'))
    use = dict(miles=pub['miles'] if published else round(miles, 1), milesFrom=pub.get('source') if published else 'map',
               climb=round(climb), climbFrom='measured')
    return dict(
        t, source=pick, miles=round(miles, 2), climb=round(climb), strays=round(stray * 100),
        others={k: round(v[1] * double, 2) for k, v in lines.items() if k != pick},
        switchbacks=switchbacks(line), longestStraightFt=round(max(hv(a, b) for a, b in zip(line, line[1:])) * 5280),
        line=line, profile=[[round(i * STEP, 3), round(v)] for i, v in enumerate(smooth)],
        checks=checks, use=use)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('park')
    ap.add_argument('trails', nargs='*')
    ap.add_argument('--work', required=True)
    a = ap.parse_args()
    work = pathlib.Path(a.work)
    (work / 'heights').mkdir(parents=True, exist_ok=True)
    recipe = json.loads((HERE / 'trails' / f'{a.park}.json').read_text(encoding='utf-8'))
    bb = recipe['bbox']
    elements = cached(work / f'{a.park}.osm.json', lambda: osm(bb))
    features = cached(work / f'{a.park}.usgs.json', lambda: usgs(bb))
    sources = {
        'osm': Lines([(e.get('tags', {}).get('name', ''), e['tags'].get('highway') not in FOOT, [(g['lon'], g['lat']) for g in e['geometry']])
                      for e in elements if e['type'] == 'way' and e.get('tags', {}).get('highway') and e['tags'].get('access') != 'private']),
        'usgs': Lines([(f['properties'].get('name'), False, [tuple(c[:2]) for c in part])
                       for f in features if f.get('geometry')
                       for part in (f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiLineString' else [f['geometry']['coordinates']])]),
    }
    out = work / f'{a.park}.results.json'
    done = {r['id']: r for r in json.loads(out.read_text(encoding='utf-8'))} if a.trails and out.exists() else {}
    for t in recipe['trails']:
        if a.trails and t['id'] not in a.trails:
            continue
        try:
            r = measure(t, sources, elements, work / 'heights')
        except ValueError as err:
            r = dict(t, error=str(err))
        done[t['id']] = r
        if 'error' in r:
            print(f"{t['id']:22} FAILED {r['error']}")
            continue
        p = t['published']
        print(f"{t['id']:22} {r['source']:4} miles {r['miles']:5} vs {p.get('miles', '-')!s:5} {r['checks'].get('miles', ''):8}"
              f" climb {r['climb']:5} vs {p.get('climb', '-')!s:5} {r['checks'].get('climb', ''):8} turns {len(r['switchbacks'])} off-line {r['strays']}%")
    out.write_text(json.dumps([done[t['id']] for t in recipe['trails'] if t['id'] in done]), encoding='utf-8')


if __name__ == '__main__':
    main()
