"""Paper-layer backgrounds for the park maps, one per park area: python basemap.py <park id|all> [area ...]

Writes work/basemaps/<park>-<area>.webp and the box each picture covers in work/basemaps/index.json.
Ground heights and lakes come from USGS; the look matches scripts/trail-maps/maps.py."""
import io
import json
import math
import pathlib
import shutil
import sys
import time
import urllib.parse
import urllib.request

import numpy as np
from PIL import Image, ImageDraw

from hikes_common import HERE, ROOT, slug

OUT = HERE / 'work' / 'basemaps'
DEM = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage'
LAKES = 'https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/12/query'
# A river too wide to be a line is an "area", not a lake: asked for where one runs through the picture.
RIVERS = {'gateway-arch': 'https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/9/query'}
SHEETS = ['#8FAE7C', '#A9C08C', '#C3D09F', '#DDDCB0', '#EBD9AE', '#E9C796', '#F1DDBB']
WATER = '#A9CBD0'
ALL = '*'
# Picture pixels along the longer side, and height samples per picture pixel (coarse, so the cut edges stay simple).
SIDE, SAMPLE = 1600, .4
# Country kept around the trails, as a share of their spread.
MARGIN = .2
# Coastal parks, where ground at or below sea level is painted as water.
SEA = {'acadia', 'biscayne', 'channel-islands', 'dry-tortugas', 'glacier-bay', 'hawaii-volcanoes', 'katmai', 'kenai-fjords',
       'lake-clark', 'national-park-samoa', 'redwood', 'virgin-islands', 'olympic', 'everglades', 'isle-royale'}
# Parks with no trails to frame a picture around: lat, lon, and how many degrees of latitude to show.
BARE = {'gates-arctic': (67.78, -153.3, 3.0), 'kobuk-valley': (67.35, -159.2, 1.4),
        'dry-tortugas': (24.632, -82.897, .1), 'gateway-arch': (38.6247, -90.1848, .02)}


def ask(url, params):
    for wait in (5, 15, 30, None):
        try:
            with urllib.request.urlopen(url + '?' + urllib.parse.urlencode(params), timeout=120) as r:
                return r.read()
        except OSError:
            if wait is None:
                raise
            time.sleep(wait)


def soften(a, n):
    near = np.pad(a, n, mode='edge')
    c = np.cumsum(np.cumsum(np.pad(near, ((1, 0), (1, 0))), 0), 1)
    k = 2 * n + 1
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / k ** 2


def hexc(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def stack(z):
    low, high = np.percentile(z, 2), np.percentile(z, 98)
    band = np.floor(np.clip((z - low) / max(high - low, 1), 0, .999) * len(SHEETS)).astype(int)
    img = np.array([hexc(c) for c in SHEETS])[band]

    def shifted(d):
        return np.pad(band, ((d, 0), (d, 0)), mode='edge')[:band.shape[0], :band.shape[1]]

    shadow = np.zeros(band.shape)
    for d in range(2, 15, 2):
        shadow = np.maximum(shadow, (shifted(d) > band) * (1 - d / 16))
    img = img * (1 - .3 * shadow)[..., None] + ((band > shifted(2)) * 26)[..., None]
    return Image.fromarray(np.clip(img, 0, 255).astype('uint8'))


def box(trails, park):
    if not trails:
        lat, lon, h = BARE[park]
        k = math.cos(math.radians(lat))
        w = h * 4 / 3
        return [lon - w / k / 2, lat - h / 2, lon + w / k / 2, lat + h / 2], (w, h)
    lons = [p[0] for t in trails for piece in t['line'] for p in piece]
    lats = [p[1] for t in trails for piece in t['line'] for p in piece]
    cx, cy = (min(lons) + max(lons)) / 2, (min(lats) + max(lats)) / 2
    k = math.cos(math.radians(cy))
    # At least about 2 km across, and no thinner than 3 to 4 either way.
    w, h = max((max(lons) - min(lons)) * k, .02), max(max(lats) - min(lats), .02)
    w, h = max(w, h * .75) * (1 + 2 * MARGIN), max(h, w * .75) * (1 + 2 * MARGIN)
    return [cx - w / k / 2, cy - h / 2, cx + w / k / 2, cy + h / 2], (w, h)


def heights(data):
    """Feet or metres as sent. The server leaves out tiles that are all sea, which Pillow would fill with junk."""
    im = Image.open(io.BytesIO(data))
    tags = im.tag_v2
    if 322 not in tags:
        return np.asarray(im).astype(float)
    (w, h), tw, th = im.size, tags[322], tags[323]
    out = np.full((h, w), -9999.0)
    order = '<' if data[:2] == b'II' else '>'
    for i, (at, count) in enumerate(zip(tags[324], tags[325])):
        if count:
            y, x = divmod(i, -(-w // tw))
            y, x = y * th, x * tw
            out[y:y + th, x:x + tw] = np.frombuffer(data, order + 'f4', tw * th, at).reshape(th, tw)[:h - y, :w - x]
    return out


def render(trails, park, path):
    bb, (w, h) = box(trails, park)
    size = (SIDE, round(SIDE * h / w)) if w >= h else (round(SIDE * w / h), SIDE)
    ask_size = f'{round(size[0] * SAMPLE)},{round(size[1] * SAMPLE)}'
    data = ask(DEM, dict(bbox=','.join(map(str, bb)), bboxSR=4326, imageSR=4326, size=ask_size, f='image', format='tiff', pixelType='F32', adjustAspectRatio='false'))
    dem = heights(data)
    land = np.isfinite(dem) & (dem > -500)
    dem = np.where(land, dem, dem[land].min() if land.any() else 0)
    z = Image.fromarray(soften(soften(dem, 3), 3).astype('float32'), 'F').resize(size, Image.BICUBIC)
    im = stack(np.asarray(z).astype(float))
    if park in SEA:
        sea = Image.fromarray(np.where((dem <= .2) | ~land, 255, 0).astype('uint8')).resize(size, Image.BILINEAR).point(lambda v: 255 if v > 127 else 0)
        im.paste(Image.new('RGB', size, WATER), (0, 0), sea)

    found = []
    for url, where in [(LAKES, 'areasqkm>0.005')] + ([(RIVERS[park], '1=1')] if park in RIVERS else []):
        found += json.loads(ask(url, dict(geometry=','.join(map(str, bb)), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326,
                                          spatialRel='esriSpatialRelIntersects', outFields='objectid', f='geojson', where=where,
                                          maxAllowableOffset=(bb[2] - bb[0]) / 1500)))['features']
    mask = Image.new('L', size, 0)
    px = lambda q: ((q[0] - bb[0]) / (bb[2] - bb[0]) * size[0], (bb[3] - q[1]) / (bb[3] - bb[1]) * size[1])
    for f in found:
        g = f['geometry']
        for poly in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
            one = Image.new('L', size, 0)
            draw = ImageDraw.Draw(one)
            for i, ring in enumerate(poly):
                draw.polygon([px(c) for c in ring], fill=0 if i else 255)
            mask.paste(255, (0, 0), one)
    im.paste(Image.new('RGB', size, WATER), (0, 0), mask)
    im.save(path, 'WEBP', quality=60, method=6)
    return dict(box=[round(v, 5) for v in bb], width=size[0], height=size[1])


def main():
    if sys.argv[1] == 'publish':
        return publish()
    every = json.loads((HERE / 'app-trails.json').read_text(encoding='utf-8'))
    for park in sorted({t['parkId'] for t in every} | set(BARE)) if sys.argv[1] == 'all' else [sys.argv[1]]:
        make(park, sys.argv[2:], [t for t in every if t['parkId'] == park])


def publish():
    """Copies the pictures into the app and writes src/data/parkBasemaps.ts."""
    app = ROOT / 'src/assets/maps/parks'
    app.mkdir(parents=True, exist_ok=True)
    index = json.loads((OUT / 'index.json').read_text(encoding='utf-8'))
    rows = []
    for name, m in sorted(index.items()):
        shutil.copyfile(OUT / f'{name}.webp', app / f'{name}.webp')
        area = '*' if m['area'] == ALL else m['area']
        rows.append(f"  {{ parkId: {json.dumps(m['park'])}, area: {json.dumps(area, ensure_ascii=False)}, box: {m['box']}, source: require('@/assets/maps/parks/{name}.webp') }},")
    (ROOT / 'src/data/parkBasemaps.ts').write_text(
        '// Written by scripts/nps-trails/basemap.py; do not edit.\n'
        "import { ParkBasemap } from '@/types';\n\n"
        '/** area "*" is the whole park; a park with one area has only that one. */\n'
        'export const PARK_BASEMAPS: ParkBasemap[] = [\n' + '\n'.join(rows) + '\n];\n', encoding='utf-8')
    print(len(rows), 'pictures,', round(sum(p.stat().st_size for p in app.glob('*.webp')) / 1e6, 1), 'MB')


def make(park, wanted, trails):
    OUT.mkdir(parents=True, exist_ok=True)
    index_path = OUT / 'index.json'
    index = json.loads(index_path.read_text(encoding='utf-8')) if index_path.exists() else {}
    areas = sorted({t['area'] for t in trails}) or ['']
    # A park with several areas also gets one picture of all of it, for the whole-park view.
    if len(areas) > 1:
        areas.append(ALL)
    for area in wanted or areas:
        name = f'{park}--{slug(area) or ("all" if area == ALL else "")}'
        path = OUT / f'{name}.webp'
        if name in index and path.exists():
            continue
        try:
            made = render([t for t in trails if area in (ALL, t['area'])], park, path)
        except Exception as e:  # keep going; a rerun picks up what failed
            print('FAILED', name, str(e)[:120], flush=True)
            continue
        index[name] = dict(park=park, area=area, **made)
        index_path.write_text(json.dumps(index, indent=1), encoding='utf-8')
        print(name, index[name]['width'], 'x', index[name]['height'], round(path.stat().st_size / 1000), 'KB', flush=True)


if __name__ == '__main__':
    main()
