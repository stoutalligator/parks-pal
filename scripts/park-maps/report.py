"""Builds the review page for measured trails: close-up map with switchbacks, climb profile and the comparison.

    python scripts/park-maps/report.py --work <folder> --out <file.html> [park ...]

Run measure.py first. A recipe entry with "accepted" counts as reviewed.
"""
import argparse, json, math, pathlib

HERE = pathlib.Path(__file__).resolve().parent
FOOT = ('path', 'footway', 'steps', 'bridleway', 'cycleway', 'track')


def near_ways(elements, line):
    lon, lat = [p[0] for p in line], [p[1] for p in line]
    px, py = max((max(lon) - min(lon)) * .35, .004), max((max(lat) - min(lat)) * .35, .003)
    inside = lambda g: min(lon) - px < g['lon'] < max(lon) + px and min(lat) - py < g['lat'] < max(lat) + py
    return [[int(e['tags']['highway'] not in FOOT), [[round(g['lon'], 5), round(g['lat'], 5)] for g in e['geometry']]]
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
        recipe = json.loads((HERE / 'trails' / f'{park}.json').read_text(encoding='utf-8'))
        accepted = {t['id']: t.get('accepted', {}) for t in recipe['trails']}
        for r in json.loads((work / f'{park}.results.json').read_text(encoding='utf-8')):
            r['park'] = recipe.get('name') or park.replace('-', ' ').title()
            ok = accepted.get(r['id'], {})
            r['accepted'] = ok.get('why')
            r['lineOk'] = 'line' in ok
            if 'error' not in r:
                # Grey network from the same source as the trail line, so the two sit on top of each other.
                r['ways'] = near_ways(elements if r['source'] == 'osm' else usgs, r['line'])
                r['line'] = [[round(x, 6), round(y, 6)] for x, y in r['line']]
                r['switchbacks'] = [[round(x, 6), round(y, 6)] for x, y in r['switchbacks']]
                r.pop('points', None)
            data.append(r)
    page = (HERE / 'report.html').read_text(encoding='utf-8')
    pathlib.Path(a.out).write_text(page.replace('/*DATA*/[]', json.dumps(data, separators=(',', ':'))), encoding='utf-8')
    print(len(data), 'trails ->', a.out, f'{pathlib.Path(a.out).stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
