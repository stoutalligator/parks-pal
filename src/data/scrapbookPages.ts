import type { Trip, TripActivity, TripTrailEntry, WeatherType } from '@/types';

// What goes on each scrapbook page — no React Native imports, so it can be tested.
// Heights are decided here and the page renderer draws each block at exactly that height,
// so a day with lots on it runs onto another page and nothing is cut off.

export interface BookPhoto {
  uri: string;
  caption?: string;
  /** Width over height, once the picture has been measured. */
  shape?: number;
}

export interface BookPatch {
  kind: 'activity' | 'weather' | 'animal' | 'plant';
  name: string;
  /** What they wrote for an activity that isn't on the list. */
  label?: string;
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

// Whole words, so a Gray Wolf isn't a ray and a Western rattlesnake isn't a tern.
const SWIMS = /\b(?:whale|dolphin|porpoise|seal|sea lion|otter|[a-z]*fish|trout|salmon|shark|ray|turtle|manatee|alligator|crocodile|crab|octopus|squid|clam|orca|grouper|carp|garibaldi|sculpin|grayling)s?\b/i;
const FLIES = /\b(?:[a-z]*bird|eagle|hawk|owl|falcon|osprey|condor|vulture|raven|crow|jay|magpie|woodpecker|puffin|tern|gull|heron|egret|crane|pelican|loon|duck|goose|geese|swan|quail|grouse|ptarmigan|humming[a-z]*bird|warbler|wren|finch|sparrow|dipper|nutcracker|chickadee|kingfisher|anhinga|ibis|spoonbill|turkey|roadrunner|booby|[a-z]*bird|noddy|stork|bananaquit|merlin|mallard|towhee|swallow|murrelet|petrel|dove|trogon|kite|i'iwi|n\u0113n\u0113|nene|apapane|oma'o)s?\b/i;
// Nothing with paws: no drawing suits these, so the page gets scenery.
const NO_TRACKS = /snake|rattler|lizard|iguana|gecko|skink|chuckwalla|gila monster|slug|snail|bat\b|frog|toad|salamander|newt|butterfly|moth\b|firefly|fireflies|bee\b|spider|tarantula|scorpion|coral|urchin|starfish|sea star|tortoise|python|sidewinder|massasauga|slider|cricket|beetle|wasp|anole|racer|copperhead|cottonmouth|boa\b/i;

/** The drawing that goes with a patch: what you did, or the sort of thing you saw. */
export function doodleFor({ kind, name }: BookPatch): Doodle | undefined {
  if (kind === 'activity') return ACTIVITY_DOODLES[name] ?? 'compass';
  if (kind === 'animal') return SWIMS.test(name) ? 'waves' : NO_TRACKS.test(name) ? undefined : FLIES.test(name) ? 'feathers' : 'tracks';
  if (kind === 'plant') return /cactus|cholla|yucca|agave|saguaro|ocotillo|prickly|joshua/i.test(name) ? 'cactus' : /pine|fir\b|spruce|cedar|juniper|cypress|redwood|sequoia|hemlock/i.test(name) ? 'pines' : 'flowers';
  return undefined;
}
const ONE_OF: Record<string, string> = { wolves: 'wolf', geese: 'goose', foxes: 'fox', calves: 'calf', mice: 'mouse', cacti: 'cactus' };
const plainWords = (name: string) =>
  name
    .toLowerCase()
    .replace(/['\u2018\u2019]/g, '')
    .split(/[^a-z\u00e0-\u024f]+/)
    .filter(Boolean)
    .map((w) => ONE_OF[w] ?? (/(?:s|u)s$/.test(w) ? w : w.replace(/([^aeiou])ies$/, '$1y').replace(/(sh|ch|x)es$/, '$1').replace(/s$/, '')));

/**
 * The listed name meant by one typed by hand: "2 elk" is Elk, and "bison" is American Bison where the park has
 * them. Undefined when it could be more than one, so nobody's "bear" turns into the wrong bear.
 */
export function listedName(typed: string, listed: string[], inPark: string[]): string | undefined {
  if (listed.includes(typed)) return typed;
  const ends = (long: string[], short: string[]) => short.length > 0 && short.length <= long.length && short.every((w, i) => w === long[long.length - short.length + i]);
  const words = plainWords(typed);
  const said = words.join(' ');
  for (const names of [inPark, listed]) {
    const known = names.filter((n) => listed.includes(n)).map((name) => ({ name, words: plainWords(name) }));
    const same = known.find((k) => k.words.join(' ') === said);
    if (same) return same.name;
    const longer = names !== inPark ? [] : [...new Set(known.filter((k) => ends(k.words, words)).map((k) => k.name))];
    if (longer.length === 1) return longer[0];
    if (longer.length) return undefined;
    // "Baby black bear": the longest name it finishes with.
    const shorter = known.filter((k) => ends(words, k.words)).sort((a, b) => b.words.length - a.words.length)[0];
    if (shorter) return shorter.name;
  }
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
  | { kind: 'seen'; patches: BookPatch[] }
  | { kind: 'badges'; badgeIds: string[] };

export type Piece = Place &
  (
    | { type: 'stamp' }
    /** The round dated mark that closes the book. */
    | { type: 'postmark' }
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
/** A photo's caption runs along its foot, on as many lines as it needs. */
export const CAPTION_LINE = 17;
const CAPTION_SIZE = 13;
const CAPTION_LINES = 4;
/** Blank card round a photo. */
export const PHOTO_BORDER = 6;
export const PHOTOS_PER_PAGE = 6;
/** The all-trips book shows only a few from each trip. */
const ROLLUP_PHOTOS = 4;
/** How many times a page can tighten up before things move to another one. */
const TIGHTEST = 3;
/** Letters of the journal quoted in it. */
const QUOTE = 120;
const PATCHES_PER_PAGE = 12;
const TRAILS_PER_PAGE = 4;
const TILE = { width: 140, height: 146 };
const SCRAWL_HEIGHT = 46;
export const FIELD_ROW: Record<FieldRow['kind'], number> = { stats: 58, heading: 34, trail: 28, text: 28, seen: 84, badges: 98 };
/** Paper above and below the field notes' rows. */
export const FIELD_PADDING = 18;
export const BADGES_PER_ROW = 4;
const SEEN_PER_ROW = 4;
export const POSTMARK = { width: 188, height: 124 };
const STAMP = 172;
const PATCH_SIZE: Record<BookPatch['kind'], number> = { animal: 70, plant: 66, activity: 58, weather: 46 };

/** The shortest any photo's short side may be, as a share of the page width, by how many share the page. */
const LEAST_SIDE = [0, 0.44, 0.3, 0.27, 0.27, 0.25, 0.24];
/** Until a photo is measured it's taken to be nearly square, which suits either way up. */
const UNMEASURED = 1.2;
/** A very wide or very tall photo is cropped to this. */
const SHAPE_LIMITS = [0.56, 2.2];
/** How far a block of photos may be flattened to fit its page, and the most any one of them is cropped by it. */
const CROP = 0.84;
const MOST_CROP = 1.35;

const photoDay = (trip: Trip, index: number) => trip.photoDays?.[index] ?? 0;

/** Each photo's width over height, by uri. */
export type Shapes = Record<string, number>;

const allPhotos = (trip: Trip, shapes: Shapes) =>
  trip.photos.map((uri, i) => ({ uri, caption: trip.photoCaptions?.[i]?.trim() || undefined, shape: shapes[uri], day: photoDay(trip, i) }));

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

const unique = (patches: BookPatch[]) => patches.filter((p, i) => patches.findIndex((q) => q.kind === p.kind && q.name === p.name && q.label === p.label) === i);

function patchesOf(activities: { activity: TripActivity; viewpoint?: string }[], weather: string | undefined, animals: string[] = [], plants: string[] = []): BookPatch[] {
  return unique([
    ...activities.map(({ activity: name, viewpoint }): BookPatch =>
      name === 'Other' && viewpoint?.trim() ? { kind: 'activity', name, label: viewpoint.trim() } : { kind: 'activity', name }
    ),
    ...(weather ? [{ kind: 'weather' as const, name: weather as WeatherType }] : []),
    ...animals.map((name): BookPatch => ({ kind: 'animal', name })),
    ...plants.map((name): BookPatch => ({ kind: 'plant', name })),
  ]);
}

const hasContent = (c: Content) => c.photos.length + c.patches.length + c.trails.length > 0 || !!c.note.trim() || !!c.rating;

/** The trip split the way it was written: a list of days, or the whole trip as one. */
export function tripContents(trip: Trip, shapes: Shapes = {}): Content[] {
  const photos = allPhotos(trip, shapes);
  const days = (trip.days ?? [])
    .filter((d) => d.dayNumber >= 1)
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .map((d): Content => ({
      day: d.dayNumber,
      rating: d.rating,
      photos: photos.filter((p) => p.day === d.dayNumber),
      patches: patchesOf(d.activities, d.weather, d.wildlifeSightings, d.floraSightings),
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
      ? patchesOf(zero.activities, zero.weather, zero.wildlifeSightings, zero.floraSightings)
      : flat
        ? patchesOf(trip.activities.map((activity) => ({ activity })), trip.weather, trip.wildlifeSightings, trip.floraSightings)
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
/** A note of this many lines or fewer always stays whole. */
const SHORT_NOTE = 5;
/** With this many, the page is for reading and the park's stamp would only crowd it. */
const LONG_NOTE = 9;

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

/** Light days share a page with their neighbours until it isn't bare, as long as it all fits on one without crowding. */
function fillOut(contents: Content[], size: PageSize): Content[] {
  const onePage = (c: Content) => {
    const pages = deal(c, size, 0);
    return pages.length === 1 && pages[0].squeeze <= 1;
  };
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

// How wide each letter of the body font is, from space to ~, in hundredths of its size.
const LETTERS = [
  20, 29, 43, 50, 50, 82, 61, 25, 30, 30, 42, 50, 25, 31, 25, 35, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 25, 25, 50, 50, 50, 42,
  85, 54, 59, 57, 62, 53, 49, 62, 65, 26, 48, 58, 49, 73, 65, 66, 57, 66, 57, 53, 54, 64, 52, 79, 51, 48, 54, 30, 35, 30, 50, 50,
  54, 50, 55, 46, 56, 50, 29, 50, 54, 25, 25, 50, 26, 83, 55, 54, 56, 56, 35, 42, 34, 54, 47, 72, 45, 47, 42, 30, 24, 30, 50,
];
const NOTE_SIZE = 15;

export function textWidth(text: string, fontSize = NOTE_SIZE): number {
  let sum = 0;
  for (const letter of text) {
    const code = letter.codePointAt(0) ?? 0;
    // Accented letters run like plain ones; dashes, other alphabets and emoji are wider.
    sum += LETTERS[code - 32] ?? (code < 0x0250 ? 62 : code < 0x2014 ? 70 : code < 0x2020 ? 82 : 130);
  }
  return (sum * fontSize) / 100;
}

/** "Day 2:" at the start of a line is written in the heading font, which is a little wider. */
export const DAY_LABEL = /^Day \d+:/;

/** Break a note into lines, erring a little on the short side so the drawn text never needs more. */
export function wrapNote(note: string, width: number): string[] {
  const key = `${Math.round(width)} ${note}`;
  const known = wrapped.get(key);
  if (known) return known;
  const lines = wrap(note, width);
  if (wrapped.size > 1500) wrapped.clear();
  wrapped.set(key, lines);
  return lines;
}

// The same words are measured again for every layout that's tried.
const wrapped = new Map<string, string[]>();

function wrap(note: string, width: number): string[] {
  const room = Math.max(width, NOTE_SIZE * 2) * 0.97;
  const lines: string[] = [];
  for (const paragraph of note.trim().split('\n')) {
    let line = '';
    const fits = (text: string) => textWidth(text) + (DAY_LABEL.test(text) ? 6 : 0) <= room;
    for (let word of paragraph.split(/\s+/).filter(Boolean)) {
      if (line && fits(`${line} ${word}`)) {
        line = `${line} ${word}`;
        continue;
      }
      if (line) lines.push(line);
      while (!fits(word)) {
        const letters = [...word];
        let most = letters.length - 1;
        while (most > 1 && !fits(letters.slice(0, most).join(''))) most -= 1;
        lines.push(letters.slice(0, most).join(''));
        word = letters.slice(most).join('');
      }
      line = word;
    }
    if (line) lines.push(line);
  }
  return lines;
}

const ENDS = /[.!?\u2026]+["'\u201d\u2019)\]]*$/;
const SHORTENED = /^(?:mr|mrs|ms|dr|st|mt|mts|ft|mi|vs|approx|no|jr|sr|etc|e\.g|i\.e|[a-z])\.$/i;
/** A stretch of the note that stays together, and whether a new paragraph follows. */
interface Passage {
  text: string;
  ends: boolean;
}

/** The note in sentences. One that runs past `longest` lines is broken at a comma, or failing that between words. */
function passages(note: string, width: number, longest = Infinity): Passage[] {
  const result: Passage[] = [];
  for (const paragraph of note.trim().split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    const found: string[] = [];
    let sentence: string[] = [];
    const close = () => {
      if (sentence.length) found.push(sentence.join(' '));
      sentence = [];
    };
    words.forEach((word, i) => {
      sentence.push(word);
      const following = words[i + 1];
      if (ENDS.test(word) && !SHORTENED.test(word) && !(following && /^[a-z]/.test(following))) close();
    });
    close();
    const pieces = found.flatMap((text) => {
      let lines = wrapNote(text, width);
      const parts: string[] = [];
      while (lines.length > longest) {
        const head = lines.slice(0, longest).join(' ');
        const comma = Math.max(...[', ', '; ', ' \u2014 ', ' - '].map((mark) => head.lastIndexOf(mark) + mark.trimEnd().length));
        const cut = comma > head.length * 0.4 ? comma : head.length;
        parts.push(head.slice(0, cut));
        lines = wrapNote(lines.join(' ').slice(cut).trim(), width);
      }
      return [...parts, lines.join(' ')];
    });
    pieces.forEach((text, i) => result.push({ text, ends: i === pieces.length - 1 }));
  }
  return result;
}

const joined = (parts: Passage[]) => parts.map((p, i) => p.text + (i === parts.length - 1 ? '' : p.ends ? '\n' : ' ')).join('');

/** As many whole sentences as fit in `most` letters, or the start of the first one. */
export function excerpt(note: string, most: number): string {
  const sentences = passages(note, 2000).map((p) => p.text);
  let text = '';
  for (const sentence of sentences) {
    const longer = text ? `${text} ${sentence}` : sentence;
    if (longer.length > most) break;
    text = longer;
  }
  if (text || !sentences.length) return text;
  const start = sentences[0].slice(0, most);
  return `${start.slice(0, Math.max(start.lastIndexOf(' '), most / 2)).replace(/[\s,;:\u2014-]+$/, '')}\u2026`;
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
export function random(seed: number) {
  let state = seed + 0x6d2b79f5;
  return () => {
    state = Math.imul(state ^ (state >>> 15), state | 1);
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

/** Room for the writing under a photo this wide. */
export function captionHeight(photo: BookPhoto, width: number): number {
  if (!photo.caption) return 0;
  // Captions are set smaller than notes, in a slightly wider weight.
  const room = ((width - PHOTO_BORDER * 2) * NOTE_SIZE) / CAPTION_SIZE / 1.06;
  const lines = wrapNote(photo.caption, Math.max(30, Math.floor(room / 6) * 6)).length;
  return Math.min(CAPTION_LINES, lines) * CAPTION_LINE;
}

const shared = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

/** The part of a piece with writing on it, which nothing may be laid over. */
function writing(p: Piece): Box | null {
  if (p.type === 'note') return { x: p.x, y: p.y + NOTE_TOP, width: p.width, height: p.height - NOTE_TOP - NOTE_BOTTOM };
  if (p.type === 'photo') return p.photo.caption ? { x: p.x, y: p.y + p.height - captionHeight(p.photo, p.width) - PHOTO_BORDER, width: p.width, height: captionHeight(p.photo, p.width) + PHOTO_BORDER } : null;
  return p.type === 'trail' || p.type === 'scrawl' || p.type === 'field-notes' ? p : null;
}

/**
 * Finds a spot for a sticker: blank paper first, then over the edge of a photo or a note's margin.
 * Never over writing or the middle of a photo. Null when the page is full.
 */
function stick(width: number, height: number, pieces: Piece[], size: PageSize, next: () => number, painting: number, friend?: Box): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestCost = Infinity;
  const area = width * height;
  for (let i = 0; i < 260; i += 1) {
    const spot = { x: Math.round(next() * (size.width - width)), y: Math.round(next() * (size.height - height)), width, height };
    let cost = next() * 0.15 + (spot.y < painting ? 0.5 : 0);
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

/** Photos side by side or one above another, and the same again inside each of those. Numbers are photos. */
type Tree = number | { across: boolean; parts: Tree[] };

const grown = new Map<string, Tree[]>();

/** Every way to cut a block into photos `from` up to `to`, in order, starting with rows or columns. */
function trees(from: number, to: number, across: boolean): Tree[] {
  if (to - from === 1) return [from];
  const key = `${from}-${to}-${across}`;
  const known = grown.get(key);
  if (known) return known;
  const splits = (at: number): Tree[][] => {
    if (at === to) return [[]];
    const found: Tree[][] = [];
    for (let end = at + 1; end <= to; end += 1) {
      if (at === from && end === to) continue;
      for (const first of trees(at, end, !across)) for (const rest of splits(end)) found.push([first, ...rest]);
    }
    return found;
  };
  const all = splits(from).map((parts): Tree => ({ across, parts }));
  grown.set(key, all);
  return all;
}

/**
 * Cards for the photos in a block no bigger than `width` by `height`, each close to its photo's own shape.
 * Of all the ways to cut the block up, takes one with big, even photos. Null if any would be too small.
 */
export function photoGrid(photos: BookPhoto[], width: number, height: number, next: () => number, tight = 0): (Box & { tilt: number })[] | null {
  const captioned = photos.some((p) => p.caption);
  // With no captions to cover, the cards lie over each other a little.
  const gap = captioned ? 7 : -5;
  const shapes = photos.map((p) => Math.min(SHAPE_LIMITS[1], Math.max(SHAPE_LIMITS[0], p.shape ?? UNMEASURED)));
  const least = width * (LEAST_SIDE[photos.length] ?? 0.2) * (1 - tight * 0.05);

  // A card's height is its width times `k` plus `m`, and so is that of any block of them.
  const leaves = photos.map((photo, i) => {
    const k = 1 / shapes[i];
    return { k, m: PHOTO_BORDER * 2 * (1 - k) + captionHeight(photo, width / Math.min(2, photos.length)) };
  });
  const captions = new Map<string, number>();
  const captionAt = (i: number, w: number) => {
    const key = `${i}-${Math.round(w / 4)}`;
    const tall = captions.get(key) ?? captionHeight(photos[i], w);
    captions.set(key, tall);
    return tall;
  };
  const line = (tree: Tree): { k: number; m: number } => {
    if (typeof tree === 'number') return leaves[tree];
    const parts = tree.parts.map(line);
    const gaps = gap * (parts.length - 1);
    if (!tree.across) return { k: parts.reduce((n, p) => n + p.k, 0), m: parts.reduce((n, p) => n + p.m, gaps) };
    const widths = parts.reduce((n, p) => n + 1 / p.k, 0);
    return { k: 1 / widths, m: (parts.reduce((n, p) => n + p.m / p.k, 0) - gaps) / widths };
  };
  const place = (tree: Tree, x: number, y: number, w: number, boxes: Box[]) => {
    const { k, m } = line(tree);
    const h = k * w + m;
    if (typeof tree === 'number') {
      boxes[tree] = { x, y, width: w, height: h };
      return;
    }
    let at = tree.across ? x : y;
    for (const part of tree.parts) {
      const own = line(part);
      if (tree.across) {
        const partWidth = (h - own.m) / own.k;
        place(part, at, y, partWidth, boxes);
        at += partWidth + gap;
      } else {
        place(part, x, at, w, boxes);
        at += own.k * w + own.m + gap;
      }
    }
  };

  let best: Box[] | null = null;
  let bestScore = -Infinity;
  const ways = photos.length === 1 ? [0] : [...trees(0, photos.length, true), ...trees(0, photos.length, false)];
  for (const tree of ways) {
    const { k, m } = line(tree);
    // Crop a little before giving up any width.
    const wide = Math.min(width * (photos.length === 1 ? 0.96 : 1), (height / CROP - m) / k);
    const tall = k * wide + m;
    const squash = Math.min(1, height / tall);
    const boxes: Box[] = [];
    place(tree, 0, 0, wide, boxes);
    const areas: number[] = [];
    let small = false;
    boxes.forEach((b, i) => {
      b.y *= squash;
      b.height *= squash;
      const w = b.width - PHOTO_BORDER * 2;
      const h = b.height - PHOTO_BORDER * 2 - captionAt(i, b.width);
      areas.push(Math.max(0, w) * Math.max(0, h));
      const enough = Math.min(least, ((width - PHOTO_BORDER * 2) / shapes[i]) * 0.8);
      const shape = w / h;
      if (!(Math.min(w, h) >= enough) || shape > shapes[i] * MOST_CROP || shape < shapes[i] / MOST_CROP) small = true;
    });
    const luck = next() * 0.2;
    if (small) continue;
    const score = areas.reduce((a, b) => a + b, 0) / (width * height) + (Math.min(...areas) / Math.max(...areas)) * 0.12 - (photos.length > 1 ? (1 - wide / width) * 0.5 : 0) + luck;
    if (score > bestScore) {
      bestScore = score;
      best = boxes;
    }
  }
  const lean = captioned ? 1.6 : photos.length > 1 ? 3.2 : 2;
  return best && best.map((b, i) => ({
    x: Math.round(b.x),
    y: Math.round(b.y),
    width: Math.round(b.width),
    height: Math.round(b.height),
    tilt: Math.round((i % 2 ? 1 : -1) * (0.45 + next() * 0.55) * lean * 10) / 10,
  }));
}

/** Blank paper either side of the writing. */
export const NOTE_SIDE = 12;
const noteHeight = (lines: number) => (lines ? NOTE_TOP + lines * NOTE_LINE + NOTE_BOTTOM : 0);
const noteWidth = (size: PageSize, stickers: boolean) => Math.round(size.width * (stickers ? 0.74 : 0.95));

interface Laid {
  preset: Preset;
  painting?: number;
  /** How much the page had to tighten up, from 0. */
  squeeze: number;
  pieces: Piece[];
}

/** The two big park pictures. Each goes in a book once. */
interface Pictures {
  painting: boolean;
  stamp: boolean;
}

const unused = (pictures: Pictures, pages: { painting?: number; pieces: Piece[] }[]): Pictures => ({
  painting: pictures.painting && !pages.some((p) => p.painting),
  stamp: pictures.stamp && !pages.some((p) => p.pieces.some((piece) => piece.type === 'stamp')),
});

const extent = (boxes: Box[], side: 'width' | 'height') => Math.max(...boxes.map((b) => (side === 'width' ? b.x + b.width : b.y + b.height)));

/** Lay one sheet out, or say it doesn't fit. `seed` decides the order, mirroring, tilts and scatter. */
function arrange(sheet: Sheet, size: PageSize, seed: number, squeeze: number, pictures: Pictures): Laid | null {
  const { width, height } = size;
  const next = random(seed * 977 + 13);
  const flip = seed % 2 === 1;
  const count = sheet.photos.length;
  const stickers = sheet.patches.length;
  // A page with little on it gets the painting to fill it out.
  const bare = weight({ ...sheet, lines: sheet.lines.length }) < FULL_ENOUGH;
  const painting = pictures.painting && count <= 1 && (seed % 4 === 2 || bare) ? Math.round(height * 0.44) : 0;
  // A page too full for the painting goes without it.
  const plain = () => (painting ? arrange(sheet, size, seed, squeeze, { ...pictures, painting: false }) : null);

  const tiles = Math.ceil(sheet.trails.length / 2) * TILE.height;
  const note = noteHeight(sheet.lines.length);
  const gap = 10 - squeeze * 2;
  const others = [tiles, note].filter(Boolean).length;
  // Stickers want some blank paper of their own unless the trail row already leaves them room.
  const wanted = stickers && !tiles ? (stickers > 5 ? 104 : 60) : stickers > 4 ? 56 : 0;
  const loose = Math.round(wanted * (1 - squeeze / TIGHTEST));
  const reserved = tiles + note + loose + gap * others;

  const pieces: Piece[] = [];
  // Where the things stacked down the page begin.
  let top = 0;
  const groups: { height: number; draw: (y: number) => void }[] = [];

  if (painting) {
    top = painting - 20;
    if (count) {
      const [photo] = sheet.photos;
      const shape = Math.min(SHAPE_LIMITS[1], Math.max(SHAPE_LIMITS[0], photo.shape ?? UNMEASURED));
      const w = Math.round(width * (shape < 1 ? 0.5 : 0.64));
      const h = Math.round((w - PHOTO_BORDER * 2) / shape + PHOTO_BORDER * 2 + captionHeight(photo, w));
      const y = Math.max(8, Math.round(painting - h * 0.5));
      pieces.push({ type: 'photo', photo, x: flip ? 6 : width - w - 6, y, width: w, height: h, tilt: flip ? -4 : 4, layer: 1 });
      top = y + h + gap;
    }
  } else if (count) {
    const grid = photoGrid(sheet.photos, width, Math.min(height - reserved, width * 1.32), next, squeeze);
    if (!grid) return null;
    const spare = width - extent(grid, 'width');
    const left = flip ? spare : 0;
    groups.push({
      height: extent(grid, 'height'),
      draw: (y) => grid.forEach((box, n) => pieces.push({ type: 'photo', photo: sheet.photos[n], ...box, x: box.x + Math.round(spare > 60 ? left : spare / 2), y: box.y + y, layer: 1 + n })),
    });
  } else if (pictures.stamp && sheet.lines.length < LONG_NOTE) {
    const stamp = STAMP - squeeze * 30;
    pieces.push({ type: 'stamp', x: Math.round((width - stamp) / 2 + (flip ? -34 : 34)), y: 0, width: stamp, height: stamp, tilt: flip ? 8 : -8, layer: 0 });
    top = stamp - 12;
  }

  if (tiles) {
    const draw = (y: number) => {
      const two = sheet.trails.length > 1;
      const left = flip ? 6 : width - TILE.width - 6;
      const inset = Math.max(4, Math.round((width - TILE.width * 2) / 4));
      sheet.trails.forEach((trail, n) => {
        const second = n % 2 === 1;
        const x = two ? (second ? width - TILE.width - inset : inset) : left;
        pieces.push({ type: 'trail', trail, stats: two, x, y: y + Math.floor(n / 2) * TILE.height + (two && second ? 4 : 0), width: TILE.width, height: TILE.height - 6, tilt: (n + seed) % 2 ? -3 : 3.5, layer: 6 });
      });
      if (!two) {
        const w = Math.min(180, width - TILE.width - 32);
        pieces.push({ type: 'scrawl', trail: sheet.trails[0], x: flip ? width - w - 6 : 6, y: y + TILE.height - SCRAWL_HEIGHT - 10, width: w, height: SCRAWL_HEIGHT, tilt: -3, layer: 7 });
      }
    };
    groups.push({ height: tiles, draw });
  }

  if (note) {
    // A short note is a small slip of paper.
    const longest = Math.max(...sheet.lines.map((line) => textWidth(line)));
    const w = Math.round(Math.min(noteWidth(size, stickers > 0), Math.max(150, longest * 1.04 + NOTE_SIDE * 2 + 10)));
    const left = (seed + (painting ? 1 : 0)) % 2 === 0;
    const draw = (y: number) => pieces.push({ type: 'note', text: sheet.lines.join('\n'), lines: sheet.lines.length, x: left ? 2 : width - w - 2, y, width: w, height: note, tilt: left ? -1.5 : 1.2, layer: 5 });
    // Some pages open with the writing.
    if (count && !painting && seed % 3 === 1) groups.unshift({ height: note, draw });
    else groups.push({ height: note, draw });
  }

  const air = height - top - groups.reduce((sum, g) => sum + g.height, 0) - gap * Math.max(0, groups.length - 1);
  if (air < loose) return plain();
  // Spare paper is kept in one piece where it's big enough for a drawing or the stickers, else shared out.
  const pool = air >= 84 ? air - Math.min(30, air * 0.15) : loose;
  const each = groups.length ? (air - pool) / groups.length : 0;
  const before = Math.max(1, groups.length - (seed % 2));
  let y = top;
  groups.forEach((group, n) => {
    if (n === before) y += pool;
    y += n || top ? each : each / 2;
    group.draw(Math.round(y));
    y += group.height + gap;
  });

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
    let spot = stick(side, side, pieces, size, next, painting, friend);
    if (!spot) {
      side = 42 - squeeze * 3;
      spot = stick(side, side, pieces, size, next, painting);
    }
    if (!spot) return plain();
    friend = { ...spot, width: side, height: side };
    handful -= 1;
    pieces.push({ type: 'patch', patch, ...friend, tilt: Math.round(next() * 30 - 15), layer: 8 });
  }

  const preset = painting ? 'painting' : presetFor(count, sheet.lines.length > 0);
  return { preset, painting: painting || undefined, squeeze, pieces };
}

/** The page at its roomiest that still fits. */
function fit(sheet: Sheet, size: PageSize, seed: number, pictures: Pictures): Laid | null {
  for (let squeeze = 0; squeeze <= TIGHTEST; squeeze += 1) {
    const laid = arrange(sheet, size, seed, squeeze, pictures);
    if (laid) return laid;
  }
  return null;
}

/** The `n`th of `of` even shares. */
const share = <T,>(items: T[], n: number, of: number) => items.slice(Math.round((items.length * n) / of), Math.round((items.length * (n + 1)) / of));

/** Ways to spread the note over `count` pages: evenly, all on one of them, or over all but the first or last. */
function noteShares(parts: Passage[], width: number, count: number): string[][][] {
  const none = () => Array.from({ length: count }, (): string[] => []);
  if (!parts.length) return [none()];
  const sizes = parts.map((p) => wrapNote(p.text, width).length);
  const total = sizes.reduce((a, b) => a + b, 0);
  const one = (n: number) => Array.from({ length: count }, (_, i): number => (i === n ? 1 : 0));
  const wanted = Array.from({ length: count }, (_, n) => one(n));
  if (total > SHORT_NOTE && count > 1) {
    const all = Array.from({ length: count }, (): number => 1);
    wanted.unshift(all);
    if (count > 2) wanted.push(all.map((_, i) => (i ? 1 : 0)), all.map((_, i) => (i < count - 1 ? 1 : 0)));
  }
  return wanted.map((weights) => {
    const sum = weights.reduce((a, b) => a + b, 0);
    const pages: Passage[][] = Array.from({ length: count }, () => []);
    let page = 0;
    let soFar = 0;
    let target = (weights[0] / sum) * total;
    parts.forEach((part, i) => {
      // A passage goes wherever its middle falls.
      while (page < count - 1 && soFar + sizes[i] / 2 > target) {
        page += 1;
        target += (weights[page] / sum) * total;
      }
      pages[page].push(part);
      soFar += sizes[i];
    });
    return pages.map((p) => (p.length ? wrapNote(joined(p), width) : []));
  });
}

/**
 * One page for the day if it can possibly go on one. If not, everything is shared out evenly, so a second
 * page is never left with a single photo or a lone note. Writing is only parted between sentences.
 */
function deal(content: Content, size: PageSize, firstSeed: number, pictures: Pictures = { painting: true, stamp: true }): Laid[] {
  const { photos, patches, trails } = content;
  const width = noteWidth(size, patches.length > 0) - NOTE_SIDE * 2;
  const parts = content.note.trim() ? passages(content.note, width, Math.min(12, Math.floor((size.height * 0.85 - NOTE_TOP - NOTE_BOTTOM) / NOTE_LINE))) : [];
  const fewest = Math.max(1, Math.ceil(photos.length / PHOTOS_PER_PAGE), Math.ceil(patches.length / PATCHES_PER_PAGE), Math.ceil(trails.length / TRAILS_PER_PAGE));
  for (let count = fewest; count <= fewest + 3; count += 1) {
    let best: Laid[] | null = null;
    let bestCost = Infinity;
    for (const notes of noteShares(parts, width, count)) {
      const pages: Laid[] = [];
      let cost = 0;
      for (let n = 0; n < count; n += 1) {
        const sheet: Sheet = { photos: share(photos, n, count), patches: share(patches, n, count), trails: share(trails, n, count), lines: notes[n] };
        const laid = fit(sheet, size, firstSeed + n, unused(pictures, pages));
        if (!laid) break;
        pages.push(laid);
        cost += laid.squeeze + Math.max(0, FULL_ENOUGH - weight({ ...sheet, lines: sheet.lines.length })) * 0.4;
      }
      if (pages.length === count && cost < bestCost) {
        bestCost = cost;
        best = pages;
      }
    }
    if (best) return best;
  }
  return pack(content, parts, width, size, firstSeed, pictures);
}

/** For a day too lopsided to share out evenly: page after page, each filled until the next thing won't go on. */
function pack({ photos, patches, trails }: Content, parts: Passage[], width: number, size: PageSize, firstSeed: number, pictures: Pictures): Laid[] {
  const pages: Laid[] = [];
  let sheet = { photos: [] as BookPhoto[], patches: [] as BookPatch[], trails: [] as TripTrailEntry[], parts: [] as Passage[] };
  let laid: Laid | null = null;
  const draw = (s: typeof sheet) =>
    s.photos.length > PHOTOS_PER_PAGE || s.trails.length > TRAILS_PER_PAGE || s.patches.length > PATCHES_PER_PAGE
      ? null
      : fit({ ...s, lines: s.parts.length ? wrapNote(joined(s.parts), width) : [] }, size, firstSeed + pages.length, unused(pictures, pages));
  const add = (more: Partial<typeof sheet>) => {
    const empty = { photos: [], patches: [], trails: [], parts: [] };
    const with_ = (s: typeof sheet) => ({
      photos: [...s.photos, ...(more.photos ?? [])],
      patches: [...s.patches, ...(more.patches ?? [])],
      trails: [...s.trails, ...(more.trails ?? [])],
      parts: [...s.parts, ...(more.parts ?? [])],
    });
    const fuller = draw(with_(sheet));
    if (!fuller && laid) {
      pages.push(laid);
      sheet = empty;
    }
    sheet = with_(sheet);
    laid = fuller ?? draw(sheet);
  };
  // Everything in step, so the writing runs alongside the photos.
  const queue = <T,>(items: T[], put: (item: T) => Partial<typeof sheet>) => items.map((item, i) => ({ at: (i + 0.5) / items.length, more: put(item) }));
  [
    ...queue(parts, (part) => ({ parts: [part] })),
    ...queue(photos, (photo) => ({ photos: [photo] })),
    ...queue(trails, (trail) => ({ trails: [trail] })),
    ...queue(patches, (patch) => ({ patches: [patch] })),
  ]
    .sort((a, b) => a.at - b.at)
    .forEach(({ more }) => add(more));
  if (laid) pages.push(laid);
  return pages;
}

/** Every animal and plant from the trip, once each. */
const sightings = (trip: Trip) => unique(tripContents(trip).flatMap((c) => c.patches)).filter((p) => p.kind === 'animal' || p.kind === 'plant');

/** What the trip added up to: the trails walked, the places named, what was seen and the badges it earned. */
export function fieldRows(trip: Trip, badgeIds: string[], width: number): FieldRow[] {
  const days = [...(trip.days ?? [])].sort((a, b) => a.dayNumber - b.dayNumber);
  const trails = (days.length ? days.flatMap((d) => d.trailsHiked) : trip.trailsHiked ?? []).filter(
    (t, i, all) => all.findIndex((u) => u.name === t.name) === i
  );
  const named = (other: boolean) => [...new Set(days.flatMap((d) => d.activities.filter((a) => (a.activity === 'Other') === other).map((a) => a.viewpoint?.trim() ?? '')).filter(Boolean))];
  const places = named(false);
  const extras = named(true);
  const seen = sightings(trip);
  const text = (line: string): FieldRow => ({ kind: 'text', text: line });
  const rows: FieldRow[] = [{ kind: 'stats' }];
  if (trails.length) rows.push({ kind: 'heading', text: 'Trails' }, ...trails.map((trail): FieldRow => ({ kind: 'trail', trail })));
  if (places.length) rows.push({ kind: 'heading', text: 'Places' }, ...places.flatMap((place) => wrapNote(place, width)).map(text));
  if (extras.length) rows.push({ kind: 'heading', text: 'Also' }, ...extras.flatMap((extra) => wrapNote(extra, width)).map(text));
  if (seen.length) {
    rows.push({ kind: 'heading', text: 'What we saw' });
    for (let i = 0; i < seen.length; i += SEEN_PER_ROW) rows.push({ kind: 'seen', patches: seen.slice(i, i + SEEN_PER_ROW) });
  }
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
    for (let width = Math.min(230, size.width - 16 - beside); width >= 96; width -= 18) {
      const height = Math.round(width * DOODLE_SHAPE);
      const spots: { x: number; y: number }[] = [];
      for (let x = 8; x + width + beside <= size.width - 8; x += 12) {
        for (let y = 4; y + height <= size.height - 4; y += 12) {
          const clear = taken.every((t) => t.x >= x + width + beside + 8 || t.x + t.width <= x - 8 || t.y >= y + height + 8 || t.y + t.height <= y - 8);
          if (clear) spots.push({ x, y });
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
export function tripSpreads(trip: Trip, badgeIds: string[], size: PageSize, shapes: Shapes = {}): Spread[] {
  const contents = tripContents(trip, shapes);
  const spreads: Spread[] = [];
  fillOut(contents, size).forEach((c) => {
    deal(c, size, spreads.length, unused({ painting: true, stamp: true }, spreads)).forEach(({ squeeze: _, ...page }, part) => spreads.push({ day: c.day, days: daysOf(c), part, rating: c.rating, ...page }));
  });
  // A trip that is a single page already says it all, unless it has things to name or it earned something.
  const decorate = () => spreads.map((s, i) => ({ ...s, pieces: doodle(s.pieces, size, i + trip.startDate.length + trip.parkId.length, s.painting) }));
  if (spreads.length === 1 && !badgeIds.length && !sightings(trip).length) {
    // A trip with nothing but its date still gets that stamped in.
    const [only] = spreads;
    if (!only.pieces.length) only.pieces.push({ type: 'postmark', ...POSTMARK, x: size.width - POSTMARK.width - 8, y: size.height - POSTMARK.height - 16, tilt: -9, layer: 2 });
    return decorate();
  }
  const width = Math.round(size.width * 0.96);
  const closing = fieldPages(fieldRows(trip, badgeIds, width - 32), size);
  closing.forEach((rows, part) => {
    const height = Math.min(size.height, rowsHeight(rows));
    const y = Math.min(14, size.height - height);
    const pieces: Piece[] = [{ type: 'field-notes', rows, x: Math.round((size.width - width) / 2), y, width, height, tilt: -0.6, layer: 1 }];
    const foot = y + height + 10;
    const scale = Math.min(1, (size.height - foot) / POSTMARK.height);
    if (part === closing.length - 1 && scale >= 0.66) {
      const mark = { width: Math.round(POSTMARK.width * scale), height: Math.round(POSTMARK.height * scale) };
      pieces.push({ type: 'postmark', x: size.width - mark.width - 4, y: Math.round(size.height - mark.height - Math.min(24, (size.height - foot - mark.height) / 2)), ...mark, tilt: -9, layer: 2 });
    }
    spreads.push({
      day: 0,
      days: [],
      part,
      preset: 'field-notes',
      pieces,
    });
  });
  return decorate();
}

/** One trip rolled up to a single page of the all-trips book. */
export function tripSummary(trip: Trip, shapes: Shapes = {}) {
  const contents = tripContents(trip, shapes);
  // One photo from each day first, then fill up.
  const firsts = contents.map((c) => c.photos[0]).filter(Boolean);
  const others = contents.flatMap((c) => c.photos.slice(1));
  const counts = new Map<string, BookPatch & { count: number }>();
  for (const patch of contents.flatMap((c) => c.patches)) {
    if (patch.kind === 'weather') continue;
    const key = `${patch.kind}:${patch.name}:${patch.label ?? ''}`;
    const seen = counts.get(key);
    if (seen) seen.count += 1;
    else counts.set(key, { ...patch, count: 1 });
  }
  const quoted = contents.find((c) => c.note.trim());
  return {
    photos: [...firsts, ...others].slice(0, ROLLUP_PHOTOS),
    patches: [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5),
    trails: [...new Set(contents.flatMap((c) => c.trails.map((t) => t.name)))],
    note: quoted?.note.trim() ?? '',
    quote: quoted ? excerpt(quoted.note, QUOTE) : '',
    quoteDay: quoted?.day ?? 0,
  };
}
