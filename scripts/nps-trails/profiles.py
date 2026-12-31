"""Height profiles for every app trail: python profiles.py -> work/profiles/<park>.json

Each is {trail id: [[mile, feet, lon, lat], ...]}, walked in order along the drawn line, with heights from
the same USGS 3DEP service the climb figures came from. An out-and-back shows the way out only."""
import collections
import hashlib
import json
import math
import sys
from concurrent.futures import ThreadPoolExecutor

from hikes_common import HERE

sys.path.insert(0, str(HERE.parent / 'park-maps'))
import measure as m

# Line ends closer than this are the same junction.
JOIN = 0.02


def mi(a, b):
    return math.hypot((a[0] - b[0]) * 69.17 * math.cos(math.radians(a[1])), (a[1] - b[1]) * 69.0)


def length(line):
    return sum(mi(a, b) for a, b in zip(line, line[1:]))


def walk(pieces):
    """The pieces as one continuous line. A branching trail gives its longest route that repeats nothing."""
    if all(mi(a[-1], b[0]) < JOIN for a, b in zip(pieces, pieces[1:])):
        return [p for piece in pieces for p in piece]
    nodes = []

    def node(p):
        for i, q in enumerate(nodes):
            if mi(p, q) < JOIN:
                return i
        nodes.append(p)
        return len(nodes) - 1

    ends = [(node(p[0]), node(p[-1])) for p in pieces]
    at = collections.defaultdict(list)
    for i, (a, b) in enumerate(ends):
        at[a].append((i, b, False))
        at[b].append((i, a, True))
    miles = [length(p) for p in pieces]
    best, budget = [0, []], [200000]

    def search(n, used, path, far):
        budget[0] -= 1
        if far > best[0] + 1e-9:
            best[:] = far, list(path)
        if budget[0] < 0:
            return
        for i, to, back in at[n]:
            if i not in used:
                used.add(i)
                path.append((i, back))
                search(to, used, path, far + miles[i])
                path.pop()
                used.discard(i)

    # Dead ends first, then the first piece's start: the likeliest places to set off from.
    for start in sorted(at, key=lambda n: (len(at[n]) % 2 == 0, n)):
        search(start, set(), [], 0)
        if best[0] > sum(miles) - 1e-6:
            break
    return [p for i, back in best[1] for p in (pieces[i][::-1] if back else pieces[i])]


def evenly(line, count):
    total = length(line)
    out, gone, i = [], 0, 0
    for k in range(count):
        want = total * k / (count - 1)
        while i < len(line) - 2 and gone + mi(line[i], line[i + 1]) < want:
            gone += mi(line[i], line[i + 1])
            i += 1
        d = mi(line[i], line[i + 1])
        t = min(max((want - gone) / d, 0), 1) if d else 0
        out.append((want, line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t))
    return out


def main(parks):
    trails = collections.defaultdict(list)
    for t in json.loads((HERE / 'app-trails.json').read_text(encoding='utf-8')):
        trails[t['parkId']].append(t)
    out = HERE / 'work' / 'profiles'
    store = out / 'heights'
    store.mkdir(parents=True, exist_ok=True)
    for park in parks or sorted(trails):
        rows = []
        for t in trails[park]:
            line = walk(t['line'])
            total = length(line)
            if total < 0.02:
                continue
            rows.append((t, total, evenly(line, min(max(round(total / 0.03), 30), 120))))
        flat = [(round(lon, 5), round(lat, 5)) for _, _, pts in rows for _, lon, lat in pts]

        def batch(i):
            part = flat[i:i + 400]
            return m.cached(store / (hashlib.md5(json.dumps(part).encode()).hexdigest() + '.json'), lambda: m.heights(part))

        with ThreadPoolExecutor(4) as pool:
            feet = [h for got in pool.map(batch, range(0, len(flat), 400)) for h in got]
        done, at, missing = {}, 0, []
        for t, total, pts in rows:
            h = feet[at:at + len(pts)]
            at += len(pts)
            # No height data at all comes back as one flat value.
            if max(h) - min(h) < 0.5 and t['elevationGainFt'] > 20:
                missing.append(t['name'])
                continue
            # A middle-of-five takes out single bad heights at cliff edges and in slot canyons.
            h = [sorted(h[max(0, i - 2):i + 3])[len(h[max(0, i - 2):i + 3]) // 2] for i in range(len(h))]
            # Miles match the figure shown on the trail where the line agrees with it.
            stated = t['miles'] / 2 if t['shape'] == 'outAndBack' else t['miles']
            scale = stated / total if 0.75 < stated / total < 1.33 else 1
            done[t['id']] = [[round(d * scale, 3), round(v), round(lon, 5), round(lat, 5)] for (d, lon, lat), v in zip(pts, h)]
        (out / f'{park}.json').write_text(json.dumps(done, separators=(',', ':')), encoding='utf-8')
        print(park, len(done), 'of', len(trails[park]), 'trails', f'no heights: {missing}' if missing else '', flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])
