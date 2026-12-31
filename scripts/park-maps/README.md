# Measuring a park's trails

1. Add `trails/<park-id>.json` (park ids as in `src/data/parks.ts`). If one box would be very large, split it into `<park-id>-<area>.json`.
2. `python scripts/park-maps/measure.py <park-id> --work <folder> [trail-id ...]`
3. `python scripts/park-maps/report.py --work <folder> --out <page.html> [park-id ...]`
4. Look at every flagged trail. Fix the route, or record why the difference is fine.

## The recipe

```json
{"name": "Zion", "bbox": [west, south, east, north], "trails": [
  {"id": "angels-landing", "name": "Angels Landing", "shape": "outAndBack",
   "points": [[-112.95, 37.26], "way:Angels Landing Trail"],
   "published": {"miles": 5.4, "climb": 1488, "source": "nps", "url": "https://...", "note": ""},
   "permit": "Lottery permit"}
]}
```

- `shape`: `outAndBack` (points run one way), `loop` (first point repeats at the end) or `oneWay`.
- `points`: `[lon, lat]`, `"way:Name"` or the name of a mapped place. Start at a trailhead. Put coordinates on the path itself; a point 100 ft off can send the route down the wrong one.
- `published.miles` is the whole hike (round trip for out and back). `source` is `nps` or `guide`. Leave out what is not published. Never fill a figure from memory.
- Optional: `"canyon": true` (walled canyon), `"roads": true` (the hike really uses a road), `"accepted": {"why": "...", "miles": "published", "climb": "measured"}` once reviewed (add `"line": "checked"` only if the route away from USGS was checked), and `published.climbSource` / `climbUrl` when the climb comes from somewhere else than the length.

## Rules

- Figures: NPS first, then a reliable guide, always with its link. The app's old figures are rough and are not a source.
- The elevation gain shown is always the measured climb; a published climb is only a check. Height charts read relative to the trailhead.
- Climb counts every rise of 5 ft or more (set 2026-12-30: 10 ft lost the small ups and downs on rolling trails, and under 5 ft starts counting height noise). Published figures are calibrated differently from each other, so close is good enough.
- Climb counts every uphill over the whole hike. An NPS one-way gain plus loss equals an out-and-back climb.
- Long trails are the full official version.
- Never record closures or open/closed status. The app reads that live from NPS alerts, so nothing is kept up by hand.
- Each park shows 10 trails by default, chosen by popularity (NPS and guide coverage, then our users' logs). It is not a recommendation or a ranking to show as one. Closed trails stay listed.
- Warnings: where NPS advises against something (a season, a time of day, a rim-to-river day hike), add `"warning": {"text": "...", "url": "..."}` at NPS's level of caution. Never soften or contradict NPS.
- Listed trails start at a trailhead. Connectors are not listed but can build loops.
- Lines are drawn from OpenStreetMap, the same source as the network. USGS is the second opinion.

## What the flags mean

- miles or climb differs: more than 10% (length) or 25% (climb) from the published figure. Check the start, the end and the way back first; NPS park "maps" pages often name the return trails.
- line differs: over 10% of the line is more than 100 ft from the USGS line. The review page compares each trail with USGS's version of the same hike (same points, length within 20%) and lists it only when 10% or more is over 200 ft away, drawing both lines. Smaller gaps, and trails USGS does not map, are not listed. Where the NPS trail service (mapservices.nps.gov, NationalDatasets/NPS_Public_Trails_Geographic) has the trail, use it to decide which line is right, then set `accepted.lineChecked`.
