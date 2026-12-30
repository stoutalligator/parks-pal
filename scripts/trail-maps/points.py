"""Lists each route's start, end, the named places it passes and any stretch it walks twice.

Run from the working folder used by fetch.py:  python <repo>/scripts/trail-maps/points.py [park ...]
Writes scripts/trail-maps/trail-points.json. Places are (c) OpenStreetMap contributors, ODbL.
"""
import contextlib, io, json, math, pathlib, sys, time, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from common import config, hv

OUT = HERE / 'trail-points.json'
NEAR = .05      # miles from the line for a place to count as on it
SAME = .006     # miles (about 30 ft) for two passes to be the same ground
STEP = .01
SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']

def router(park):
    """build() from maps.py, loaded with that park's lines and without rendering anything."""
    source = (HERE / 'maps.py').read_text(encoding='utf-8').split("\nU = '")[0]
    scope = {'__file__': str(HERE / 'maps.py')}
    argv, sys.argv = sys.argv, ['maps.py', park]
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            exec(compile(source, 'maps.py', 'exec'), scope)
    finally:
        sys.argv = argv
    return scope['build']

def places(park, cfg):
    cache = pathlib.Path(park) / 'places.json'
    if cache.exists():
        return json.loads(cache.read_text(encoding='utf-8'))
    found = {}
    for box in getattr(cfg, 'BOXES', None) or [cfg.BBOX]:
        area = f'({box[1]},{box[0]},{box[3]},{box[2]})'
        wanted = ['["tourism"="viewpoint"]', '["natural"~"^(peak|arch|cave_entrance|spring|saddle)$"]["name"]',
                  '["waterway"="waterfall"]', '["highway"="trailhead"]', '["information"="trailhead"]',
                  '["tourism"="attraction"]["name"]', '["historic"]["name"]']
        query = '[out:json][timeout:90];(' + ''.join(f'node{w}{area};' for w in wanted) + ');out;'
        body = urllib.parse.urlencode({'data': query}).encode()
        for attempt in range(6):
            request = urllib.request.Request(SERVERS[attempt % len(SERVERS)], data=body,
                                             headers={'User-Agent': 'trail-map-build'})
            try:
                elements = json.loads(urllib.request.urlopen(request, timeout=150).read())['elements']
                break
            except Exception as error:
                print('  retry', str(error)[:60], flush=True)
                time.sleep(20 * (attempt + 1))
        else:
            raise OSError('overpass failed')
        for node in elements:
            tags = node.get('tags', {})
            kind = next((tags[k] for k in ('tourism', 'natural', 'waterway', 'highway', 'information', 'historic') if k in tags), '')
            found[node['id']] = dict(name=tags.get('name', ''), kind=kind, at=[node['lon'], node['lat']])
        time.sleep(2)
    cache.write_text(json.dumps(list(found.values())), encoding='utf-8')
    return list(found.values())

def resample(path):
    """Points every STEP miles along the line, as (mile, point)."""
    out, gone = [(0.0, path[0])], 0.0
    for a, b in zip(path, path[1:]):
        length = hv(a, b)
        for k in range(1, int(length / STEP) + 1):
            f = k * STEP / length
            out.append((gone + length * f, (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)))
        gone += length
        out.append((gone, tuple(b)))
    return out, gone

def walked_twice(points):
    """Stretches (from mile, to mile, mile of the other pass) where the line covers ground it covers again later."""
    cell = lambda p: (int(p[0] / .0002), int(p[1] / .0002))
    grid = {}
    for mile, p in points:
        grid.setdefault(cell(p), []).append((mile, p))
    runs = []
    for mile, p in points:
        x, y = cell(p)
        later = [m for i in (-1, 0, 1) for j in (-1, 0, 1) for m, q in grid.get((x + i, y + j), [])
                 if m - mile > .08 and hv(p, q) < SAME]
        if not later:
            continue
        if runs and mile - runs[-1][1] < .04:
            runs[-1][1] = mile
        else:
            runs.append([mile, mile, min(later)])
    return [[round(a, 2), round(b, 2), round(c, 2)] for a, b, c in runs if b - a >= .05]

def describe(spec, path, spots):
    points, length = resample(path)
    on = []
    for spot in spots:
        mile, off = min(((m, hv(spot['at'], p)) for m, p in points), key=lambda x: x[1])
        if off <= NEAR:
            on.append(dict(name=spot['name'], kind=spot['kind'], mile=round(mile, 2), offMiles=round(off, 3), at=spot['at']))
    return dict(type=spec['type'], lineMiles=round(length, 2),
                start=dict(name=spec['head'], at=[round(v, 6) for v in path[0]]),
                end=dict(at=[round(v, 6) for v in path[-1]]),
                places=sorted(on, key=lambda s: s['mile']), walkedTwice=walked_twice(points))

def main():
    parks = sys.argv[1:] or sorted(p.name for p in pathlib.Path('.').iterdir() if (p / 'data.json').exists())
    result = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    if not sys.argv[1:]:  # carry on where an earlier run stopped
        parks = [p for p in parks if not any(k.startswith(f'{p}-{t}') for t in config(p).TRAILS for k in result)]
    for park in parks:
        if all(t['type'] == 'mapOnly' for t in config(park).TRAILS.values()):
            continue
        cfg, build = config(park), router(park)
        try:
            spots = places(park, cfg)
        except OSError as error:
            print(park, 'SKIPPED', error, flush=True)
            continue
        for key, spec in cfg.TRAILS.items():
            if spec['type'] == 'mapOnly':
                continue
            try:
                path, _ = build(spec)
            except ValueError as error:
                print(' ', key, 'FAILED', error)
                continue
            result[f'{park}-{key}'] = describe(spec, path, spots)
        OUT.write_text(json.dumps(result, indent=1, ensure_ascii=False), encoding='utf-8')
        print(park, len(spots), 'places', flush=True)

main()
