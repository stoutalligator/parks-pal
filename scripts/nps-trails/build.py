"""Turns a park's route list (trail names in walking order) into distance and climb from its measured network.

    python scripts/nps-trails/build.py <network.json> <routes.json> <out.json> [usgs.json]

A waypoint is "A|B" (where those trails meet; ":far" for the farther meeting point), "start:A", "end:A", "all:A"
(the whole trail) or [lat, lon]. "box": [west, south, east, north] keeps a route to one area of a park. Shapes: loop, out (out and back), one (one way), net (every piece of the named trails).
Given the USGS lines, each route also gets its second check: the share of it USGS maps, and the USGS length of the same way.
"""
import heapq, json, math, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'park-maps'))
import measure as m

C = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'))
ROUTES = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'))
AT, ADJ, ALL = {}, {}, C


def load(box, only=None):
    """The network the next route runs on: the whole park, or the pieces inside its box."""
    global C
    inside = lambda p: box[0] <= p[0] <= box[2] and box[1] <= p[1] <= box[3]
    C = [c for c in ALL if inside(c['line'][0])] if box else ALL
    if only:  # this route may use these lines and no others
        C = [c for c in C if c['n'] == only]
    AT.clear()
    ADJ.clear()
    for i, c in enumerate(C):
        AT[c['a']], AT[c['b']] = c['line'][0], c['line'][-1]
        ADJ.setdefault(c['a'], []).append((c['b'], i))
        ADJ.setdefault(c['b'], []).append((c['a'], i))


def nodes(name):
    found = {n for c in C if c['n'] == name for n in (c['a'], c['b'])}
    if not found:
        raise ValueError(f'no line named {name}')
    return found


def paths(start, allowed, used=()):
    """Cheapest way from start to everywhere, strongly preferring the named trails."""
    dist, prev, queue = {start: 0}, {}, [(0, start)]
    while queue:
        d, n = heapq.heappop(queue)
        if d > dist[n]:
            continue
        for nxt, i in ADJ[n]:
            cost = d + C[i]['mi'] * (1 if C[i]['n'] in allowed else 6) * (4 if i in used else 1) + 1e-6
            if cost < dist.get(nxt, 1e9):
                dist[nxt], prev[nxt] = cost, (n, i)
                heapq.heappush(queue, (cost, nxt))
    return dist, prev


def back(prev, start, end):
    steps = []
    while end != start:
        if end not in prev:
            raise ValueError('the lines do not connect')
        n, i = prev[end]
        steps.append((i, C[i]['a'] == n))
        end = n
    return steps[::-1]


def gap(n, p):
    return m.hv(AT[n], (p[1], p[0]))


def whole(name, allowed):
    best = (0, None)
    for n in nodes(name):
        dist, prev = paths(n, allowed)
        for other in nodes(name):
            if other in dist and dist[other] > best[0] and dist[other] < 1.6 * sum(c['mi'] for c in C if c['n'] == name):
                best = (dist[other], back(prev, n, other))
    if not best[1]:
        raise ValueError(f'{name} has no walkable line')
    return best[1]


def point(spec, prev_node, hint, allowed, coming):
    if isinstance(spec, list):
        return min(AT, key=lambda n: gap(n, spec))
    if spec.startswith('start:'):
        name = spec[6:]
        mine = nodes(name)
        ends = [n for n in mine if sum(C[i]['n'] == name for _, i in ADJ[n]) == 1] or list(mine)
        if hint:
            return min(ends, key=lambda n: gap(n, hint))
        if isinstance(coming, str) and '|' in coming:
            a, b = coming.removesuffix(':far').split('|')
            goal = nodes(a) & nodes(b) or nodes(b)
        else:
            goal = mine
        dists = [paths(g, allowed)[0] for g in list(goal)[:6]]
        return max(ends, key=lambda n: min(d.get(n, -1) for d in dists))
    if spec.startswith('end:'):
        dist, _ = paths(prev_node, allowed)
        return max(nodes(spec[4:]), key=lambda n: dist.get(n, -1))
    far = spec.endswith(':far')
    a, b = spec.removesuffix(':far').split('|')
    meet = nodes(a) & nodes(b)
    if not meet:
        n, o = min(((x, y) for x in nodes(a) for y in nodes(b)), key=lambda q: m.hv(AT[q[0]], AT[q[1]]))
        if m.hv(AT[n], AT[o]) > .15:
            raise ValueError(f'{a} and {b} do not meet')
        meet = {n}
    if prev_node is None:
        return min(meet, key=lambda n: gap(n, hint)) if hint else next(iter(meet))
    dist, _ = paths(prev_node, allowed)
    reach = [n for n in meet if n in dist and n != prev_node] or list(meet)
    return (max if far else min)(reach, key=lambda n: dist.get(n, 1e9))


def build(r):
    via, hint = r['via'], r.get('at')
    if r['s'] == 'net':
        mine = [c for c in C if c['n'] in via]
        if not mine:
            raise ValueError(f'no line named {via[0]}')
        h = [v for c in mine for v in c['h']]
        updown = sum(sum(m.rises(c['h'])[:2]) for c in mine) / 2
        x = r.get('x', 1)  # 2 when the whole trail is walked out and back
        return sum(c['mi'] for c in mine) * x, updown * x, max(h) - min(h), [c['line'] for c in mine]
    allowed = set(r.get('also', []))
    for v in via:
        if isinstance(v, str):
            allowed |= set(v.split(':', 1)[1:] if v.startswith(('start:', 'end:', 'all:')) else v.removesuffix(':far').split('|'))
    if str(via[0]).startswith('all:'):
        steps = whole(via[0][4:], allowed)
    else:
        steps, used, first, here = [], set(), None, None
        for k, spec in enumerate(via):
            coming = via[k + 1] if k + 1 < len(via) else None
            nxt = first if k and spec == via[0] else point(spec, here, hint, allowed, coming)
            if here is None:
                first = nxt
            else:
                _, prev = paths(here, allowed, used if r['s'] == 'loop' and not r.get('retrace') else ())
                leg = back(prev, here, nxt)
                steps += leg
                used |= {i for i, _ in leg}
            here = nxt
    if not steps:
        raise ValueError('empty route')
    heights, line = [], []
    for i, forward in steps:
        heights += C[i]['h'] if forward else C[i]['h'][::-1]
        line.append(C[i]['line'] if forward else C[i]['line'][::-1])
    up, down, smooth = m.rises(m.clean(heights, False))
    double = 2 if r['s'] == 'out' else 1
    rise = up + down if r['s'] == 'out' else max(up, down) if r['s'] == 'one' else up  # a one-way trail is counted walking uphill
    return (sum(C[i]['mi'] for i, _ in steps) * double, rise,
            max(smooth) - min(smooth), line)


USGS = None
if len(sys.argv) > 4:
    features = json.loads(pathlib.Path(sys.argv[4]).read_text(encoding='utf-8'))
    USGS = m.Lines([('', False, [tuple(c[:2]) for c in part]) for f in features if f.get('geometry')
                    for part in (f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiLineString' else [f['geometry']['coordinates']])])


def second(line):
    """How much of the route USGS maps (within 200 ft), and the USGS length of the same way if nearly all of it is there."""
    points, legs, total = [], [], 0
    for piece in line:
        points += m.resample([tuple(p) for p in piece], m.STEP * 3)

    def near(p):
        k = math.cos(math.radians(p[1])) * 364000
        for a, b in USGS.cells.get((int(p[0] / .004), int(p[1] / .004)), ()):
            ax, ay = (a[0] - p[0]) * k, (a[1] - p[1]) * 364000
            dx, dy = (b[0] - a[0]) * k, (b[1] - a[1]) * 364000
            n = dx * dx + dy * dy
            u = max(0, min(1, -(ax * dx + ay * dy) / n)) if n else 0
            if math.hypot(ax + u * dx, ay + u * dy) <= 200:
                return True
        return False

    share = sum(map(near, points)) / len(points)
    if share < .9:
        return round(share * 100), None
    for piece in line:  # piece by piece, so the USGS way cannot cut a corner of the route
        marks = [tuple(p) for p in piece]
        marks = [marks[0], marks[len(marks) // 2], marks[-1]]
        try:
            got, snapped = USGS.walk(marks, False)
        except ValueError:
            return round(share * 100), None
        if snapped > .06:
            return round(share * 100), None
        length = sum(m.hv(a, b) for a, b in zip(got, got[1:]))
        if length > 1.4 * sum(m.hv(tuple(a), tuple(b)) for a, b in zip(piece, piece[1:])) + .05:
            return round(share * 100), None  # USGS only gets there by a detour, so it has no comparable length
        total += length
    return round(share * 100), total


def cut(p, only=None):
    """Puts a junction on the line nearest a [lat, lon] waypoint, so a route can start or turn part way along a piece."""
    want = (p[1], p[0])
    gapmi, i, k = min((m.hv(q, want), i, k) for i, c in enumerate(ALL) for k, q in enumerate(c['line']) if not only or c['n'] == only)
    c = ALL[i]
    if gapmi > .1 or k in (0, len(c['line']) - 1):
        return
    along = [0]
    for a, b in zip(c['line'], c['line'][1:]):
        along.append(along[-1] + m.hv(a, b))
    share = along[k] / along[-1]
    at = round(share * (len(c['h']) - 1))
    node = 1 + max(max(x['a'], x['b']) for x in ALL)
    ALL[i] = dict(c, b=node, line=c['line'][:k + 1], mi=c['mi'] * share, h=c['h'][:at + 1])
    ALL.append(dict(c, a=node, line=c['line'][k:], mi=c['mi'] * (1 - share), h=c['h'][at:]))


for r in ROUTES:
    for v in r['via']:
        if isinstance(v, list):
            cut(v, r.get('only'))
out = []
for r in ROUTES:
    row = dict(title=r['t'], area=r.get('area', ''), shape=r.get('shape', r['s']), listed=r.get('miles'))
    try:
        load(r.get('box'), r.get('only'))
        miles, rise, relief, line = build(r)
        if r.get('flip'):  # the walk came out backwards: start it from the trailhead end
            line = [piece[::-1] for piece in line[::-1]]
        row.update(miles=round(miles, 2), climb=round(rise), relief=round(relief), line=line)
        if USGS:
            share, length = second(line)
            walked = sum(m.hv(a, b) for piece in line for a, b in zip(piece, piece[1:]))
            row.update(onUsgs=share, usgsMiles=None if length is None else round(length * (2 if miles > 1.5 * walked else 1), 2))
    except ValueError as e:
        row['error'] = str(e)
    if r.get('notice'):
        row['notice'] = r['notice']
    out.append(row)
pathlib.Path(sys.argv[3]).write_text(json.dumps(out, separators=(',', ':')), encoding='utf-8')
