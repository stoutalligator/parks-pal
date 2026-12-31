"""Where each logged hike would move: python -I match-logs.py <logs.json> <app-trails.json>. Reads only.

sure: same words in the name and a similar length. check: a likely match a person should look at.
none: no new trail, so the hike would be kept as the hiker's own added trail.
decided and typed come from log-decisions.json and override the rest."""
import collections
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from hikes_common import words  # noqa: E402

logs = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'))['rows']
trails = collections.defaultdict(list)
for t in json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8')):
    trails[t['parkId']].append(t)


decided = json.loads(pathlib.Path(__file__).with_name('log-decisions.json').read_text(encoding='utf-8'))['moveTo']


def match(log):
    if not log['trail_id']:
        return 'own', None, []
    key = f"{log['park_id']}|{log['old_name'] or log['name']}"
    if key in decided:
        to = next((t for t in trails[log['park_id']] if t['name'] == decided[key]), None)
        assert to or decided[key] is None, f'No trail called {decided[key]} for {key}'
        return ('decided', to, []) if to else ('typed', None, [])
    old = words(log['old_name'] or log['name'])
    miles = float(log['old_miles'] or log['miles'] or 0)

    def near(t):
        return not miles or abs(t['miles'] - miles) <= max(0.5, miles * 0.25)

    scored = []
    for t in trails[log['park_id']]:
        new = words(t['name'])
        shared = len(old & new) / len(old | new) if old | new else 0
        if shared:
            scored.append((shared + 0.5 * near(t), shared, near(t), t))
    scored.sort(key=lambda x: -x[0])
    if not scored:
        return 'none', None, []
    exact = [s for s in scored if s[1] == 1]
    if len(exact) == 1 and exact[0][2]:
        return 'sure', exact[0][3], []
    if scored[0][1] >= 0.5 or (scored[0][1] >= 0.34 and scored[0][2]):
        return 'check', scored[0][3], [s[3] for s in scored[1:3]]
    return 'none', None, [s[3] for s in scored[:2]]


groups = collections.defaultdict(lambda: {'rows': 0, 'people': set(), 'edited': 0})
for log in logs:
    kind, to, others = match(log)
    g = groups[(kind, log['park_id'], log['old_name'] or log['name'], log['old_miles'] or log['miles'],
                to and to['name'], to and to['miles'], ', '.join(f"{o['name']} ({o['miles']})" for o in others))]
    g['rows'] += 1
    g['people'].add(log['person'])
    g['edited'] += log['edited'] is True

print(len(logs), 'logged hikes by', len({r['person'] for r in logs}), 'accounts')
for kind in ('sure', 'decided', 'typed', 'check', 'none', 'own'):
    rows = [(k, v) for k, v in groups.items() if k[0] == kind]
    print(f"\n## {kind}: {sum(v['rows'] for _, v in rows)} hikes, {len(rows)} trails")
    for k, v in sorted(rows, key=lambda x: x[0][1:3]):
        to = f" -> {k[4]} ({k[5]} mi)" if k[4] else ''
        also = f" | also: {k[6]}" if k[6] else ''
        ed = f", {v['edited']} hand-edited" if v['edited'] else ''
        gap = abs(float(k[5]) - float(k[3])) if k[4] else 0
        if k[4] and (gap > 0.5 or gap > 0.25 * float(k[3])):
            to += ' [keep logged figures]'
        print(f"{k[1]}: {k[2]} ({k[3]} mi) x{v['rows']}{ed}{to}{also}")
