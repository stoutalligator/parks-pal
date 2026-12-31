"""The file the app and database are loaded from: python export.py -> app-trails.json

Trails with no mapped line are left out (decided 2026-12-31)."""
import collections
import json
import math
import re

from hikes_common import HERE, ROOT, hikes_by_code, slug, words

# NPS gives Sequoia and Kings Canyon one code; the research kept them apart. Ocmulgee is not in the app yet.
OVERRIDE = {'seki': 'sequoia', 'kica': 'kings-canyon', 'virg': 'virgin-islands', 'ocmu': 'ocmulgee'}


def difficulty(miles, climb):
    """Shenandoah National Park's rating, sqrt(2 x climb ft x miles), in three steps."""
    score = math.sqrt(2 * climb * miles)
    return 'Easy' if score < 50 and miles < 5 else 'Moderate' if score < 125 and miles < 10 else 'Hard'


def minutes(miles, climb):
    """2 miles an hour, plus 30 minutes per 1,000 ft of climb, to the quarter hour."""
    return max(15, round((miles * 30 + climb * 0.03) / 15) * 15)


def shape(r):
    if r['shape'] != 'net':
        return {'out': 'outAndBack', 'loop': 'loop', 'one': 'oneWay'}[r['shape']]
    ends = collections.Counter(tuple(round(v, 4) for v in p) for piece in r['line'] for p in (piece[0], piece[-1]))
    loose = sum(1 for n in ends.values() if n % 2)
    # No loose ends is a loop, two is a single path walked end to end; more means the trail branches.
    return 'loop' if not loose else 'oneWay' if loose == 2 else 'network'


guides = (ROOT / 'src/data/parkGuides.ts').read_text(encoding='utf-8')
park_of = {}
for park, code in re.findall(r"^  '?([a-z-]+)'?: \{\s*npsCode: '([a-z]+)'", guides, re.M):
    park_of.setdefault(code, park)

# Which hikes the app already singled out: only used to order the default list before anyone has logged a hike.
old = (ROOT / 'src/data/trails.ts').read_text(encoding='utf-8')
known = collections.defaultdict(list)
for park, name in re.findall(r"""parkId: '([a-z-]+)', name: ((?:'(?:\\.|[^'])*')|(?:"[^"]*"))""", old):
    known[park].append(words(name[1:-1].replace("\\'", "'")))

described = json.loads((HERE / 'descriptions.json').read_text(encoding='utf-8'))

trails, ids = [], collections.Counter()
for code, rows in hikes_by_code().items():
    park = OVERRIDE.get(code) or park_of[code]
    ranked = []
    for r in rows:
        name = words(r['title'])
        text = described.get(code, {}).get(r['title'])
        score = 2 * any(k and (k <= name or name <= k) for k in known[park]) + bool(text)
        ranked.append((-score, len(ranked), r, text))
    for rank, (_, _, r, text) in enumerate(sorted(ranked, key=lambda x: x[:2]), 1):
        base = f"{park}-{slug(r['title'])}"
        ids[base] += 1
        # The "nps-" keeps new ids apart from the old trails still in use by released versions.
        trails.append({
            'id': f'nps-{base}' if ids[base] == 1 else f'nps-{base}-{ids[base]}',
            'parkId': park, 'name': r['title'], 'area': '' if code != 'acad' and r['area'] == 'Mount Desert Island' else r['area'], 'shape': shape(r),
            'miles': r['miles'], 'elevationGainFt': r['climb'], 'difficulty': difficulty(r['miles'], r['climb']),
            'minutes': minutes(r['miles'], r['climb']), 'rank': rank,
            'description': text['text'] if text else '', 'descriptionUrl': text['url'] if text else None,
            'notice': r.get('notice'),
            'line': [[[round(x, 5), round(y, 5)] for x, y in piece] for piece in r['line']],
        })

(HERE / 'app-trails.json').write_text(json.dumps(trails, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

print(len(trails), 'trails')
for field in ('difficulty', 'shape'):
    print(field, dict(collections.Counter(t[field] for t in trails)))
print('with a description:', sum(1 for t in trails if t['description']))
print('yosemite top 8:', [t['name'] for t in sorted((t for t in trails if t['parkId'] == 'yosemite'), key=lambda t: t['rank'])[:8]])
