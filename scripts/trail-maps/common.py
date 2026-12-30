"""Shared pieces of the trail map pipeline: park configs, distances and line joining."""
import heapq, importlib.util, json, math, pathlib

HERE = pathlib.Path(__file__).resolve().parent
# Export order. Each park is described by parks/<name with _>.py.
PARKS = ['zion', 'yellowstone', 'yosemite', 'grand-canyon', 'rocky-mountain', 'acadia', 'bryce-canyon',
         'glacier', 'grand-teton', 'great-smoky', 'olympic', 'mount-rainier', 'arches', 'canyonlands', 'capitol-reef',
         'shenandoah', 'sequoia',
         'badlands', 'big-bend', 'biscayne', 'black-canyon', 'carlsbad-caverns', 'channel-islands', 'chiricahua',
         'congaree', 'crater-lake', 'cuyahoga-valley', 'death-valley', 'denali', 'dry-tortugas', 'everglades',
         'gates-arctic', 'gateway-arch', 'glacier-bay', 'great-basin', 'great-sand-dunes', 'guadalupe-mountains',
         'haleakala', 'hawaii-volcanoes', 'hot-springs', 'indiana-dunes', 'isle-royale', 'joshua-tree', 'katmai',
         'kenai-fjords', 'kings-canyon', 'kobuk-valley', 'lake-clark', 'lassen-volcanic', 'mammoth-cave',
         'mesa-verde', 'national-park-samoa', 'new-river-gorge', 'north-cascades', 'petrified-forest', 'pinnacles',
         'redwood', 'saguaro', 'theodore-roosevelt', 'virgin-islands', 'voyageurs', 'white-sands', 'wind-cave',
         'wrangell-st-elias']

def config(park):
    spec = importlib.util.spec_from_file_location('park', HERE / 'parks' / (park.replace('-', '_') + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)

def hv(a, b):
    """Miles between two (lng, lat) points."""
    r = math.radians
    x = math.sin(r(b[1] - a[1]) / 2) ** 2 + math.cos(r(a[1])) * math.cos(r(b[1])) * math.sin(r(b[0] - a[0]) / 2) ** 2
    return 2 * 3958.8 * math.asin(math.sqrt(x))

def ln(p):
    return sum(hv(a, b) for a, b in zip(p, p[1:]))

def parts(f):
    g = f['geometry']
    lines = g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]
    return [[(round(c[0], 6), round(c[1], 6)) for c in l] for l in lines]

def graph(lines, bridges=None):
    """Joins lines into a graph. Dead ends within 0.04 miles of another point are connected (listed in bridges)."""
    G = {}
    def add(a, b):
        if a != b:
            d = hv(a, b)
            G.setdefault(a, {})[b] = d
            G.setdefault(b, {})[a] = d
    for l in lines:
        for a, b in zip(l, l[1:]):
            add(a, b)
    ns = list(G)
    # Points by .002-degree cell, so a dead end is only compared with its neighbourhood.
    cell = lambda n: (math.floor(n[0] / .002), math.floor(n[1] / .002))
    near = {}
    for i, n in enumerate(ns):
        near.setdefault(cell(n), []).append((i, n))
    for a in [n for n in ns if len(G[n]) == 1]:
        x, y = cell(a)
        around = sorted(q for i in (-1, 0, 1) for j in (-1, 0, 1) for q in near.get((x + i, y + j), []))
        c = [n for _, n in around if n != a and n not in G[a] and abs(n[0] - a[0]) < .002 and abs(n[1] - a[1]) < .002]
        if c:
            b = min(c, key=lambda n: hv(a, n))
            if hv(a, b) < .04:
                add(a, b)
                if bridges is not None:
                    bridges.add(frozenset((a, b)))
    return G

def route(G, s, e):
    s = min(G, key=lambda n: hv(n, s))
    e = min(G, key=lambda n: hv(n, e))
    Q = [(0, s)]
    D = {s: 0}
    P = {}
    while Q:
        d, n = heapq.heappop(Q)
        if n == e:
            break
        for m, w in G[n].items():
            if d + w < D.get(m, 1e9):
                D[m] = d + w
                P[m] = n
                heapq.heappush(Q, (d + w, m))
    if e != s and e not in P:
        raise ValueError(f'no connected line from {s} to {e}')
    r = [e]
    while r[-1] != s:
        r.append(P[r[-1]])
    return r[::-1]
