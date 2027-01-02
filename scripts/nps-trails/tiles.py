"""The park maps as small squares (web map tiles), detailed where the trails are:
python tiles.py <park id> ...

Writes work/tiles/<park>/<zoom>/<x>/<y>.webp and work/tiles/<park>/manifest.json; upload-maps.mjs
puts them in Supabase storage. One color scale per park, so nothing changes color as the map zooms.
Heights and lakes come from USGS; the look matches basemap.py."""
import io
import json
import math
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image, ImageChops, ImageDraw

import basemap
from hikes_common import HERE

OUT = HERE / 'work' / 'tiles'
TILE = 512
# Tiles rendered together, a side: one download covers them all.
BLOCK = 4
# Picture pixels drawn around a block and thrown away, so shadows and smoothing meet at the seams.
PAD = 32
# Height samples per picture pixel.
SAMPLE = .4
# Color steps between the lowest and highest ground; more than the seven colors, so close views have shape.
BANDS = 14
WHOLE = range(8, 12)
# Metres from a trail line within which each closer zoom is drawn.
REACH = {12: 5000, 13: 2000, 14: 700, 15: 300}
BARE_ZOOMS = range(7, 11)
HALF = 20037508.342789244
# Coasts where "low ground is sea" alone drowns flat land: inside the counties their sea is the Census water areas,
# and only outside them (open ocean, or across a border) does low ground count.
SHORE = {'biscayne', 'everglades', 'acadia', 'olympic', 'isle-royale'}
# Height in metres below which ground outside the counties is water: sea level, unless the water is a lake.
LEVEL = {'isle-royale': 184.5}
TIGER = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/'


def mercator(lon, lat):
    """Position from 0 to 1, left to right and top to bottom, of the whole world's square."""
    y = math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
    return (lon + 180) / 360, (1 - y / math.pi) / 2


def bounds(trails):
    points = [mercator(*p) for t in trails for piece in t['line'] for p in piece]
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    return min(xs), min(ys), max(xs), max(ys)


def covering(box, zoom):
    n = 2 ** zoom
    return {(x, y) for x in range(int(box[0] * n), int(box[2] * n) + 1) for y in range(int(box[1] * n), int(box[3] * n) + 1)}


def grown(box, side, up, least):
    """The box with room around it: a share of its larger side, at least `least` metres on the ground."""
    size = max(box[2] - box[0], box[3] - box[1])
    lat = math.atan(math.sinh(math.pi * (1 - (box[1] + box[3]))))
    floor = least / (2 * HALF * math.cos(lat))
    w, h = max(size * side, floor), max(size * up, floor)
    return box[0] - w, box[1] - h, box[2] + w, box[3] + h


def bare(park):
    """For a park with no trails: a stand-in "trail" across the ground basemap.py shows for it."""
    lat, lon, h = basemap.BARE[park]
    w = h * 4 / 3 / math.cos(math.radians(lat))
    return dict(area='', line=[[[lon - w / 2, lat - h / 2], [lon + w / 2, lat + h / 2]]])


def near(trails, zoom, reach):
    """The tiles within `reach` metres of a trail line."""
    n = 2 ** zoom
    found = set()
    for t in trails:
        for piece in t['line']:
            for a, b in zip(piece, piece[1:] or piece):
                (x0, y0), (x1, y1) = mercator(*a), mercator(*b)
                r = reach / (2 * HALF * math.cos(math.radians(a[1])))
                steps = int(max(abs(x1 - x0), abs(y1 - y0)) * n * 2) + 1
                for i in range(steps + 1):
                    x, y = x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps
                    found |= {(col, row) for col in range(int((x - r) * n), int((x + r) * n) + 1) for row in range(int((y - r) * n), int((y + r) * n) + 1)}
    return found


def wanted(trails):
    """Every tile to draw, by zoom: the whole park from far off, then closer only near trails."""
    # With no trails there is nothing to look at closely, and these parks are vast.
    if not trails[0].get('id'):
        return {z: covering(grown(bounds(trails), .15, .15, 3000), z) for z in BARE_ZOOMS}
    tiles = {}
    for z in WHOLE:
        # Tall, for a full screen looking at the whole park.
        tiles[z] = covering(grown(bounds(trails), .3, .8, 3000), z)
    # Closer levels only near the trails themselves, reaching farther the wider the level.
    for z, reach in REACH.items():
        tiles[z] = near(trails, z, reach)
    return tiles


def ramp():
    stops = np.array([basemap.hexc(c) for c in basemap.SHEETS])
    at = np.linspace(0, len(stops) - 1, BANDS)
    return np.stack([np.interp(at, range(len(stops)), stops[:, i]) for i in range(3)], 1)


def draw(z, low, high, colors):
    band = np.floor(np.clip((z - low) / (high - low), 0, .999) * BANDS).astype(int)
    img = colors[band]

    def shifted(d):
        return np.pad(band, ((d, 0), (d, 0)), mode='edge')[:band.shape[0], :band.shape[1]]

    shadow = np.zeros(band.shape)
    for d in range(1, 8):
        shadow = np.maximum(shadow, (shifted(d) > band) * (1 - d / 8))
    img = img * (1 - .28 * shadow)[..., None] + ((band > shifted(1)) * 24)[..., None]
    return Image.fromarray(np.clip(img, 0, 255).astype('uint8'))


def elevation(box3857, size):
    data = basemap.ask(basemap.DEM, dict(bbox=','.join(map(str, box3857)), bboxSR=3857, imageSR=3857, size=f'{size[0]},{size[1]}',
                                         f='image', format='tiff', pixelType='F32', adjustAspectRatio='false'))
    dem = basemap.heights(data)
    land = np.isfinite(dem) & (dem > -500)
    return np.where(land, dem, 0), land


def scale(trails):
    """The park's lowest and highest ground, from one coarse look at all of it."""
    b = grown(bounds(trails), .1, .1, 2000)
    box = (b[0] * 2 * HALF - HALF, HALF - b[3] * 2 * HALF, b[2] * 2 * HALF - HALF, HALF - b[1] * 2 * HALF)
    wide = (box[2] - box[0]) >= (box[3] - box[1])
    size = (1200, round(1200 * (box[3] - box[1]) / (box[2] - box[0]))) if wide else (round(1200 * (box[2] - box[0]) / (box[3] - box[1])), 1200)
    dem, land = elevation(box, size)
    ground = dem[land & (dem > .5)]
    low, high = np.percentile(ground, 1), np.percentile(ground, 99.7)
    return float(low), float(max(high, low + BANDS))


def paint(mask, url, where, box3857, side, fill):
    """Fills every shape the service has over the box."""
    width = box3857[2] - box3857[0]
    px = lambda q: ((q[0] - box3857[0]) / width * side, (box3857[3] - q[1]) / width * side)
    offset = 0
    while True:
        got = json.loads(basemap.ask(url, dict(geometry=','.join(map(str, box3857)), geometryType='esriGeometryEnvelope', inSR=3857,
                                               outSR=3857, spatialRel='esriSpatialRelIntersects', outFields='objectid', f='geojson',
                                               where=where, maxAllowableOffset=width / side, resultOffset=offset)))
        for f in got['features']:
            g = f['geometry']
            for poly in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
                one = Image.new('L', (side, side), 0)
                pen = ImageDraw.Draw(one)
                for i, ring in enumerate(poly):
                    pen.polygon([px(c) for c in ring], fill=0 if i else 255)
                mask.paste(fill, (0, 0), one)
        if not (got.get('exceededTransferLimit') or got.get('properties', {}).get('exceededTransferLimit')):
            return
        offset += len(got['features'])


def water(park, box3857, side):
    """A mask of lakes (and rivers wide enough to be areas) over the box, and coastal water for SHORE parks."""
    mask = Image.new('L', (side, side), 0)
    if park in SHORE:
        paint(mask, TIGER + 'Hydro/MapServer/1/query', '1=1', box3857, side, 255)
    # 466 is swamp and marsh, which is ground to walk on, not open water.
    size = 'areasqkm>0.005' if box3857[2] - box3857[0] < 30000 else 'areasqkm>0.05'
    # Lake Superior's outline from this source loses Isle Royale; the Census water areas and LEVEL cover it.
    big = ' AND areasqkm<20000' if park in LEVEL else ''
    paint(mask, basemap.LAKES, f'ftype<>466 AND {size}{big}', box3857, side, 255)
    if park in basemap.RIVERS:
        paint(mask, basemap.RIVERS[park], '1=1', box3857, side, 255)
    return mask


def block(park, zoom, bx, by, tiles, low, high, colors, folder):
    span = 2 * HALF / 2 ** zoom
    pixel = span / TILE
    side = BLOCK * TILE + 2 * PAD
    west = -HALF + bx * BLOCK * span - PAD * pixel
    north = HALF - by * BLOCK * span + PAD * pixel
    box = (west, north - side * pixel, west + side * pixel, north)
    n = round(side * SAMPLE)
    dem, land = elevation(box, (n, n))
    z = Image.fromarray(basemap.soften(basemap.soften(dem, 2), 2).astype('float32'), 'F').resize((side, side), Image.BICUBIC)
    im = draw(np.asarray(z).astype(float), low, high, colors)
    blue = Image.new('RGB', (side, side), basemap.WATER)
    if park in basemap.SEA:
        sea = Image.fromarray(np.where((dem <= LEVEL.get(park, .2)) | ~land, 255, 0).astype('uint8')).resize((side, side), Image.BILINEAR)
        if park in SHORE:
            outside = Image.new('L', (side, side), 255)
            paint(outside, TIGER + 'State_County/MapServer/1/query', '1=1', box, side, 0)
            sea = ImageChops.multiply(sea, outside)
        im.paste(blue, (0, 0), sea.point(lambda v: 255 if v > 127 else 0))
    im.paste(blue, (0, 0), water(park, box, side))
    for x, y in tiles:
        left, top = PAD + (x - bx * BLOCK) * TILE, PAD + (y - by * BLOCK) * TILE
        path = folder / str(zoom) / str(x)
        path.mkdir(parents=True, exist_ok=True)
        im.crop((left, top, left + TILE, top + TILE)).save(path / f'{y}.webp', 'WEBP', quality=72, method=5)


def make(park, trails):
    started = time.time()
    folder = OUT / park
    trails = trails or [bare(park)]
    low, high = scale(trails)
    colors = ramp()
    tiles = wanted(trails)
    blocks = {}
    for z, found in tiles.items():
        for x, y in found:
            blocks.setdefault((z, x // BLOCK, y // BLOCK), []).append((x, y))
    print(park, sum(map(len, tiles.values())), 'tiles in', len(blocks), 'downloads; heights', round(low), 'to', round(high), 'm', flush=True)
    with ThreadPoolExecutor(6) as pool:
        jobs = [pool.submit(block, park, z, bx, by, found, low, high, colors, folder) for (z, bx, by), found in blocks.items()]
        for job in jobs:
            job.result()
    total = sum((folder / str(z) / str(x) / f'{y}.webp').stat().st_size for z, found in tiles.items() for x, y in found)
    lons = [p[0] for t in trails for piece in t['line'] for p in piece]
    lats = [p[1] for t in trails for piece in t['line'] for p in piece]
    manifest = dict(version=time.strftime('%Y%m%d%H%M%S'), bytes=total, box=[min(lons), min(lats), max(lons), max(lats)],
                    background=basemap.WATER if park in basemap.SEA else basemap.SHEETS[0],
                    tiles={str(z): sorted(f'{x}/{y}' for x, y in found) for z, found in tiles.items()})
    (folder / 'manifest.json').write_text(json.dumps(manifest, separators=(',', ':')), encoding='utf-8')
    print(park, round(total / 1e6, 1), 'MB in', round(time.time() - started), 's', flush=True)


def main():
    every = json.loads((HERE / 'app-trails.json').read_text(encoding='utf-8'))
    for t in every:
        if isinstance(t['line'], str):
            t['line'] = json.loads(t['line'])
    for park in sys.argv[1:]:
        if (OUT / park / 'manifest.json').exists():
            continue
        try:
            make(park, [t for t in every if t['parkId'] == park])
        except Exception as e:  # keep going; a rerun picks up what failed
            print('FAILED', park, str(e)[:160], flush=True)


if __name__ == '__main__':
    main()
