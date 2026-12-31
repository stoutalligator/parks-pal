"""Review page for one park: each hike's measured figures, the NPS figures for comparison, and its route on the network.

    python scripts/nps-trails/page.py <park name> <network.json> <hikes.json> <nps.json> <out.html>

nps.json: {hike title: {"miles", "climb", "url", "note"}} and, under "_missing", [[area, title, miles]] not measured.
"""
import html, json, math, pathlib, sys

park, net, hikes, nps, out = sys.argv[1:]
C, H, N = (json.loads(pathlib.Path(p).read_text(encoding='utf-8')) for p in (net, hikes, nps))
e = html.escape


def drawing(lines):
    pts = [p for l in lines for p in l]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    k = math.cos(math.radians(ys[0]))
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    span = max((max(xs) - min(xs)) * k, max(ys) - min(ys), .004) * 1.25
    xy = lambda p: f'{(p[0] - cx) * k / span * 300 + 150:.1f},{(cy - p[1]) / span * 300 + 150:.1f}'
    near = [c['line'] for c in C if any(abs(p[0] - cx) * k < span * .6 and abs(p[1] - cy) < span * .6 for p in c['line'])]
    draw = lambda ls, colour, w: ''.join(f'<polyline points="{" ".join(map(xy, l))}" fill="none" stroke="{colour}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>' for l in ls)
    start = xy(lines[0][0]).split(',')
    return (f'<svg viewBox="0 0 300 300" role="img" aria-label="Route">{draw(near, "#c9cdc3", 1.2)}{draw(lines, "#d4643a", 3.2)}'
            f'<circle cx="{start[0]}" cy="{start[1]}" r="5" fill="#2D5016"/></svg>')


cards, flagged, ok = [], 0, 0
for r in H:
    n = N.get(r['title'], {})
    listed = r['listed'] or n.get('miles')
    if 'error' in r:
        state, body = 'Not measured', f'<p class="warn">{e(r["error"])}</p>'
    else:
        far = listed and abs(r['miles'] - listed) > max(.5, .25 * listed)
        u = r.get('usgsMiles')
        apart = u is not None and abs(u - r['miles']) > max(.15, .1 * r['miles'])
        second = ('USGS does not map this' if r.get('onUsgs') == 0 else f'USGS maps {r["onUsgs"]}% of this route' if u is None
                  else f'USGS lines give {u:g} mi' + (' (differs)' if apart else '')) if 'onUsgs' in r else ''
        state = 'Differs' if far else 'Lines differ' if apart else 'Agrees' if listed else 'No NPS length'
        body = (drawing(r['line']) + f'<table><tr><th></th><th>Measured</th><th>NPS</th></tr>'
                f'<tr><td>Miles</td><td><b>{r["miles"]:g}</b></td><td>{f"{listed:g}" if listed else ""}</td></tr>'
                f'<tr><td>Elevation gain (ft)</td><td><b>{r["climb"]:,}</b></td><td>{f"{n['climb']:,}" if n.get("climb") is not None else ""}</td></tr></table>'
                f'<p class="{"warn" if apart else "note"}">{second}</p>')
    if n.get('note'):
        body += f'<p class="note">{e(n["note"])}</p>'
    flagged += state in ('Differs', 'Not measured', 'Lines differ')
    ok += state == 'Agrees'
    link = f'<a href="{e(n["url"])}" target="_blank" rel="noopener">NPS page</a>' if n.get('url') else ''
    cards.append(f'<article data-s="{"check" if state in ("Differs", "Not measured", "Lines differ") else "ok"}"><header><h3>{e(r["title"])}</h3>'
                 f'<span class="{"bad" if state in ("Differs", "Not measured", "Lines differ") else ""}">{state}</span></header><small>{e(r["area"])}</small>{body}{link}</article>')
missing = ''.join(f'<tr><td>{e(a)}</td><td>{e(t)}</td><td>{m:g}</td></tr>' for a, t, m in N.get('_missing', []))
page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(park)} trails: measured</title><style>
body{{margin:0;padding:20px 16px 48px;background:#fff;color:#23301b;font:15px/1.45 system-ui,sans-serif;max-width:1040px;margin-inline:auto}}
h1,h2,h3{{font-family:Rockwell,"Roboto Slab",Georgia,serif;color:#2D5016;line-height:1.2;margin:0}}h1{{font-size:26px}}h2{{font-size:19px;margin:30px 0 8px}}h3{{font-size:16px}}
nav{{display:flex;gap:8px;margin:14px 0}}button{{border:1.5px solid #2D5016;background:#fff;color:#2D5016;border-radius:999px;padding:7px 16px;font:inherit;cursor:pointer}}button[aria-pressed=true]{{background:#2D5016;color:#fff}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(285px,1fr));gap:14px}}article{{border-radius:16px;padding:14px;box-shadow:0 3px 14px #0000001f}}article[hidden]{{display:none}}
header{{display:flex;justify-content:space-between;gap:8px;align-items:start}}header span{{font-size:12px;white-space:nowrap;border-radius:999px;padding:2px 10px;background:#e8f0e2}}header span.bad{{background:#9a4a12;color:#fff}}
small{{color:#6d7a64}}svg{{width:100%;background:#f7f7f3;border-radius:10px;margin:8px 0}}table{{border-collapse:collapse;width:100%;font-size:14px}}td,th{{text-align:left;padding:4px 6px 4px 0;border-bottom:1px solid #e5e8e0}}
.warn{{color:#9a4a12}}.note{{color:#6d7a64;font-size:13px}}p.warn{{font-size:13px}}a{{color:#2D5016;font-size:13px}}
</style></head><body><h1>{e(park)}: measured trails</h1>
<p>{len(H)} hikes. {ok} are not far from the NPS length (flagged only beyond 25% and half a mile), {flagged} need a look. Orange is the route we measured, grey is the rest of the OpenStreetMap network, and the green dot is where we start. Lines © OpenStreetMap contributors, heights from USGS. NPS figures are for comparison only.</p>
<nav><button data-f="check" aria-pressed="true">Need a look</button><button data-f="all" aria-pressed="false">All</button></nav>
<div class="grid">{''.join(cards)}</div>
{f"<h2>Listed by NPS, not measured yet</h2><table><tr><th>Area</th><th>Trail</th><th>NPS miles</th></tr>{missing}</table>" if missing else ""}
<script>const set=f=>{{document.querySelectorAll('article').forEach(a=>a.hidden=f!=='all'&&a.dataset.s!==f);document.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===f))}};
document.querySelectorAll('button').forEach(b=>b.onclick=()=>set(b.dataset.f));set('check')</script></body></html>'''
pathlib.Path(out).write_text(page, encoding='utf-8')
print(len(H), 'hikes,', ok, 'agree,', flagged, 'to check,', len(page) // 1000, 'KB')
