import type { Trip, TripDayEntry } from '@/types';

// Pure trip rules shared by the form, the trip page and badges — no React Native imports, so they can be tested.

export const WHOLE_TRIP_PHOTOS = 3;
/** The photo table takes slots 0-59. */
const MOST_PHOTOS = 60;

/** Logged as a whole: 3 photos. Day by day: 3 or one per day, whichever is more, shared across the trip. */
export function photoLimit(dayCount: number, byDay: boolean): number {
  return byDay ? Math.min(MOST_PHOTOS, Math.max(WHOLE_TRIP_PHOTOS, dayCount)) : WHOLE_TRIP_PHOTOS;
}

const ratedDays = (days: TripDayEntry[] = []) => days.filter((d) => d.dayNumber >= 1 && !!d.rating);

/** The average of the rated days (one decimal), or the whole-trip rating when no day is rated. */
export function tripRating(trip: Pick<Trip, 'rating' | 'days'>): number | undefined {
  const rated = ratedDays(trip.days);
  if (!rated.length) return trip.rating;
  return Math.round((rated.reduce((sum, d) => sum + (d.rating ?? 0), 0) / rated.length) * 10) / 10;
}

/** What trips.rating stores: that average as a whole number. */
export function storedRating(trip: Pick<Trip, 'rating' | 'days'>): number | undefined {
  const rating = tripRating(trip);
  return rating === undefined ? undefined : Math.round(rating);
}

export function hasJournal(trip: Pick<Trip, 'notes' | 'days'>): boolean {
  return trip.notes.trim().length > 0 || !!trip.days?.some((d) => !!d.journal?.trim());
}

// A trip is tracked either day by day or as a whole, never both.

/** The longest note one day can store. */
const DAY_NOTE_LIMIT = 2000;

type Written = { journal?: string; rating?: number };

/** Logged as a whole: something is on the trip and nothing is on a day. */
export function isWholeTrip(trip: Pick<Trip, 'notes' | 'days' | 'photos'>): boolean {
  if (trip.days?.some((d) => d.dayNumber >= 1)) return false;
  return !!trip.days?.length || !!trip.notes.trim() || trip.photos.length > 0;
}

/**
 * A day-by-day trip can still hold a note or photos on the trip itself (saved before days had their
 * own). They show on day 1, and are saved there the next time the trip is.
 */
export function placeOnDayOne<T extends Pick<Trip, 'notes' | 'days' | 'photoDays' | 'startDate'>>(trip: T): T {
  if (!trip.days?.some((d) => d.dayNumber >= 1)) return trip;
  const loosePhotos = !!trip.photoDays?.some((d) => !d);
  const note = trip.notes.trim();
  if (!loosePhotos && !note) return trip;
  const placed = loosePhotos ? { ...trip, photoDays: trip.photoDays?.map((d) => d || 1) } : trip;
  if (!note) return placed;
  const days = trip.days.some((d) => d.dayNumber === 1)
    ? trip.days
    : [...trip.days, { dayNumber: 1, date: trip.startDate, activities: [], trailsHiked: [], wildlifeSightings: [], floraSightings: [] }].sort(
        (a, b) => a.dayNumber - b.dayNumber
      );
  return {
    ...placed,
    notes: '',
    days: days.map((d) => (d.dayNumber === 1 ? { ...d, journal: [trip.notes, d.journal].filter(Boolean).join('\n') } : d)),
  };
}

type Logged = Written & {
  activities: { activity: string; viewpoint?: string }[];
  trails: { trailId?: string; name: string }[];
  wildlife: string[];
  flora: string[];
  weather?: string;
};

const unique = <V,>(items: V[], key: (item: V) => string) => [...new Map(items.map((i) => [key(i), i])).values()];

/** Everything logged on several pages as one, counting a repeat once. Notes and stars are handled apart. */
function mergeEntries<D extends Logged>(entries: D[]): D {
  const activities = entries.flatMap((e) => e.activities);
  return {
    ...entries[0],
    activities: unique(activities, (a) => a.activity).map((a) => {
      const places = unique(activities.filter((x) => x.activity === a.activity).map((x) => x.viewpoint?.trim()), String).filter(Boolean);
      return places.length ? { ...a, viewpoint: places.join(', ') } : a;
    }),
    trails: unique(entries.flatMap((e) => e.trails), (t) => t.trailId ?? t.name),
    wildlife: unique(entries.flatMap((e) => e.wildlife), String),
    flora: unique(entries.flatMap((e) => e.flora), String),
    weather: entries.find((e) => e.weather)?.weather,
  };
}

/** The form switching to the whole trip: everything on the days moves onto the trip. */
export function toWholeTrip<D extends Logged>(notes: string, rating: number, days: Record<number, D>, dayCount: number) {
  const gathered = gatherNotes(notes, rating, days);
  const pages = Object.keys(gathered.days).map(Number).filter((n) => n <= dayCount).sort((a, b) => a - b);
  const whole: Record<number, D> = pages.length ? { 0: mergeEntries(pages.map((n) => gathered.days[n])) } : {};
  return { notes: gathered.notes, rating: gathered.rating, days: whole };
}

/** The form switching to day by day: everything on the whole trip moves to day 1. */
export function toDayByDay<D extends Logged>(notes: string, rating: number, days: Record<number, D>, blank: () => D): Record<number, D> {
  const { 0: whole, ...onDays } = days as Record<number, D>;
  const next: Record<number, D> = { ...onDays };
  if (whole) {
    const first = next[1] ?? blank();
    next[1] = { ...mergeEntries([first, whole]), journal: first.journal, rating: first.rating };
  }
  if (rating && !next[1]?.rating) next[1] = { ...(next[1] ?? blank()), rating };
  return spreadNote(notes, next, blank);
}

/** Switching to the whole trip: the days' notes become one, in day order, and their stars average out. */
export function gatherNotes<D extends Written>(notes: string, rating: number, days: Record<number, D>) {
  const numbers = Object.keys(days).map(Number).filter((n) => n >= 1).sort((a, b) => a - b);
  const rated = numbers.map((n) => days[n].rating ?? 0).filter((r) => r > 0);
  const cleared = { ...days };
  numbers.forEach((n) => {
    cleared[n] = { ...days[n], journal: undefined, rating: undefined };
  });
  return {
    notes: [notes, ...numbers.map((n) => days[n].journal)].filter((t) => t?.trim()).join('\n'),
    rating: rated.length ? Math.round(rated.reduce((a, b) => a + b, 0) / rated.length) : rating,
    days: cleared,
  };
}

/** Switching to day by day: the whole-trip note starts on day 1, running on to later days if it's very long. */
export function spreadNote<D extends Written>(notes: string, days: Record<number, D>, blank: () => D): Record<number, D> {
  const next = { ...days };
  let rest = notes.trim();
  for (let n = 1; rest; n += 1) {
    const day = next[n] ?? blank();
    const all = [day.journal, rest].filter(Boolean).join('\n');
    next[n] = { ...day, journal: all.slice(0, DAY_NOTE_LIMIT) };
    rest = all.slice(DAY_NOTE_LIMIT);
  }
  return next;
}
