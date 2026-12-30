"""Draws every built route on its map into one PNG, for checking by eye.

Run from the working folder:  python <repo>/scripts/trail-maps/sheet.py out.png [park ...]
"""
import base64, io, pathlib, re, sys
from PIL import Image, ImageDraw

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import PARKS, config, load

tiles = []
for park in sys.argv[2:] or PARKS:
    f = pathlib.Path(park) / 'data.json'
    if not f.exists():
        continue
    data = load(f)
    for key in config(park).TRAILS:
        if key not in data:
            continue
        d = data[key]
        # The card's 720x600 cut out of the wider art.
        ax, ay, aw, ah = d['art']
        art = Image.open(io.BytesIO(base64.b64decode(d['img'].split(',')[1]))).convert('RGB')
        k = art.width / aw
        im = art.resize((720, 600), Image.LANCZOS, box=(-ax * k, -ay * k, (720 - ax) * k, (600 - ay) * k))
        draw = ImageDraw.Draw(im)
        def line(path, color, width):
            for seg in path.split('M')[1:]:
                pts = [tuple(map(float, p.split())) for p in seg.split('L')]
                if len(pts) > 1:
                    draw.line(pts, fill=color, width=width, joint='curve')
        line(''.join(d['river']), '#3F7FA6', 3)
        line(''.join(d['other']), '#8A6F50', 2)
        line(d['path'] + ''.join(d['loop']), '#D8531E', 6)
        ends = ((d['s'][-1][2:], '#222222'), (d['s'][0][2:], '#FFFFFF')) if d['s'] else (((360, 300), '#2D5016'),)
        for (x, y), color in ends:
            draw.ellipse((x - 9, y - 9, x + 9, y + 9), fill=color, outline='#222222', width=3)
        draw.rectangle((0, 0, 720, 26), fill='#FFFFFF')
        draw.text((6, 4), f"{park}-{key}  {d['mapped']} mi  +{d['up']}/-{d['down']} ft {','.join(d.get('sources', []))}" if d['s'] else f'{park}-{key}  map only', fill='#000000', font_size=18)
        tiles.append(im)
cols = 3
sheet = Image.new('RGB', (cols * 726, -(-len(tiles) // cols) * 606), '#FFFFFF')
for i, im in enumerate(tiles):
    sheet.paste(im, ((i % cols) * 726, (i // cols) * 606))
sheet.save(sys.argv[1])
print(len(tiles), 'maps ->', sys.argv[1])
