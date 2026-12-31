"""A park's hikes from the NPS API, with the sentences that mention lengths and climbs.

    python scripts/nps-trails/hikes.py <park code> <out.json>

The key is read from NPS_API_KEY in the repo's .env files and is never printed.
"""
import html, json, pathlib, re, sys, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
FIGURE = re.compile(r'(\d|\bone\b|\btwo\b|\bhalf\b|\bquarter\b)[\s-]*(mi\b|mile|km|feet|foot|ft\b|meter)|elevation', re.I)


def key():
    for f in ROOT.glob('.env*'):
        found = re.search(r'^NPS_API_KEY=[\'"]?([^\s\'"]+)', f.read_text(encoding='utf-8'), re.M)
        if found:
            return found.group(1)
    raise SystemExit('NPS_API_KEY not found')


def text(s):
    s = re.sub(r'<(br|/p|/li|/tr|/h\d|/div|/ul)[^>]*>', '\n', s or '')
    s = html.unescape(re.sub(r'<[^>]+>', ' ', s))
    return [' '.join(x.split()) for x in s.split('\n') if x.strip()]


code, out = sys.argv[1:]
url = 'https://developer.nps.gov/api/v1/thingstodo?' + urllib.parse.urlencode(dict(parkCode=code, limit=200))
data = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'X-Api-Key': key(), 'User-Agent': 'trail-research'}), timeout=90))['data']
hikes = []
for x in data:
    if not any(a['name'] == 'Hiking' for a in x.get('activities', [])):
        continue
    body = text(x.get('shortDescription')) + text(x.get('longDescription'))
    sentences = [s for line in body for s in re.split(r'(?<=[.!?])\s+', line)]
    hikes.append(dict(title=x['title'], url=x['url'], lat=x.get('latitude'), lon=x.get('longitude'), text=body,
                      figures=list(dict.fromkeys(s for s in sentences if FIGURE.search(s)))))
pathlib.Path(out).write_text(json.dumps(hikes, ensure_ascii=False, indent=1), encoding='utf-8')
print(code, len(data), 'things to do,', len(hikes), 'hikes')
