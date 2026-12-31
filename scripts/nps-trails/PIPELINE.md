# Trail data: NPS list, USGS measurements

Parks go in alphabetical order, one at a time. Acadia is first (2026-12-30).

**Rules:** the hike list and descriptions come from the National Park Service. Distance and climb are measured from USGS
trail lines and USGS ground heights. NPS figures are noted, not used.
Elevation gain is every rise added up, for every hike, even where NPS gives less (decided 2026-12-30).
They only catch a blatantly wrong route: flag a length more than 25% and at least 0.5 mi from NPS (2026-12-30).
Trial on the first three parks: lines and names from OpenStreetMap, heights from USGS, USGS lines as a second check.

## Steps

| # | Step | Who | Where it stands |
|---|---|---|---|
| 1 | Hike list from the NPS API (`thingstodo`, activity Hiking; key `NPS_API_KEY` in `.env*`) | Script | To be made a script |
| 2 | Check the park's area pages for hikes the API lacks or bundles together | Agent | Done by hand |
| 3 | Download USGS trail lines for every area of the park | Script | `measure.usgs` in `../park-maps`; bounding boxes by hand |
| 4 | Measure the whole network once, split at junctions | Script | `network.py` |
| 5 | Name unnamed lines from an NPS trail dataset | Script, once an agent finds the dataset | Written for Acadia in a throwaway file |
| 6 | Turn each hike's NPS directions into a route (trail names in order) | Agent | `routes-acad.json` |
| 7 | Build distance and climb | Script | `build.py` |
| 8 | Note the NPS figures and the sentence they came from | Agent | Done by hand |
| 9 | Review page | Script | `page.py` |
| 10 | Look at the hikes marked "Need a look" | Person | |

To do before running several parks: script steps 1, 3 and 5.

## What Acadia taught us

- The API list matched the website's category lists for Mount Desert Island. Schoodic was one entry covering several
  trails. Isle au Haut hikes are only on their own page.
- USGS lines for Acadia come from NPS but carry no names. NPS "Hiking Trails of Acadia 2025"
  (irma.nps.gov/DataStore/DownloadFile/745890, UTM zone 19N) named them by closeness (within 100 ft).
  Isle au Haut lines (19 miles) have no names in either source.
- 25 of 36 hikes with an NPS length measured within 15% of it. 11 differed and 3 could not be measured.
- Causes seen: carriage roads and road walks are not in the trail layer; small breaks where lines should meet; routes
  starting at the wrong end of a trail until given NPS's trailhead location.
- Route fixes must come from the NPS directions, never from nudging until the mileage matches.

## Open decisions

- What to show for a hike that cannot be measured: the NPS figure, or blank.

## Trial: Acadia, American Samoa, Arches with OpenStreetMap lines (2026-12-30)

Run order: `hikes.py` (NPS list), `download.py` (OpenStreetMap and USGS, boxes in `areas.json`), `network.py`,
`build.py <network> routes-<code>.json <hikes> <usgs>`, `page.py`. The `<code>-nps.json` files hold the NPS figures.

- The API is not enough for the hike list: Arches has one generic entry (16 trails come from the website lists), and
  American Samoa has 5 where the park's day hikes brochure has 13.
- Where USGS covers a route, its length usually sits within a few percent of the OpenStreetMap one. The USGS check is
  unreliable where it has to jump between lines, so it gives no length when it would need a detour.
- Climb as "every rise" is often far above NPS where "highest minus lowest" is close (Tower Arch 616 and 289 vs 290).
- Still open: Gorge Path and Western Mountain Loop (Acadia) do not route; the Arches visitor center trail is not mapped.

- One-way trails are counted walking uphill (the map lines have no set direction).
- Check each park for districts or islands with their own pages before writing routes.

## Trailhead-to-destination parks (added 2026-12-30, Glacier and Grand Canyon)

When NPS lists hikes as "trailhead to a lake or viewpoint", look both ends up in OpenStreetMap and route between them:
`feats.py <code> <south,west,north,east>` saves the park's named places; `route.py` finds and snaps them to the measured network.
Ends that cannot be placed stay unmeasured. Glacier's `glac` areas do not yet cover Cut Bank, Walton or Huckleberry.
