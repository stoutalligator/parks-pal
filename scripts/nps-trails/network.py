"""Measures a park's whole USGS trail network once, split at junctions, so a hike is just a list of pieces.

    python scripts/nps-trails/network.py <usgs.json> <out.json>
"""
import hashlib, json, pathlib, sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'park-maps'))
import measure as m


def chains(G):
    """Walks the graph from junction to junction."""
    done = set()
    ends = [n for n in G if len(G[n]) != 2]
    for start in ends + list(G):  # the second pass picks up closed rings
        for nxt in G[start]:
            if frozenset((start, nxt)) in done:
                continue
            line = [start, nxt]
            done.add(frozenset((start, nxt)))
            while len(G[line[-1]]) == 2 and line[-1] != start:
                step = next((n for n in G[line[-1]] if frozenset((line[-1], n)) not in done), None)
                if step is None:
                    break
                done.add(frozenset((line[-1], step)))
                line.append(step)
            yield line


features = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'))
rows = [(f['properties'].get('name') or '', False, [tuple(c[:2]) for c in part])
        for f in features if f.get('geometry')
        for part in (f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiLineString' else [f['geometry']['coordinates']])]
net = m.Lines(rows)
pieces = list(chains(net.G))
samples = [m.resample(p, m.STEP) for p in pieces]
flat = [pt for s in samples for pt in s]
print(len(pieces), 'pieces,', len(flat), 'height points', flush=True)
store = pathlib.Path(sys.argv[2]).with_suffix('.heights')  # one file per batch, so a stopped run picks up where it left off
store.mkdir(exist_ok=True)


def batch(i):
    part = flat[i:i + 400]
    return m.cached(store / (hashlib.md5(json.dumps(part).encode()).hexdigest() + '.json'), lambda: m.heights(part))


with ThreadPoolExecutor(4) as pool:
    feet = []
    for i, got in enumerate(pool.map(batch, range(0, len(flat), 400))):
        feet += got
        if i % 10 == 0:
            print('heights', len(feet), 'of', len(flat), flush=True)
nodes, out, at = {}, [], 0
for p, s in zip(pieces, samples):
    h = feet[at:at + len(s)]
    at += len(s)
    # A chain can run through several named ways; cut it where the name changes, sharing out its height samples.
    edges = [net.names.get(frozenset(e), ('',))[0] for e in zip(p, p[1:])]
    cuts = [0] + [i for i in range(1, len(edges)) if edges[i] != edges[i - 1]] + [len(edges)]
    along = [0]
    for q, r in zip(p, p[1:]):
        along.append(along[-1] + m.hv(q, r))
    for i, j in zip(cuts, cuts[1:]):
        part = p[i:j + 1]
        first, last = round(along[i] / m.STEP), round(along[j] / m.STEP)
        keep = [[round(x, 5), round(y, 5)] for k, (x, y) in enumerate(part) if k % 2 == 0 or k == len(part) - 1]
        out.append(dict(a=nodes.setdefault(part[0], len(nodes)), b=nodes.setdefault(part[-1], len(nodes)), n=edges[i], line=keep,
                        mi=round(along[j] - along[i], 3), h=[round(v) for v in h[first:last + 1] or h[-1:]]))
pathlib.Path(sys.argv[2]).write_text(json.dumps(out, separators=(',', ':')), encoding='utf-8')
print(round(sum(c['mi'] for c in out)), 'miles ->', sys.argv[2])
