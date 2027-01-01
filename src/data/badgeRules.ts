import { hasJournal } from './tripRules';
import { Park, Trip } from '@/types';

/** A plant or animal marked in the Field Guide, on a trip or by hand. */
interface Sighting {
  name: string;
  park_id: string;
}

type Hike = Sighting;

interface BadgeContext {
  parks: Park[];
  trips: Trip[];
  completedTrailIds: string[];
  spottedAnimalIds: string[];
  /** Easter eggs found on the Home map (this device). */
  mapSecrets: string[];
  animals: Sighting[];
  plants: Sighting[];
  hikes: Hike[];
}

// Parks that touch an ocean coastline, for the Coastal Explorer badge —
// there's no `coastal` field on Park, so this is a curated list.
const COASTAL_PARK_IDS = [
  'acadia',
  'olympic',
  'redwood',
  'channel-islands',
  'biscayne',
  'everglades',
  'dry-tortugas',
  'virgin-islands',
  'glacier-bay',
  'kenai-fjords',
  'katmai',
  'haleakala',
  'hawaii-volcanoes',
  'national-park-samoa',
];

// Trail badges list both the ids of the measured set (nps-*) and the older ids,
// so badges already earned and hikes not yet moved still count.

// Canyonlands trails in the Needles District.
const CANYONLANDS_NEEDLES_TRAIL_IDS = [
  'canyonlands-chesler-park',
  'canyonlands-druid-arch',
  'canyonlands-pothole-point',
  'canyonlands-slickrock',
  'nps-canyonlands-pothole-point',
  'nps-canyonlands-slickrock',
  'nps-canyonlands-druid-arch',
  'nps-canyonlands-chesler-park-viewpoint',
  'nps-canyonlands-chesler-park-loop-and-joint-trail',
  'nps-canyonlands-cave-spring',
  'nps-canyonlands-confluence-overlook',
  'nps-canyonlands-peekaboo',
  'nps-canyonlands-big-spring-to-elephant-canyon-loop',
  'nps-canyonlands-big-spring-to-wooden-shoe-loop',
  'nps-canyonlands-wooden-shoe-to-lost-canyon-loop',
];

const GRAND_CANYON_SOUTH_RIM_TRAIL_IDS = [
  'grand-canyon-bright-angel',
  'grand-canyon-rim-trail',
  'grand-canyon-south-kaibab',
  'grand-canyon-hermit-trail',
  'grand-canyon-shoshone-point',
  'grand-canyon-grandview-trail',
  'nps-grand-canyon-rim-trail',
  'nps-grand-canyon-bright-angel-1-5-mile-resthouse',
  'nps-grand-canyon-bright-angel-3-mile-resthouse',
  'nps-grand-canyon-bright-angel-havasupai-gardens',
  'nps-grand-canyon-bright-angel-plateau-point',
  'nps-grand-canyon-south-kaibab-ooh-aah-point',
  'nps-grand-canyon-south-kaibab-cedar-ridge',
  'nps-grand-canyon-south-kaibab-skeleton-point',
  'nps-grand-canyon-grandview-coconino-saddle',
  'nps-grand-canyon-grandview-horseshoe-mesa',
  'nps-grand-canyon-hermit-santa-maria-spring',
  'nps-grand-canyon-hermit-dripping-springs',
  'nps-grand-canyon-tanner-trail',
];

const GRAND_CANYON_NORTH_RIM_TRAIL_IDS = [
  'grand-canyon-north-kaibab',
  'grand-canyon-widforss',
  'grand-canyon-cape-final',
  'nps-grand-canyon-cape-final',
  'nps-grand-canyon-bright-angel-point-trail',
  'nps-grand-canyon-north-kaibab-coconino-overlook',
  'nps-grand-canyon-north-kaibab-supai-tunnel',
  'nps-grand-canyon-north-kaibab-roaring-springs',
  'nps-grand-canyon-widforss-trail',
  'nps-grand-canyon-cape-royal-trail',
  'nps-grand-canyon-cliff-spring-trail',
  'nps-grand-canyon-roosevelt-point-trail',
  'nps-grand-canyon-point-imperial-trail',
  'nps-grand-canyon-uncle-jim-trail',
  'nps-grand-canyon-transept-trail',
  'nps-grand-canyon-bridle-trail',
  'nps-grand-canyon-ken-patrick-trail',
];

const HALF_DOME_TRAIL_IDS = [
  'yosemite-half-dome',
  'nps-yosemite-half-dome',
];
const ANGELS_LANDING_TRAIL_IDS = [
  'zion-angels-landing',
  'nps-zion-angels-landing',
];
const DELICATE_ARCH_TRAIL_IDS = [
  'arches-delicate-arch',
  'nps-arches-delicate-arch',
];
const QUEENS_GARDEN_TRAIL_IDS = [
  'bryce-canyon-queens-garden',
  'nps-bryce-canyon-queens-garden',
  'nps-bryce-canyon-queens-and-navajo-loop',
];

function visitedCount(parks: Park[]): number {
  return parks.filter((p) => p.status === 'visited').length;
}

function distinctParksWithActivity(trips: Trip[], activity: Trip['activities'][number]): number {
  return new Set(trips.filter((t) => t.activities.includes(activity)).map((t) => t.parkId)).size;
}

function totalMilesHiked(trips: Trip[]): number {
  return trips.reduce((acc, t) => acc + (t.milesHiked ?? 0), 0);
}

function totalElevationGain(trips: Trip[]): number {
  return trips.reduce((acc, t) => acc + (t.elevationGainFt ?? 0), 0);
}

function completedAny(completedTrailIds: string[], ids: string[]): number {
  return ids.some((id) => completedTrailIds.includes(id)) ? 1 : 0;
}

const ISLAND_PARK_IDS = ['channel-islands', 'dry-tortugas', 'virgin-islands', 'national-park-samoa', 'isle-royale', 'haleakala', 'hawaii-volcanoes'];
const DESERT_PARK_IDS = ['death-valley', 'joshua-tree', 'saguaro', 'big-bend', 'white-sands', 'great-basin', 'guadalupe-mountains', 'carlsbad-caverns', 'petrified-forest'];
const CAVE_PARK_IDS = ['carlsbad-caverns', 'mammoth-cave', 'wind-cave'];

const BIRD_NAME =
  /\b(\w*bird|eagle|hawk|owl|falcon|merlin|osprey|condor|vulture|raven|crow|jay|magpie|\w*woodpecker|puffin|tern|noddy|gull|heron|egret|crane|stork|spoonbill|anhinga|ibis|pelican|booby|loon|duck|mallard|goose|swan|quail|grouse|ptarmigan|dove|kite|petrel|murrelet|warbler|wren|\w*finch|sparrow|swallow|dipper|nutcracker|chickadee|kingfisher|towhee|trogon|roadrunner|turkey|cardinal|robin|tanager|oriole|flicker|bananaquit|apapane|i'iwi|nene|nēnē|oma'o|pueo)\b/i;
// Animals whose names borrow a bird's.
const NOT_A_BIRD = /\b(ray|wasp|fox|moth|snake)\b/i;

export const isBird = (name: string): boolean => BIRD_NAME.test(name) && !NOT_A_BIRD.test(name);

function visitedAmong(parks: Park[], ids: string[]): number {
  return parks.filter((p) => ids.includes(p.id) && p.status === 'visited').length;
}

const hiked = (entry: { activities: string[]; trailsHiked?: unknown[] }) =>
  entry.activities.includes('Hiking') || !!entry.trailsHiked?.length;

const datedDays = (trip: Trip) => (trip.days ?? []).filter((d) => d.dayNumber >= 1);

/** The trip's days one by one. A one-day trip saved without them counts as its own day. */
function daysOf(trip: Trip) {
  const days = datedDays(trip);
  if (days.length) {
    return days.map((d) => ({
      date: new Date(Date.parse(trip.startDate.slice(0, 10)) + (d.dayNumber - 1) * 86400000).toISOString().slice(0, 10),
      activities: d.activities.map((a) => a.activity) as string[],
      trailsHiked: d.trailsHiked,
      wildlife: d.wildlifeSightings,
      weather: d.weather,
    }));
  }
  if (trip.endDate && trip.endDate !== trip.startDate) return [];
  return [{ date: trip.startDate.slice(0, 10), activities: trip.activities as string[], trailsHiked: trip.trailsHiked, wildlife: trip.wildlifeSightings, weather: trip.weather }];
}

const isWet = (weather?: string) => weather === 'Rainy' || weather === 'Stormy';

function hikedInRain(trip: Trip): boolean {
  const days = datedDays(trip);
  if (days.length) return days.some((d) => isWet(d.weather) && hiked({ activities: d.activities.map((a) => a.activity), trailsHiked: d.trailsHiked }));
  return isWet(trip.weather) && hiked(trip);
}

function seasonsVisited(trips: Trip[]): number {
  // December to February is winter, and so on round the year.
  return new Set(trips.map((t) => Math.floor((Number(t.startDate.slice(5, 7)) % 12) / 3))).size;
}

function mostTripsToOnePark(trips: Trip[]): number {
  const counts = new Map<string, number>();
  for (const t of trips) counts.set(t.parkId, (counts.get(t.parkId) ?? 0) + 1);
  return Math.max(0, ...counts.values());
}

function differentTrails(hikes: Hike[]): number {
  // By name, so one trail logged under an old id and a new one counts once.
  return new Set(hikes.map((h) => `${h.park_id}|${h.name.trim().toLowerCase()}`)).size;
}

function spotted(sightings: Sighting[], pattern: RegExp): number {
  return sightings.some((s) => pattern.test(s.name)) ? 1 : 0;
}

// One progress-calculation function per badge id, each returning a raw count
// to be compared against that badge's `goal` from src/data/badges.ts.
export const BADGE_PROGRESS: Record<string, (ctx: BadgeContext) => number> = {
  'first-park': ({ parks }) => visitedCount(parks),
  'parks-5': ({ parks }) => visitedCount(parks),
  'parks-10': ({ parks }) => visitedCount(parks),
  'parks-25': ({ parks }) => visitedCount(parks),
  'parks-50': ({ parks }) => visitedCount(parks),
  'parks-all': ({ parks }) => visitedCount(parks),
  hiker: ({ trips }) => distinctParksWithActivity(trips, 'Hiking'),
  camper: ({ trips }) => (trips.some((t) => t.activities.includes('Camping')) ? 1 : 0),
  wildlife: ({ trips }) =>
    new Set(trips.filter((t) => (t.wildlifeSightings?.length ?? 0) > 0).map((t) => t.parkId)).size,
  photographer: ({ trips }) => trips.filter((t) => t.photos.length > 0).length,
  sunrise: ({ trips }) => distinctParksWithActivity(trips, 'Sunrise'),
  'road-tripper': ({ trips }) => distinctParksWithActivity(trips, 'Scenic Drive'),
  'mountain-region': ({ parks }) =>
    parks.filter((p) => p.region === 'Mountain' && p.status === 'visited').length,
  'northeast-region': ({ parks }) =>
    parks.filter((p) => p.region === 'Northeast' && p.status === 'visited').length,
  'utah-five': ({ parks }) => parks.filter((p) => p.state === 'Utah' && p.status === 'visited').length,
  coastal: ({ parks }) =>
    parks.filter((p) => COASTAL_PARK_IDS.includes(p.id) && p.status === 'visited').length,
  'memory-keeper': ({ trips }) => trips.filter(hasJournal).length,
  'adventure-awaits': ({ parks }) => parks.filter((p) => p.isFavorite).length,

  'miles-25': ({ trips }) => totalMilesHiked(trips),
  'miles-100': ({ trips }) => totalMilesHiked(trips),
  'miles-250': ({ trips }) => totalMilesHiked(trips),
  'miles-500': ({ trips }) => totalMilesHiked(trips),
  'miles-1000': ({ trips }) => totalMilesHiked(trips),

  'elevation-1000': ({ trips }) => totalElevationGain(trips),
  'elevation-5000': ({ trips }) => totalElevationGain(trips),
  'elevation-15000': ({ trips }) => totalElevationGain(trips),
  'elevation-30000': ({ trips }) => totalElevationGain(trips),
  'elevation-60000': ({ trips }) => totalElevationGain(trips),

  // Animal/trail specific — earned via the same completedTrailIds/spottedAnimalIds
  // lists that back isTrailCompleted/isAnimalSpotted, so a manual "mark as done"
  // and an actual logged trip both count.
  'channel-islands-fox': ({ spottedAnimalIds }) =>
    spottedAnimalIds.includes('channel-islands-island-fox') ? 1 : 0,
  'acadia-puffin': ({ spottedAnimalIds }) => (spottedAnimalIds.includes('acadia-atlantic-puffin') ? 1 : 0),
  'yellowstone-wolf': ({ spottedAnimalIds }) => (spottedAnimalIds.includes('yellowstone-gray-wolf') ? 1 : 0),
  'pinnacles-condor': ({ spottedAnimalIds }) => (spottedAnimalIds.includes('pinnacles-california-condor') ? 1 : 0),
  'everglades-manatee': ({ spottedAnimalIds }) => (spottedAnimalIds.includes('everglades-manatee') ? 1 : 0),
  'half-dome': ({ completedTrailIds }) => completedAny(completedTrailIds, HALF_DOME_TRAIL_IDS),
  'near-death': ({ completedTrailIds }) => completedAny(completedTrailIds, ANGELS_LANDING_TRAIL_IDS),
  'canyonlands-needles': ({ completedTrailIds }) => completedAny(completedTrailIds, CANYONLANDS_NEEDLES_TRAIL_IDS),
  'capitol-reef-apples': ({ trips }) =>
    trips.some((t) => t.parkId === 'capitol-reef' && t.activities.includes('Apple Picking')) ? 1 : 0,
  'delicate-arch': ({ completedTrailIds }) => completedAny(completedTrailIds, DELICATE_ARCH_TRAIL_IDS),
  'hoodoo-queen': ({ completedTrailIds }) => completedAny(completedTrailIds, QUEENS_GARDEN_TRAIL_IDS),
  // One point per rim, so the badge shows 1/2 progress after the first.
  'grand-canyon-both-rims': ({ completedTrailIds }) =>
    completedAny(completedTrailIds, GRAND_CANYON_SOUTH_RIM_TRAIL_IDS) +
    completedAny(completedTrailIds, GRAND_CANYON_NORTH_RIM_TRAIL_IDS),

  // Secret badges
  'night-owl': ({ trips }) =>
    trips.some((t) => t.activities.includes('Camping') && t.activities.includes('Stargazing')) ? 1 : 0,
  'globe-trotter': ({ parks }) => {
    const visitedRegions = new Set(parks.filter((p) => p.status === 'visited').map((p) => p.region));
    return visitedRegions.has('Alaska') && visitedRegions.has('Hawaii') ? 1 : 0;
  },
  'off-the-map': ({ mapSecrets }) => mapSecrets.length,
  'perfect-trip': ({ trips }) =>
    trips.some((t) => t.rating === 5 && hasJournal(t) && t.photos.length > 0) ? 1 : 0,
  'wildflower-finder': ({ plants }) => new Set(plants.map((p) => p.park_id)).size,
  'among-giants': ({ plants }) => spotted(plants, /giant sequoia|coast redwood/i),
  'bear-aware': ({ animals }) => spotted(animals, /\bbear\b/i),
  birder: ({ animals }) => new Set(animals.filter((a) => isBird(a.name)).map((a) => a.name.toLowerCase())).size,
  paddler: ({ trips }) => distinctParksWithActivity(trips, 'Kayaking'),
  'four-seasons': ({ trips }) => seasonsVisited(trips),
  'snow-day': ({ trips }) => (trips.some((t) => t.weather === 'Snowy' || t.days?.some((d) => d.weather === 'Snowy')) ? 1 : 0),
  'rain-or-shine': ({ trips }) => (trips.some(hikedInRain) ? 1 : 0),
  'golden-hour': ({ trips }) => (trips.some((t) => t.activities.includes('Sunrise') && t.activities.includes('Sunset')) ? 1 : 0),
  'island-hopper': ({ parks }) => visitedAmong(parks, ISLAND_PARK_IDS),
  'desert-rat': ({ parks }) => visitedAmong(parks, DESERT_PARK_IDS),
  underground: ({ parks }) => visitedAmong(parks, CAVE_PARK_IDS),
  'dark-sky-collector': ({ parks, trips }) => {
    const dark = new Set(parks.filter((p) => p.darkSkyPark).map((p) => p.id));
    return distinctParksWithActivity(trips.filter((t) => dark.has(t.parkId)), 'Stargazing');
  },
  'california-dreaming': ({ parks }) => parks.filter((p) => p.state.includes('California') && p.status === 'visited').length,
  'old-friend': ({ trips }) => mostTripsToOnePark(trips),
  'long-weekend': ({ trips }) =>
    trips.some((t) => Date.parse(t.endDate || t.startDate) - Date.parse(t.startDate) >= 2 * 86400000) ? 1 : 0,
  'trail-collector': ({ hikes }) => differentTrails(hikes),
  'early-bird': ({ trips }) =>
    trips.some((t) => daysOf(t).some((d) => d.activities.includes('Sunrise') && hiked(d) && (d.activities.includes('Wildlife') || !!d.wildlife?.length))) ? 1 : 0,
  'new-years-hiker': ({ trips }) => (trips.some((t) => daysOf(t).some((d) => d.date.endsWith('-01-01') && hiked(d))) ? 1 : 0),
  'moose-on-the-loose': ({ animals }) => spotted(animals, /\bmoose\b/i),
};

const named = <T extends { park_id?: string; name?: string }>(row: T): row is T & Sighting => !!row.name && !!row.park_id;

/**
 * The trip a badge was earned on: the first one, oldest first, at which its goal was met. Undefined when
 * it was earned outside a trip, meaning what was marked by hand (or found on the map) is enough by itself.
 */
export function badgeTrip(
  badgeId: string,
  goal: number,
  data: {
    parks: Park[];
    /** Logged trips only. */
    trips: Trip[];
    trails: { trail_id: string | null; trip_id: string | null; park_id?: string; name?: string }[];
    animals: { animal_id: string | null; trip_id: string | null; park_id?: string; name?: string }[];
    plants?: { trip_id: string | null; park_id: string; name: string }[];
    mapSecrets: string[];
  }
): string | undefined {
  const progress = BADGE_PROGRESS[badgeId];
  if (!progress) return undefined;
  const ordered = [...data.trips].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const everOnATrip = new Set(ordered.map((t) => t.parkId));
  const metAfter = (count: number) => {
    const soFar = ordered.slice(0, count);
    const tripIds = new Set(soFar.map((t) => t.id));
    const tripParks = new Set(soFar.map((t) => t.parkId));
    const counts = <T extends { trip_id: string | null }>(row: T) => !row.trip_id || tripIds.has(row.trip_id);
    return (
      progress({
        // A park marked visited with no trip behind it counts from the start.
        parks: data.parks.map((p) =>
          p.status === 'visited' && everOnATrip.has(p.id) && !tripParks.has(p.id) ? { ...p, status: 'notVisited' } : p
        ),
        trips: soFar,
        completedTrailIds: data.trails.filter(counts).map((row) => row.trail_id).filter((id): id is string => !!id),
        spottedAnimalIds: data.animals.filter(counts).map((row) => row.animal_id).filter((id): id is string => !!id),
        mapSecrets: data.mapSecrets,
        animals: data.animals.filter(counts).filter(named),
        plants: (data.plants ?? []).filter(counts),
        hikes: data.trails.filter(counts).filter(named),
      }) >= goal
    );
  };
  if (metAfter(0)) return undefined;
  return ordered.find((_, i) => metAfter(i + 1))?.id;
}
