"""OpenStreetMap and USGS trail lines for every area of a park, merged, as GeoJSON-like features network.py reads.

    python scripts/nps-trails/download.py <areas.json> <park code> <work folder>

areas.json: {park code: {area name: [west, south, east, north]}}. Writes <code>.osm.json and <code>.usgs.json.
"""
import json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'park-maps'))
import measure as m

areas, code, work = sys.argv[1:]
work = pathlib.Path(work)
work.mkdir(parents=True, exist_ok=True)
osm, usgs, seen = [], [], set()
for name, bb in json.loads(pathlib.Path(areas).read_text(encoding='utf-8'))[code].items():
    stem = f'{code}-{name.lower().replace(" ", "-")}'
    elements = m.cached(work / f'{stem}.osm.raw.json', lambda: m.osm(bb))
    for e in elements:
        tags = e.get('tags', {})
        if e['type'] != 'way' or e['id'] in seen or not tags.get('highway') or tags['highway'] in ('proposed', 'construction') \
                or tags.get('access') == 'private':
            continue
        seen.add(e['id'])
        osm.append(dict(properties=dict(name=tags.get('name', ''), highway=tags['highway']),
                        geometry=dict(type='LineString', coordinates=[[g['lon'], g['lat']] for g in e['geometry']])))
    found = m.cached(work / f'{stem}.usgs.raw.json', lambda: m.usgs(bb))
    usgs += found
    print(code, name, len(elements), 'OSM elements,', len(found), 'USGS lines', flush=True)
(work / f'{code}.osm.json').write_text(json.dumps(osm), encoding='utf-8')
(work / f'{code}.usgs.json').write_text(json.dumps(usgs), encoding='utf-8')
