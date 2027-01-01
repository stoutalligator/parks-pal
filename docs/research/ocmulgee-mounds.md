# Ocmulgee Mounds National Park: research for park #65

Researched 2026-12-31. Nothing here is in the app or database yet.

## Status

- Signed into law 2026-12-30 (H.R. 9416), renaming Ocmulgee Mounds National Historical Park. NPS: <https://www.nps.gov/ocmu/learn/redesignation-faq.htm>
- NPS counts 65 national parks with this one.
- NPS code `ocmu`. Some NPS pages and the NPS API still say "National Historical Park".

## Park record (draft)

| Field | Value |
|---|---|
| id | `ocmulgee-mounds` |
| name | Ocmulgee Mounds |
| state | Georgia |
| region | Southeast (check against the app's region names) |
| establishedYear | 2026 (as a national park; protected by NPS since 1936) |
| acres | 1,860 per the NPS nature page. **Check:** the new law also moves about 134 acres into trust for the Muscogee (Creek) Nation |
| lat, lng | 32.838, -83.602 |
| darkSkyPark | false (the park closes at 5 pm) |

**Description draft:** More than 12,000 years of people have lived on this rise above the Ocmulgee River in Macon, Georgia, the ancestral homeland of the Muscogee (Creek) Nation. Stand below the 55-foot Great Temple Mound, step inside the reconstructed Earth Lodge onto a clay floor about 1,000 years old, and walk wetland trails where egrets fish and alligators sun themselves in warmer months.

## Visiting

- Grounds and trails: 8 am to 5 pm daily. Visitor Center and Earth Lodge: 9 am to 5 pm. Closed Thanksgiving, December 25 and January 1.
- No entrance fee listed. No campground.
- 1207 Emery Highway, Macon, GA 31217. Phone (478) 752-8257.
- Leashed pets allowed on trails. Bikes only on the Heritage Trail, River Trail and park road.
- No climbing on the mounds (NPS basic information page, checked 2027-01-01).
- Vehicles taller than 8 ft 6 in cannot pass the tunnel to the back of the park.

**Closures on 2026-12-31:** River Trail boardwalk closed (structural), cutting access to the Heritage Trail and river; River Trail sometimes closed under I-16 for bridge work.

**Safety:** alligators (March to November), copperheads and cottonmouths, humid summers in the upper 80s to 100 degrees F, a drop-off beside part of the Opelofa Loop.

## Highlights

| Place | Facts (NPS) |
|---|---|
| Earth Lodge | Reconstructed council chamber; original clay floor dated to about 1015, with a bird effigy |
| Great Temple Mound | 55 ft, built in four stages; an estimated 10 million basket loads |
| Funeral Mound | Built in seven stages, nearly 50 ft originally, 20 ft now after 1870s railroad work |
| Cornfield Mound | Built over a cultivated field; charred corncobs found beneath |
| British Trading Post | Founded 1690, five-sided stockade |
| Civil War earthworks and Dunlap House | Battle of Dunlap Hill, July 1864 |
| Clay Pond | Best wildlife viewing |

## One-day guide (draft)

- **Morning:** See the museum, then walk to the Earth Lodge and step inside.
- **Midday:** Follow the Main Trail to the Trading Post site and see both Temple Mounds.
- **Afternoon:** Walk the Opelofa Trail past Clay Pond, watching for egrets, turtles and, in warm months, alligators.
- **Evening:** Drive to the Funeral Mound and walk its short loop before the gates close at 5.

## Trails

NPS lists: Main, Ocmulgee River, Heritage, Dunlap, McDougal, Bartram, Funeral Loop, Hitchiti Village Site, Southeast Mound, Cornfield Mound, Opelofa Loop and Opelofa. NPS gives a length for only two (Main Trail 0.5 mi, Funeral Loop 0.5 mi). Measured figures are on the trail review page, built the same way as the other parks.

## Animals (draft)

Presence is from the NPS species list for `ocmu` (32 mammals, 35 reptiles, 26 amphibians, 172 birds). Rarity, seasons and viewing notes are my drafts and need a check unless marked NPS.

| Name | Scientific name | Rarity | Where and when |
|---|---|---|---|
| White-tailed Deer | *Odocoileus virginianus* | Common | Forest edges and open fields (NPS); dawn and dusk |
| American Alligator | *Alligator mississippiensis* | Uncommon | Clay Pond, March to November (NPS) |
| River Otter | *Lontra canadensis* | Rare | Clay Pond and Walnut Creek in winter (NPS) |
| American Beaver | *Castor canadensis* | Uncommon | Walnut Creek wetlands (NPS) |
| Great Egret | *Ardea alba* | Common | Fishing at Clay Pond (NPS) |
| Anhinga | *Anhinga anhinga* | Uncommon | Walnut Creek wetlands, warmer months |
| Eastern Bluebird | *Sialia sialis* | Common | Open fields around the mounds, all year |
| River Cooter | *Pseudemys concinna* | Common | Basking on logs, warm days |
| Cottonmouth | *Agkistrodon piscivorus* | Uncommon | Wet edges; give it plenty of space (NPS) |

## Plants (draft)

All are on the NPS species list (411 vascular plants). The NPS plants page did not load, so descriptions, rarity and bloom months are mine and need a check.

| Name | Scientific name | Type | Bloom | Where to look |
|---|---|---|---|---|
| Loblolly Pine | *Pinus taeda* | Tree | none | Upland woods |
| Water Oak | *Quercus nigra* | Tree | none | Bottomland and trail edges |
| Sweetgum | *Liquidambar styraciflua* | Tree | none | Woods throughout; fall color |
| Swamp Tupelo | *Nyssa biflora* | Tree | none | Wetlands |
| Flowering Dogwood | *Cornus florida* | Tree | Mar–Apr | Woodland understory |
| Eastern Redbud | *Cercis canadensis* | Tree | Feb–Mar | Woodland edges |
| Dwarf Palmetto | *Sabal minor* | Shrub | May–Jun | Moist bottomland |
| Purple Passionflower | *Passiflora incarnata* | Vine | Jun–Aug | Sunny field edges |

## Still needed when we build

- Park record in `UPCOMING_PARKS` (`src/data/parks.ts`) and its id in the `enabled_upcoming_parks` switch.
- `animals.ts`, `animalDetails.ts`, `plants.ts`, `plantDetails.ts`, `parkGuides.ts`, trails.
- Art: park icon, park scene, felt art for any animal or plant without it, `parkImages.ts` and `assetManifest.ts`.
- A look at badges or counts that assume 63 or 64 parks.
- Sensitivity check: this is a sacred and ancestral site for the Muscogee (Creek) Nation, so the art and wording should be respectful.

## Sources

- <https://www.nps.gov/ocmu/index.htm>
- <https://www.nps.gov/ocmu/learn/nature/animals.htm> and its group pages
- <https://www.nps.gov/ocmu/planyourvisit/basicinfo.htm>
- <https://www.nps.gov/ocmu/learn/historyculture/index.htm>
- NPS API (`thingstodo`, `places`, `alerts`) and NPSpecies checklists for `OCMU`
