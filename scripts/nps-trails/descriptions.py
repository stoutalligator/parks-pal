"""NPS's own short description for each hike, matched by name: python descriptions.py -> descriptions.json

Reads the park's "things to do" and "places" lists. Only a confident name match is used; the rest stay blank.
The key is read from NPS_API_KEY in the repo's .env files and is never printed."""
import html
import json
import re
import time
import urllib.parse
import urllib.request

from hikes_common import HERE, hikes_by_code, key, words

API_CODE = {'kica': 'seki', 'virg': 'viis'}


def fetch(endpoint, code, api_key):
    url = f'https://developer.nps.gov/api/v1/{endpoint}?' + urllib.parse.urlencode(dict(parkCode=code, limit=600))
    request = urllib.request.Request(url, headers={'X-Api-Key': api_key, 'User-Agent': 'trail-research'})
    for wait in (5, 30, None):
        try:
            with urllib.request.urlopen(request, timeout=90) as r:
                return json.load(r)['data']
        except OSError:
            if wait is None:
                raise
            time.sleep(wait)


def plain(s):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', s or '')).split())


def main():
    api_key = key()
    found, total = {}, 0
    for code, rows in hikes_by_code().items():
        items = []
        for endpoint in ('thingstodo', 'places'):
            for x in fetch(endpoint, API_CODE.get(code, code), api_key):
                text = plain(x.get('shortDescription') or x.get('listingDescription'))
                if text:
                    items.append((words(x['title']), endpoint != 'thingstodo', len(x['title']), text, x.get('url')))
        for r in rows:
            total += 1
            name = words(r['title'])
            if not name:
                continue
            # Same words, or the NPS title only adds "hike the ..." around them.
            matches = [i for i in items if i[0] == name] or [i for i in items if name <= i[0] and len(i[0] - name) <= 1]
            if matches:
                best = min(matches, key=lambda i: (i[1], i[2]))
                found.setdefault(code, {})[r['title']] = {'text': best[3], 'url': best[4]}
        print(code, len(found.get(code, {})), 'of', len(rows), flush=True)
    # Picked by hand where the NPS item title doesn't match the hike's name.
    for code, rows in json.loads((HERE / 'descriptions-manual.json').read_text(encoding='utf-8')).items():
        found.setdefault(code, {}).update(rows)
    with open(HERE / 'descriptions.json', 'w', encoding='utf-8') as f:
        json.dump(found, f, ensure_ascii=False, indent=1)
    print(sum(map(len, found.values())), 'of', total, 'have an NPS description')


if __name__ == '__main__':
    main()
