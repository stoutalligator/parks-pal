"""Builds the review page for measured trails: close-up map with switchbacks, climb profile and the comparison.

    python scripts/park-maps/report.py --work <folder> --out <file.html> [park ...]

Run measure.py first. A recipe entry with "accepted" counts as reviewed.
"""
import argparse, json, math, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from measure import STEP, Lines, hv, resample, resolve
FOOT = ('path', 'footway', 'steps', 'bridleway', 'cycleway', 'track')


def thin(line, metres=4):
    """Drops points that change the shape by less than a few metres, to keep the page small."""
    if len(line) < 3:
        return [[round(x, 5), round(y, 5)] for x, y in line]
    k = math.cos(math.radians(line[0][1])) * 111320
    (ax, ay), (bx, by) = line[0], line[-1]
    dx, dy = (bx - ax) * k, (by - ay) * 110540
    n = math.hypot(dx, dy)
    def off(p):
        px, py = (p[0] - ax) * k, (p[1] - ay) * 110540
        return abs(px * dy - py * dx) / n if n else math.hypot(px, py)
    i = max(range(1, len(line) - 1), key=lambda j: off(line[j]))
    if off(line[i]) <= metres:
        return [[round(ax, 5), round(ay, 5)], [round(bx, 5), round(by, 5)]]
    return thin(line[:i + 1], metres)[:-1] + thin(line[i:], metres)


APART, SHARE = 200, .1  # feet, and share of the line: smaller differences between the two maps do not matter


def usgs_version(t, elements, second):
    """The same hike routed on the second map, or None if that map has nothing comparable (length within 20%)."""
    second.road_cost = 1 if t.get('roads') else 3
    try:
        points = resolve(t['points'], elements)
        line, snapped = second.walk(points, t['shape'] == 'loop')
    except ValueError:
        return None
    length = lambda pts: sum(hv(a, b) for a, b in zip(pts, pts[1:]))
    if snapped >= .1 or len(line) < 2 or not .8 < length(line) / length(t['line']) < 1.2:
        return None
    return line


def parted(line, other):
    """Share of the line more than APART feet from the other line."""
    k = math.cos(math.radians(line[0][1])) * 364000
    flat = lambda p: (p[0] * k, p[1] * 364000)
    segments = list(zip(map(flat, other), map(flat, other[1:])))

    def off(p):
        px, py = flat(p)
        best = 1e9
        for (ax, ay), (bx, by) in segments:
            dx, dy = bx - ax, by - ay
            n = dx * dx + dy * dy
            u = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / n)) if n else 0
            best = min(best, math.hypot(ax + u * dx - px, ay + u * dy - py))
        return best

    samples = resample(line, STEP * 3)
    return sum(off(p) > APART for p in samples) / len(samples)


def near_ways(elements, line):
    lon, lat = [p[0] for p in line], [p[1] for p in line]
    px, py = max((max(lon) - min(lon)) * .35, .004), max((max(lat) - min(lat)) * .35, .003)
    inside = lambda g: min(lon) - px < g['lon'] < max(lon) + px and min(lat) - py < g['lat'] < max(lat) + py
    return [[int(e['tags']['highway'] not in FOOT), thin([(g['lon'], g['lat']) for g in e['geometry']], 8)]
            for e in elements if e['type'] == 'way' and e.get('tags', {}).get('highway') and any(map(inside, e['geometry']))]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('parks', nargs='*', help='default: every park measured in the work folder')
    ap.add_argument('--work', required=True)
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    work = pathlib.Path(a.work)
    data = []
    for park in a.parks or sorted(p.name[:-len('.results.json')] for p in work.glob('*.results.json')):
        elements = json.loads((work / f'{park}.osm.json').read_text(encoding='utf-8'))
        features = json.loads((work / f'{park}.usgs.json').read_text(encoding='utf-8'))
        usgs = [{'type': 'way', 'tags': {'highway': 'path'}, 'geometry': [{'lon': c[0], 'lat': c[1]} for c in part]}
                for f in features if f.get('geometry')
                for part in (f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiLineString' else [f['geometry']['coordinates']])]
        second = Lines([('', False, [(c['lon'], c['lat']) for c in w['geometry']]) for w in usgs])
        recipe = json.loads((HERE / 'trails' / f'{park}.json').read_text(encoding='utf-8'))
        accepted = {t['id']: t.get('accepted', {}) for t in recipe['trails']}
        for r in json.loads((work / f'{park}.results.json').read_text(encoding='utf-8')):
            r['park'] = recipe.get('name') or park.replace('-', ' ').title()
            ok = accepted.get(r['id'], {})
            r['accepted'] = ok.get('why')
            r['lineOk'] = 'line' in ok
            r['review'] = next((t.get('review') for t in recipe['trails'] if t['id'] == r['id']), None)
            if 'error' not in r:
                # Grey network from the same source as the trail line, so the two sit on top of each other.
                r['ways'] = near_ways(elements if r['source'] == 'osm' else usgs, r['line'])
                other = usgs_version(r, elements, second) if r['source'] == 'osm' else None
                gap = parted([tuple(p) for p in r['line']], other) if other and not ok.get('lineChecked') else 0
                r['gap'] = round(gap * 100) if gap >= SHARE else 0
                if r['gap']:
                    r['second'] = [thin(other, 3)]
                r['line'] = thin(r['line'], 3)
                step = max(1, len(r['profile']) // 250)
                r['profile'] = r['profile'][::step] + ([r['profile'][-1]] if (len(r['profile']) - 1) % step else [])
                r['switchbacks'] = [[round(x, 6), round(y, 6)] for x, y in r['switchbacks']]
                r.pop('points', None)
            data.append(r)
    page = (HERE / 'report.html').read_text(encoding='utf-8')
    pathlib.Path(a.out).write_text(page.replace('/*DATA*/[]', json.dumps(data, separators=(',', ':'))).replace('/*NOTES*/[]', (HERE / 'review-notes.json').read_text(encoding='utf-8')), encoding='utf-8')
    print(len(data), 'trails ->', a.out, f'{pathlib.Path(a.out).stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
