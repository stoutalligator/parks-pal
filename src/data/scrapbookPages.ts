import type { Trip, TripActivity, TripTrailEntry, WeatherType } from '@/types';

// What goes on each scrapbook page — no React Native imports, so it can be tested.
// Heights are decided here and the page renderer draws each block at exactly that height,
// so a day with lots on it runs onto another page and nothing is cut off.

export interface BookPhoto {
  uri: string;
  caption?: string;
}

export interface BookPatch {
  kind: 'activity' | 'weather' | 'animal' | 'plant';
  name: string;
}

/** How a page is put together, picked from what the day has. */
export type Preset = 'postcard' | 'snapshots' | 'contact-sheet' | 'journal' | 'keepsakes' | 'painting' | 'field-notes';

/** Hand-drawn fillers for paper that would otherwise sit empty. */
export const DOODLES = ['pines', 'mountains', 'compass', 'signpost', 'flowers'] as const;
export type Doodle =
  | (typeof DOODLES)[number]
  | 'tent' | 'trail' | 'sunrise' | 'sunset' | 'camera' | 'binoculars' | 'kayak' | 'road' | 'night' | 'viewpoint' | 'apples'
  | 'tracks' | 'feathers' | 'waves' | 'cactus';

const ACTIVITY_DOODLES: Partial<Record<string, Doodle>> = {
  Hiking: 'trail',
  Camping: 'tent',
  Wildlife: 'binoculars',
  Kayaking: 'kayak',
  'Scenic Drive': 'road',
  Photography: 'camera',
  Stargazing: 'night',
  Sunrise: 'sunrise',
  Sunset: 'sunset',
  Viewpoint: 'viewpoint',
  'Apple Picking': 'apples',
};

const SWIMS = /whale|dolphin|porpoise|seal|sea lion|otter|fish|trout|salmon|shark|ray\b|turtle|manatee|alligator|crocodile|crab|octopus/i;
const FLIES = /bird|eagle|hawk|owl|falcon|osprey|condor|vulture|raven|crow|jay|magpie|woodpecker|puffin|tern|gull|heron|egret|crane|pelican|loon|duck|goose|swan|quail|grouse|ptarmigan|hummingbird|warbler|wren|finch|sparrow|dipper|nutcracker|chickadee|kingfisher|anhinga|ibis|spoonbill|turkey|roadrunner|booby|frigate|n\u0113n\u0113|nene|apapane|oma'o/i;

/** The drawing that goes with a patch: what you did, or the sort of thing you saw. */
export function doodleFor({ kind, name }: BookPatch): Doodle | undefined {
  if (kind === 'activity') return ACTIVITY_DOODLES[name];
  if (kind === 'animal') return SWIMS.test(name) ? 'waves' : FLIES.test(name) ? 'feathers' : 'tracks';
  if (kind === 'plant') return /cactus|cholla|yucca|agave|saguaro|ocotillo|prickly|joshua/i.test(name) ? 'cactus' : /pine|fir\b|spruce|cedar|juniper|cypress|redwood|sequoia|hemlock/i.test(name) ? 'pines' : 'flowers';
  return undefined;
}
const DOODLE_SHAPE = 170 / 220;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Place extends Box {
  /** Degrees. */
  tilt: number;
  /** Higher sits on top. */
  layer: number;
}

/** One line (or block) of the field notes that close a trip's book. */
export type FieldRow =
  | { kind: 'stats' }
  | { kind: 'heading'; text: string }
  | { kind: 'trail'; trail: TripTrailEntry }
  | { kind: 'text'; text: string }
  | { kind: 'badges'; badgeIds: string[] };

export type Piece = Place &
  (
    | { type: 'stamp' }
    | { type: 'doodle'; art: Doodle }
    | { type: 'photo'; photo: BookPhoto }
    | { type: 'patch'; patch: BookPatch }
    /** A little map card; `stats` is left off when the page writes them out by hand. */
    | { type: 'trail'; trail: TripTrailEntry; stats: boolean }
    | { type: 'scrawl'; trail: TripTrailEntry }
    | { type: 'note'; text: string; lines: number }
    | { type: 'field-notes'; rows: FieldRow[] }
  );

/** One page inside a trip's book. Day 0 is the trip as a whole. */
export interface Spread {
  day: number;
  /** Every day on the page: more than one where light days share it. */
  days: number[];
  /** 0 for a day's first page, 1+ where it runs on. */
  part: number;
  rating?: number;
  preset: Preset;
  /** How far down the page body the park painting reaches, on the pages that have it. */
  painting?: number;
  pieces: Piece[];
}

export interface PageSize {
  /** Width inside the page margins. */
  width: number;
  /** Height between the page header and the page number. */
  height: number;
}

export const NOTE_LINE = 26;
/** Blank paper above and below the writing: the only parts of a note anything may overlap. */
export const NOTE_TOP = 18;
export const NOTE_BOTTOM = 18;
/** A photo's caption runs along its foot. */
export const CAPTION_HEIGHT = 24;
export const PHOTOS_PER_PAGE = 6;
/** The all-trips book shows only a few from each trip. */
const ROLLUP_PHOTOS = 4;
/** How many times a page can tighten up before things move to another one. */
const TIGHTEST = 3;
const PATCHES_PER_PAGE = 12;
const TRAILS_PER_PAGE = 4;
const TILE = { width: 128, height: 130 };
const SCRAWL_HEIGHT = 46;
export const FIELD_ROW: Record<FieldRow['kind'], number> = { stats: 58, heading: 34, trail: 26, text: 26, badges: 84 };
/** Paper above and below the field notes' rows. */
export const FIELD_PADDING = 18;
export const BADGES_PER_ROW = 5;
const STAMP = 172;
const PATCH_SIZE: Record<BookPatch['kind'], number> = { animal: 70, plant: 66, activity: 58, weather: 46 };

/** Tallest and shortest the photos may be, as a share of the page width. */
const PHOTO_SHARE = [0, 0.92, 0.9, 1.08, 1.08, 1.1, 1.14];
const LEAST_PHOTO_SHARE = [0, 0.5, 0.58, 0.74, 0.76, 0.8, 0.9];

const photoDay = (trip: Trip, index: number) => trip.photoDays?.[index] ?? 0;

const allPhotos = (trip: Trip) =>
  trip.photos.map((uri, i) => ({ uri, caption: trip.photoCaptions?.[i] || undefined, day: photoDay(trip, i) }));

interface Content {
  day: number;
  /** Set once light days have been put together. */
  days?: number[];
  rating?: number;
  photos: BookPhoto[];
  patches: BookPatch[];
  trails: TripTrailEntry[];
  note: string;
}

const unique = (patches: BookPatch[]) => patches.filter((p, i) => patches.findIndex((q) => q.kind === p.kind && q.name === p.name) === i);

function patchesOf(activities: TripActivity[], weather: string | undefined, animals: string[] = [], plants: string[] = []): BookPatch[] {
  return unique([
    ...activities.map((name): BookPatch => ({ kind: 'activity', name })),
    ...(weather ? [{ kind: 'weather' as const, name: weather as WeatherType }] : []),
    ...animals.map((name): BookPatch => ({ kind: 'animal', name })),
    ...plants.map((name): BookPatch => ({ kind: 'plant', name })),
  ]);
}

const hasContent = (c: Content) => c.photos.length + c.patches.length + c.trails.length > 0 || !!c.note.trim() || !!c.rating;

/** The trip split the way it was written: a list of days, or the whole trip as one. */
export function tripContents(trip: Trip): Content[] {
  const photos = allPhotos(trip);
  const days = (trip.days ?? [])
    .filter((d) => d.dayNumber >= 1)
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .map((d): Content => ({
      day: d.dayNumber,
      rating: d.rating,
      photos: photos.filter((p) => p.day === d.dayNumber),
      patches: patchesOf(d.activities.map((a) => a.activity), d.weather, d.wildlifeSightings, d.floraSightings),
      trails: d.trailsHiked,
      note: d.journal ?? '',
    }));
  // Photos can sit on a day that has nothing else.
  for (const p of photos) {
    if (p.day >= 1 && !days.some((d) => d.day === p.day)) {
      days.push({ day: p.day, photos: photos.filter((q) => q.day === p.day), patches: [], trails: [], note: '' });
    }
  }
  days.sort((a, b) => a.day - b.day);
  const written = days.filter(hasContent);

  const zero = trip.days?.find((d) => d.dayNumber === 0);
  const flat = !trip.days?.length;
  const whole: Content = {
    day: 0,
    // With days written, the trip's stars are their average and aren't a page of their own.
    rating: written.length ? undefined : trip.rating,
    photos: photos.filter((p) => p.day === 0),
    patches: zero
      ? patchesOf(zero.activities.map((a) => a.activity), zero.weather, zero.wildlifeSightings, zero.floraSightings)
      : flat
        ? patchesOf(trip.activities, trip.weather, trip.wildlifeSightings, trip.floraSightings)
        : [],
    trails: zero?.trailsHiked ?? (flat ? trip.trailsHiked ?? [] : []),
    note: trip.notes,
  };

  if (!written.length) return [whole];
  if (!hasContent(whole)) return written;
  if (written.length === 1) {
    const only = written[0];
    return [{
      ...only,
      photos: [...only.photos, ...whole.photos],
      patches: unique([...only.patches, ...whole.patches]),
      trails: [...only.trails, ...whole.trails],
      note: [only.note, whole.note].filter((t) => t.trim()).join('\n'),
    }];
  }
  return [...written, whole];
}

/** How much there is to look at. A page under FULL_ENOUGH looks bare. */
const weight = (c: { photos: unknown[]; trails: unknown[]; patches: unknown[]; lines: number }) =>
  c.photos.length * 3 + c.trails.length * 2.5 + c.patches.length * 0.6 + c.lines * 0.6;
const FULL_ENOUGH = 6;

const isLight = (c: Content) => weight({ ...c, lines: wrapNote(c.note, 250).length }) < FULL_ENOUGH;

const daysOf = (c: Content) => c.days ?? (c.day ? [c.day] : []);

/** Two days' things on one page, each note saying which day it was. */
function together(a: Content, b: Content): Content {
  const note = (c: Content) => (!c.days && c.day && c.note.trim() ? `Day ${c.day}: ${c.note.trim()}` : c.note.trim());
  const ratings = [a.rating, b.rating].filter((r): r is number => !!r);
  return {
    day: a.day || b.day,
    days: [...daysOf(a), ...daysOf(b)],
    rating: ratings.length ? Math.round(ratings.reduce((x, y) => x + y, 0) / ratings.length) : undefined,
    photos: [...a.photos, ...b.photos],
    patches: unique([...a.patches, ...b.patches]),
    trails: [...a.trails, ...b.trails],
    note: [note(a), note(b)].filter(Boolean).join('\n'),
  };
}

/** Light days share a page with their neighbours until it isn't bare, as long as it all still fits on one. */
function fillOut(contents: Content[], size: PageSize): Content[] {
  const onePage = (c: Content) => deal(c, size, 0).length === 1;
  const result: Content[] = [];
  let waiting: Content | null = null;
  for (const content of contents) {
    let next: Content = content;
    if (waiting) {
      const both = together(waiting, content);
      if (onePage(both)) next = both;
      else result.push(waiting);
      waiting = null;
    }
    if (isLight(next)) waiting = next;
    else result.push(next);
  }
  if (waiting) {
    // Nothing follows it, so it joins the page before if there's room.
    const last = result[result.length - 1];
    const both = last && together(last, waiting);
    if (both && onePage(both)) result[result.length - 1] = both;
    else result.push(waiting);
  }
  return result;
}

/** Break a note into lines, erring on the short side so the drawn text never needs more. */
export function wrapNote(note: string, width: number): string[] {
  const perLine = Math.max(12, Math.floor(width / 8.5));
  const lines: string[] = [];
  for (const paragraph of note.trim().split('\n')) {
    let line = '';
    for (let word of paragraph.split(/\s+/).filter(Boolean)) {
      while (word.length > perLine) {
        if (line) lines.push(line);
        line = '';
        lines.push(word.slice(0, perLine));
        word = word.slice(perLine);
      }
      if (line && line.length + 1 + word.length > perLine) {
        lines.push(line);
        line = word;
      } else {
        line = line ? `${line} ${word}` : word;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

interface Sheet {
  photos: BookPhoto[];
  patches: BookPatch[];
  trails: TripTrailEntry[];
  lines: string[];
}

export function presetFor(photos: number, hasNote: boolean): Preset {
  if (photos >= 4) return 'contact-sheet';
  if (photos >= 2) return 'snapshots';
  if (photos === 1) return 'postcard';
  return hasNote ? 'journal' : 'keepsakes';
}

/** A repeatable stream of numbers from 0 to 1, so a page looks the same every time it's opened. */
function random(seed: number) {
  let state = seed + 0x6d2b79f5;
  return () => {
    state = Math.imul(state ^ (state >>> 15), state | 1);
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

const shared = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

/** The part of a piece with writing on it, which nothing may be laid over. */
function writing(p: Piece): Box | null {
  if (p.type === 'note') return { x: p.x, y: p.y + NOTE_TOP, width: p.width, height: p.height - NOTE_TOP - NOTE_BOTTOM };
  if (p.type === 'photo') return p.photo.caption ? { x: p.x, y: p.y + p.height - CAPTION_HEIGHT, width: p.width, height: CAPTION_HEIGHT } : null;
  return p.type === 'trail' || p.type === 'scrawl' || p.type === 'field-notes' ? p : null;
}

/**
 * Finds a spot for a sticker: blank paper first, then over the edge of a photo or a note's margin.
 * Never over writing or the middle of a photo. Null when the page is full.
 */
function stick(width: number, height: number, pieces: Piece[], size: PageSize, next: () => number, friend?: Box): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestCost = Infinity;
  const area = width * height;
  for (let i = 0; i < 260; i += 1) {
    const spot = { x: Math.round(next() * (size.width - width)), y: Math.round(next() * (size.height - height)), width, height };
    let cost = next() * 0.15;
    let nearest = Infinity;
    for (const p of pieces) {
      const text = writing(p);
      if (text && shared(spot, text) > 0) {
        cost = Infinity;
        break;
      }
      const covered = shared(spot, p) / area;
      if (p.type === 'patch') {
        nearest = Math.min(nearest, Math.hypot(spot.x - p.x, spot.y - p.y));
        if (covered > 0.16) cost = Infinity;
        else cost += covered * 3;
      } else if (p.type === 'photo') {
        const middle = { x: p.x + p.width * 0.24, y: p.y + p.height * 0.24, width: p.width * 0.52, height: p.height * 0.52 };
        if (shared(spot, middle) > 0) cost = Infinity;
        else cost += covered * 0.7;
      } else if (covered) cost += covered * 0.4;
    }
    if (friend) {
      // Sits close against the one it belongs with.
      const gap = Math.hypot(spot.x + width / 2 - friend.x - friend.width / 2, spot.y + height / 2 - friend.y - friend.height / 2);
      cost += Math.abs(gap - (width + friend.width) * 0.47) / 45;
    } else cost -= Math.min(nearest, 140) / 500;
    if (cost < bestCost) {
      bestCost = cost;
      best = { x: spot.x, y: spot.y };
    }
  }
  return best;
}

/** Photo cards inside the photo area, overlapping a little. Later ones lie on top. */
function photoPlaces(count: number, width: number, height: number, flip: boolean, captioned: boolean): Omit<Place, 'layer'>[] {
  const at = (x: number, y: number, w: number, h: number, tilt: number) => ({
    x: Math.round((flip ? 1 - x - w : x) * width),
    y: Math.round(y * height),
    width: Math.round(w * width),
    height: Math.round(h * height),
    tilt: flip ? -tilt : tilt,
  });
  if (count === 1) return [at(0.02, 0, 0.94, 1, -2)];
  // Captioned photos sit clear of each other so no caption is hidden.
  if (captioned && count === 2) return [at(0, 0, 0.66, 0.49, -3), at(0.34, 0.51, 0.66, 0.49, 3)];
  if (captioned && count === 3) return [at(0.02, 0, 0.8, 0.53, -2), at(0, 0.55, 0.495, 0.45, 2), at(0.505, 0.55, 0.495, 0.45, -2)];
  if (captioned && count === 4) return [at(0, 0, 0.495, 0.49, -2), at(0.505, 0, 0.495, 0.49, 2), at(0, 0.51, 0.495, 0.49, 1.5), at(0.505, 0.51, 0.495, 0.49, -1.5)];
  if (count === 5) {
    return [at(0, 0, 0.495, 0.52, -3), at(0.505, 0, 0.495, 0.52, 2.5), at(0, 0.55, 0.325, 0.45, 2), at(0.338, 0.55, 0.325, 0.45, -2.5), at(0.675, 0.55, 0.325, 0.45, 3)];
  }
  if (count === 6) {
    return [0, 1, 2, 3, 4, 5].map((n) => at(n % 2 ? 0.505 : 0, Math.floor(n / 2) * 0.338, 0.495, 0.324, n % 3 ? 2 : -2.5));
  }
  if (count === 2) return [at(0, 0, 0.64, 0.6, -4), at(0.36, 0.4, 0.64, 0.6, 3.5)];
  if (count === 3) return [at(0, 0, 0.68, 0.53, -3), at(0.02, 0.51, 0.5, 0.49, 2.5), at(0.5, 0.42, 0.49, 0.49, -4)];
  return [at(0, 0, 0.52, 0.49, -4), at(0.48, 0.04, 0.52, 0.47, 3), at(0.02, 0.51, 0.49, 0.48, 2.5), at(0.49, 0.52, 0.5, 0.47, -3)];
}

const noteHeight = (lines: number) => (lines ? NOTE_TOP + lines * NOTE_LINE + NOTE_BOTTOM : 0);
const noteWidth = (size: PageSize, stickers: boolean) => Math.round(size.width * (stickers ? 0.74 : 0.95));

/** Lay one sheet out, or say it doesn't fit. `seed` decides the mirroring, tilts and scatter. */
function arrange(sheet: Sheet, size: PageSize, seed: number, squeeze = 0, paint = true): { preset: Preset; painting?: number; pieces: Piece[] } | null {
  const { width, height } = size;
  const next = random(seed * 977 + 13);
  const flip = seed % 2 === 1;
  const count = sheet.photos.length;
  const stickers = sheet.patches.length;
  // A page with little on it gets the painting to fill it out.
  const bare = weight({ ...sheet, lines: sheet.lines.length }) < FULL_ENOUGH;
  const painting = paint && count <= 1 && (seed % 4 === 2 || bare);
  // A page too full for the painting goes without it.
  const plain = () => (painting ? arrange(sheet, size, seed, squeeze, false) : null);
  const stamp = !count && !painting ? STAMP - squeeze * 30 : 0;

  const tiles = Math.ceil(sheet.trails.length / 2) * TILE.height;
  const note = noteHeight(sheet.lines.length);
  // Stickers want some blank paper of their own unless the trail row already leaves them room.
  const wanted = sheet.patches.length && !tiles ? (sheet.patches.length > 5 ? 104 : 60) : sheet.patches.length > 4 ? 56 : 0;
  const loose = Math.round(wanted * (1 - squeeze / TIGHTEST));
  const reserved = tiles + note + loose;

  const least = Math.round(width * LEAST_PHOTO_SHARE[count] * (1 - squeeze * 0.12));
  const most = Math.round(width * PHOTO_SHARE[count]);
  const photoHeight = count ? Math.max(least, Math.min(most, height - reserved)) : 0;
  const paintingHeight = painting ? Math.round(height * 0.44) : 0;
  const top = painting ? Math.round(paintingHeight - (count ? photoHeight * 0.45 : 20)) : stamp;
  const needed = Math.max(count ? photoHeight : 0, 0) + (count ? Math.max(0, top) : top) + reserved;
  const over = needed - height;
  // Things may tuck over the foot of a photo that has no caption, and over the stamp.
  const tuck = count && sheet.photos.every((p) => !p.caption) ? 24 : stamp ? 18 : 0;
  if (over > tuck) return plain();

  const pieces: Piece[] = [];
  if (stamp) pieces.push({ type: 'stamp', x: Math.round((width - stamp) / 2 + (flip ? -34 : 34)), y: 0, width: stamp, height: stamp, tilt: flip ? 8 : -8, layer: 0 });
  // Leftover paper is shared out between the groups, unevenly.
  const groups = [count, tiles, note].filter(Boolean).length;
  const air = Math.max(0, Math.floor(-over / (groups + 1)));
  let y = count ? Math.max(0, top) : top - Math.max(0, over);

  if (count) {
    if (painting) {
      const w = Math.round(width * 0.6);
      pieces.push({ type: 'photo', photo: sheet.photos[0], x: flip ? 6 : width - w - 6, y, width: w, height: photoHeight, tilt: flip ? -5 : 5, layer: 1 });
    } else {
      photoPlaces(count, width, photoHeight, flip, sheet.photos.some((p) => p.caption)).forEach((place, n) => pieces.push({ type: 'photo', photo: sheet.photos[n], ...place, layer: 1 + n }));
    }
    y += photoHeight - Math.max(0, over) + Math.round(air * 0.7);
  }

  if (tiles) {
    const two = sheet.trails.length > 1;
    const left = flip ? 4 : width - TILE.width - 4;
    sheet.trails.forEach((trail, n) => {
      const second = n % 2 === 1;
      const x = two ? (second ? width - TILE.width - 14 : 14) : left;
      pieces.push({ type: 'trail', trail, stats: two, x, y: y + Math.floor(n / 2) * TILE.height + (two && second ? 4 : 0), width: TILE.width, height: TILE.height - 6, tilt: (n + seed) % 2 ? -4 : 5, layer: 6 });
    });
    if (!two) {
      const w = Math.min(190, width - TILE.width - 20);
      pieces.push({ type: 'scrawl', trail: sheet.trails[0], x: flip ? width - w - 6 : 6, y: y + TILE.height - SCRAWL_HEIGHT - 10, width: w, height: SCRAWL_HEIGHT, tilt: -3, layer: 7 });
    }
    y += tiles + Math.round(air * 0.5);
  }

  // Blank paper for stickers sits above the note on some pages and below it on others.
  if (loose && seed % 3 !== 0) y += loose;
  if (note) {
    const w = noteWidth(size, stickers > 0);
    const left = (seed + (painting ? 1 : 0)) % 2 === 0;
    pieces.push({ type: 'note', text: sheet.lines.join('\n'), lines: sheet.lines.length, x: left ? 2 : width - w - 2, y, width: w, height: note, tilt: left ? -1.5 : 1.2, layer: 5 });
    y += note + Math.round(air * 0.5);
  }
  // Put down in little handfuls of two or three, the bigger finds first, as a person would.
  const ordered = [...sheet.patches].sort((p, q) => PATCH_SIZE[q.kind] - PATCH_SIZE[p.kind]);
  const mixed = ordered.filter((_, i) => i % 2 === 0).concat(ordered.filter((_, i) => i % 2 === 1));
  const crowd = sheet.patches.length > 7 ? 8 : 0;
  let friend: Box | undefined;
  let handful = 0;
  for (const patch of mixed) {
    let side = PATCH_SIZE[patch.kind] - squeeze * 5 - crowd + Math.round(next() * 8 - 4);
    if (handful <= 0) {
      friend = undefined;
      handful = 2 + Math.floor(next() * 2);
    }
    let spot = stick(side, side, pieces, size, next, friend);
    if (!spot) {
      side = 42 - squeeze * 3;
      spot = stick(side, side, pieces, size, next);
    }
    if (!spot) return plain();
    friend = { ...spot, width: side, height: side };
    handful -= 1;
    pieces.push({ type: 'patch', patch, ...friend, tilt: Math.round(next() * 30 - 15), layer: 8 });
  }

  const preset = painting ? 'painting' : presetFor(count, sheet.lines.length > 0);
  return { preset, painting: painting ? paintingHeight : undefined, pieces };
}

type Laid = NonNullable<ReturnType<typeof arrange>>;

/** The page at its roomiest that still fits. */
function fit(sheet: Sheet, size: PageSize, seed: number, paint: boolean): Laid | null {
  for (let squeeze = 0; squeeze <= TIGHTEST; squeeze += 1) {
    const laid = arrange(sheet, size, seed, squeeze, paint);
    if (laid) return laid;
  }
  return null;
}

/** The `n`th of `of` even shares. */
const share = <T,>(items: T[], n: number, of: number) => items.slice(Math.round((items.length * n) / of), Math.round((items.length * (n + 1)) / of));

/**
 * One page for the day if it can possibly go on one. If not, everything is shared out evenly, so a second
 * page is never left with a single photo or a lone note.
 */
function deal(content: Content, size: PageSize, firstSeed: number, paint = true): Laid[] {
  const lines = wrapNote(content.note, noteWidth(size, content.patches.length > 0) - 24);
  const { photos, patches, trails } = content;
  const fewest = Math.max(1, Math.ceil(photos.length / PHOTOS_PER_PAGE), Math.ceil(patches.length / PATCHES_PER_PAGE), Math.ceil(trails.length / TRAILS_PER_PAGE));
  const most = fewest + photos.length + patches.length + trails.length + lines.length;
  for (let count = fewest; ; count += 1) {
    const pages: Laid[] = [];
    for (let n = 0; n < count; n += 1) {
      const sheet: Sheet = {
        photos: share(photos, n, count),
        patches: share(patches, n, count),
        trails: share(trails, n, count),
        lines: share(lines, n, count),
      };
      const laid = fit(sheet, size, firstSeed + n, paint && !pages.some((p) => p.painting));
      if (!laid) break;
      pages.push(laid);
    }
    if (pages.length === count || count >= most) return pages;
  }
}

/** What the trip added up to: the trails walked, the places named and the badges it earned. */
export function fieldRows(trip: Trip, badgeIds: string[], width: number): FieldRow[] {
  const days = [...(trip.days ?? [])].sort((a, b) => a.dayNumber - b.dayNumber);
  const trails = (days.length ? days.flatMap((d) => d.trailsHiked) : trip.trailsHiked ?? []).filter(
    (t, i, all) => all.findIndex((u) => u.name === t.name) === i
  );
  const places = [...new Set(days.flatMap((d) => d.activities.map((a) => a.viewpoint?.trim() ?? '')).filter(Boolean))];
  const text = (line: string): FieldRow => ({ kind: 'text', text: line });
  const rows: FieldRow[] = [{ kind: 'stats' }];
  if (trails.length) rows.push({ kind: 'heading', text: 'Trails' }, ...trails.map((trail): FieldRow => ({ kind: 'trail', trail })));
  if (places.length) rows.push({ kind: 'heading', text: 'Places' }, ...places.flatMap((place) => wrapNote(place, width)).map(text));
  if (badgeIds.length) {
    rows.push({ kind: 'heading', text: 'Badges earned' });
    for (let i = 0; i < badgeIds.length; i += BADGES_PER_ROW) rows.push({ kind: 'badges', badgeIds: badgeIds.slice(i, i + BADGES_PER_ROW) });
  }
  return rows;
}

const rowsHeight = (rows: FieldRow[]) => rows.reduce((sum, r) => sum + FIELD_ROW[r.kind], FIELD_PADDING * 2);

/** The field notes on as few pages as they need; a heading always keeps its first line with it. */
function fieldPages(rows: FieldRow[], size: PageSize): FieldRow[][] {
  const pages: FieldRow[][] = [[]];
  rows.forEach((row, i) => {
    const page = pages[pages.length - 1];
    const needed = row.kind === 'heading' && rows[i + 1] ? [row, rows[i + 1]] : [row];
    if (page.length && rowsHeight([...page, ...needed]) > size.height) pages.push([row]);
    else page.push(row);
  });
  return pages;
}

/**
 * Up to two drawings in the biggest stretches of bare paper. Each is about something on the page where it can
 * be, with that patch moved to sit beside it; a plain bit of scenery otherwise.
 */
function doodle(pieces: Piece[], size: PageSize, seed: number, painting = 0): Piece[] {
  const next = random(seed * 331 + 7);
  let result = [...pieces];
  const drawn: Piece[] = [];
  const art = () => drawn.map((d) => (d.type === 'doodle' ? d.art : ''));

  /** `beside` is room kept to the drawing's right for its patch. */
  const place = (what: Doodle, without?: Piece, beside = 0): Piece | null => {
    const taken: Box[] = [...result.filter((p) => p !== without), ...drawn];
    if (painting) taken.push({ x: 0, y: 0, width: size.width, height: painting });
    for (let width = Math.min(230, size.width - 16 - beside); width >= 96; width -= 14) {
      const height = Math.round(width * DOODLE_SHAPE);
      const spots: { x: number; y: number }[] = [];
      for (let x = 8; x + width + beside <= size.width - 8; x += 10) {
        for (let y = 4; y + height <= size.height - 4; y += 10) {
          if (taken.every((t) => shared({ x: x - 8, y: y - 8, width: width + beside + 16, height: height + 16 }, t) === 0)) spots.push({ x, y });
        }
      }
      if (spots.length) {
        const spot = spots[Math.floor(next() * spots.length)];
        return { type: 'doodle', art: what, ...spot, width, height, tilt: Math.round(next() * 8 - 4), layer: 0 };
      }
    }
    return null;
  };

  for (const patch of pieces) {
    if (drawn.length === 2) break;
    if (patch.type !== 'patch') continue;
    const what = doodleFor(patch.patch);
    if (!what || art().includes(what)) continue;
    const room = Math.round(patch.width * 0.7);
    const picture = place(what, patch, room);
    if (!picture) continue;
    drawn.push(picture);
    // The patch sits on the drawing's lower corner, inside the space that was found clear.
    const beside = { ...patch, x: picture.x + picture.width - patch.width + room, y: picture.y + picture.height - patch.height };
    result = result.map((p) => (p === patch ? beside : p));
  }
  if (!drawn.length) {
    const scenery = place(DOODLES[Math.floor(next() * DOODLES.length)]);
    if (scenery) drawn.push(scenery);
  }
  return [...result, ...drawn];
}

/** Every page after the cover of one trip's book, ending with its field notes. */
export function tripSpreads(trip: Trip, badgeIds: string[], size: PageSize): Spread[] {
  const contents = tripContents(trip);
  const spreads: Spread[] = [];
  fillOut(contents, size).forEach((c) => {
    deal(c, size, spreads.length, !spreads.some((s) => s.painting)).forEach((page, part) => spreads.push({ day: c.day, days: daysOf(c), part, rating: c.rating, ...page }));
  });
  // A trip that is a single page already says it all, unless it earned something.
  const decorate = () => spreads.map((s, i) => ({ ...s, pieces: doodle(s.pieces, size, i + trip.startDate.length + trip.parkId.length, s.painting) }));
  if (spreads.length === 1 && !badgeIds.length) return decorate();
  const width = Math.round(size.width * 0.96);
  fieldPages(fieldRows(trip, badgeIds, width - 32), size).forEach((rows, part) => {
    const height = Math.min(size.height, rowsHeight(rows));
    spreads.push({
      day: 0,
      days: [],
      part,
      preset: 'field-notes',
      pieces: [{ type: 'field-notes', rows, x: Math.round((size.width - width) / 2), y: Math.min(14, size.height - height), width, height, tilt: -0.6, layer: 1 }],
    });
  });
  return decorate();
}

/** One trip rolled up to a single page of the all-trips book. */
export function tripSummary(trip: Trip) {
  const contents = tripContents(trip);
  // One photo from each day first, then fill up.
  const firsts = contents.map((c) => c.photos[0]).filter(Boolean);
  const others = contents.flatMap((c) => c.photos.slice(1));
  const counts = new Map<string, BookPatch & { count: number }>();
  for (const patch of contents.flatMap((c) => c.patches)) {
    if (patch.kind === 'weather') continue;
    const key = `${patch.kind}:${patch.name}`;
    const seen = counts.get(key);
    if (seen) seen.count += 1;
    else counts.set(key, { ...patch, count: 1 });
  }
  const quoted = contents.find((c) => c.note.trim());
  return {
    photos: [...firsts, ...others].slice(0, ROLLUP_PHOTOS),
    patches: [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5),
    quote: quoted ? quoted.note.trim().replace(/\s+/g, ' ') : '',
    quoteDay: quoted?.day ?? 0,
  };
}
