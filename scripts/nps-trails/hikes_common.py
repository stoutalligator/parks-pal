"""Shared by descriptions.py and export.py."""
import json
import pathlib
import re
import unicodedata

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
FILLER = {'the', 'a', 'to', 'and', 'of', 'trail', 'trails', 'hike', 'hiking', 'walk', 'loop', 'path'}


def ascii_lower(s):
    return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower().replace("'", '')


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', ascii_lower(s)).strip('-')


def words(s):
    return frozenset(re.findall(r'[a-z0-9]+', ascii_lower(s))) - FILLER


def key():
    for f in ROOT.glob('.env*'):
        found = re.search(r'^NPS_API_KEY=[\'"]?([^\s\'"]+)', f.read_text(encoding='utf-8'), re.M)
        if found:
            return found.group(1)
    raise SystemExit('NPS_API_KEY not found')


def hikes_by_code():
    """Only hikes with a mapped line: the rest are left out of the app."""
    return {p.name.split('.')[0]: [r for r in json.loads(p.read_text(encoding='utf-8')) if r.get('line')]
            for p in sorted((HERE / 'hikes').glob('*.hikes.json'))}
