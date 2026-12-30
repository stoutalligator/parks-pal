"""Downloads one park's USGS trail, river, road and lake shapes into ./<park>/ , plus the fallback trail sources
its config asks for: NPS public trails (NPS = True, by UNIT code) and OpenStreetMap (OSM = True).

Run from a working folder outside the repo:  python <repo>/scripts/trail-maps/fetch.py <park>
"""
import collections, json, pathlib, sys, time, urllib.parse, urllib.request

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import config

MAP = 'https://carto.nationalmap.gov/arcgis/rest/services/transportation/MapServer/'
NHD = 'https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/'

def get(u, p):
    for k in range(6):
        try:
            d = json.loads(urllib.request.urlopen(u + '?' + urllib.parse.urlencode(p), timeout=100).read())
            if 'features' in d:
                return d
            raise Exception(str(d)[:200])
        except Exception as e:
            print('retry', e)
            time.sleep(6)
    raise SystemExit('failed ' + u)

def query(url, base, **extra):
    out, off = [], 0
    while True:
        d = get(url, dict(base, resultOffset=off, resultRecordCount=1000, **extra))
        out += d['features']
        off += len(d['features'])
        if len(d['features']) < 1000 and not d.get('exceededTransferLimit') and not d.get('properties', {}).get('exceededTransferLimit'):
            return out
        if not d['features']:
            return out

park = sys.argv[1]
cfg = config(park)
work = pathlib.Path(park)
work.mkdir(exist_ok=True)
rivers, lakes, roads = [], [], []
trails = []
# A park can list several boxes, so far-apart trails don't pull in everything between them.
for box in getattr(cfg, 'BOXES', None) or [cfg.BBOX]:
    base = dict(geometry=','.join(map(str, box)), geometryType='esriGeometryEnvelope', inSR=4326,
                spatialRel='esriSpatialRelIntersects', outFields='*', outSR=4326, f='geojson', where='1=1')
    trails += query(MAP + '37/query', base)
    if cfg.RIVERS:
        names = ','.join("'" + n.replace("'", "''") + "'" for n in cfg.RIVERS)
        rivers += query(NHD + '6/query', base, where=f'gnis_name IN ({names})')
    if getattr(cfg, 'LAKES', False):
        lakes += query(NHD + '12/query', base, where='areasqkm>0.005')
    if getattr(cfg, 'ROADS', False):  # only used to check that trailheads are where a car can get
        for layer in (30, 31, 32, 35):
            roads += query(MAP + f'{layer}/query', base)

# Fallback trail sources, for where USGS is missing, incomplete or ambiguous.
if getattr(cfg, 'NPS', False):
    url = 'https://mapservices.nps.gov/arcgis/rest/services/NationalDatasets/NPS_Public_Trails/FeatureServer/0/query'
    found = query(url, dict(where=f"UNITCODE='{cfg.UNIT}'", outFields='*', outSR=4326, f='geojson'))
    with open(work / 'nps_trails.json', 'w') as f:
        json.dump(found, f)
    print('nps_trails', len(found))

def overpass(box):
    q = f'[out:json][timeout:120];way["highway"~"^(path|footway|steps|track|bridleway|pedestrian|cycleway)$"]({box[1]},{box[0]},{box[3]},{box[2]});out tags geom;'
    req = urllib.request.Request('https://overpass-api.de/api/interpreter', data=urllib.parse.urlencode({'data': q}).encode(),
                                 headers={'User-Agent': 'trail-map-build'})
    for k in range(5):
        try:
            return json.loads(urllib.request.urlopen(req, timeout=200).read())['elements']
        except Exception as e:
            print('retry', e)
            time.sleep(20 * (k + 1))
    raise SystemExit('failed overpass')

if getattr(cfg, 'OSM', False):  # (c) OpenStreetMap contributors, ODbL: routes drawn from it are credited on the map
    ways = {}
    for box in getattr(cfg, 'BOXES', None) or [cfg.BBOX]:
        for w in overpass(box):
            ways[w['id']] = {'type': 'Feature', 'properties': {'name': w.get('tags', {}).get('name', '')},
                             'geometry': {'type': 'LineString', 'coordinates': [[p['lon'], p['lat']] for p in w.get('geometry', [])]}}
    with open(work / 'osm.json', 'w') as f:
        json.dump(list(ways.values()), f)
    print('osm', len(ways))

def unique(features):
    return list({json.dumps(f['geometry']): f for f in features}.values())

for name, features in (('trails', trails), ('river', rivers), ('lakes', lakes), ('roads', roads)):
    with open(work / f'{name}.json', 'w') as f:
        json.dump(unique(features), f)
    print(name, len(unique(features)))
print(collections.Counter(f['properties'].get('name') for f in unique(trails)).most_common(150))
