import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// scrapbookPages.ts only imports types, so it can be transpiled and loaded directly.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'src/data/scrapbookPages.ts'), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { tripSpreads, tripSummary, wrapNote, presetFor, captionHeight, doodleFor, excerpt, listedName, textWidth, NOTE_TOP, NOTE_BOTTOM, PHOTO_BORDER } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);

const size = { width: 320, height: 450 };
const day = (dayNumber, extra = {}) => ({ dayNumber, date: '', activities: [], trailsHiked: [], wildlifeSightings: [], ...extra });
const trip = (extra = {}) => ({ id: 't', parkId: 'zion', startDate: '2026-05-02', endDate: '2026-05-05', activities: [], notes: '', photos: [], ...extra });
const pieces = (spreads, type) => spreads.flatMap((s) => s.pieces).filter((p) => p.type === type);
const photosIn = (spreads) => pieces(spreads, 'photo').map((p) => p.photo.uri).sort();
const rows = (spreads) => pieces(spreads, 'field-notes').flatMap((p) => p.rows);
const badgesIn = (spreads) => rows(spreads).flatMap((r) => r.badgeIds ?? []);
const days = (spreads) => spreads.filter((s) => s.preset !== 'field-notes');
const trail = (n) => ({ trailId: `t${n}`, name: `Trail ${n}`, miles: 1, elevationGainFt: 10 });

/** The part of a piece with writing on it, which nothing may be laid over. */
const writing = (p) => {
  if (p.type === 'note') return { ...p, y: p.y + NOTE_TOP, height: p.height - NOTE_TOP - NOTE_BOTTOM };
  if (p.type === 'field-notes') return p;
  if (p.type === 'photo') {
    const height = captionHeight(p.photo, p.width) + PHOTO_BORDER;
    return p.photo.caption ? { ...p, y: p.y + p.height - height, height } : null;
  }
  return ['trail', 'scrawl'].includes(p.type) ? p : null;
};
const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height - 4 && b.y < a.y + a.height - 4;

const fits = (spreads, page = size) => {
  for (const s of spreads) {
    for (const p of s.pieces) {
      assert.ok(p.x >= -1 && p.x + p.width <= page.width + 1, `${p.type} runs off the side on day ${s.day}`);
      assert.ok(p.y >= -4 && p.y + p.height <= page.height + 1, `${p.type} runs off the page on day ${s.day}: ${p.y + p.height}`);
      const text = writing(p);
      if (!text) continue;
      for (const over of s.pieces.filter((q) => q.layer > p.layer)) {
        assert.ok(!overlap(text, over), `a ${over.type} covers a ${p.type}'s writing on day ${s.day} (${s.preset})`);
      }
    }
  }
};

test('a trip book holds every photo, however they are split', () => {
  const photos = Array.from({ length: 11 }, (_, i) => `p${i}`);
  const photoDays = [1, 1, 1, 1, 1, 1, 2, 3, null, null, null];
  const spreads = tripSpreads(trip({ photos, photoDays, days: [day(1), day(2)] }), [], size);
  assert.deepEqual(photosIn(spreads), [...photos].sort());
  // Days 2 and 3 have one photo each, so they share.
  assert.deepEqual(days(spreads).map((s) => s.days), [[1], [2, 3], []]);
  fits(spreads);
});

test('a whole trip with a few things is one page', () => {
  const spreads = tripSpreads(trip({ photos: ['a'], activities: ['Hiking'], notes: 'Nice.', rating: 4 }), [], size);
  assert.equal(spreads.length, 1);
  assert.equal(spreads[0].day, 0);
  assert.equal(spreads[0].rating, 4);
});

test('a busy day and a long note run onto more pages without losing anything', () => {
  const note = Array.from({ length: 300 }, (_, i) => `word${i}`).join(' ');
  const activities = ['Hiking', 'Camping', 'Sunset', 'Sunrise', 'Photography', 'Stargazing'].map((activity) => ({ activity }));
  const d = day(1, { activities, weather: 'Sunny', trailsHiked: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(trail), journal: note, wildlifeSightings: ['Elk', 'Moose'] });
  const spreads = tripSpreads(trip({ days: [d] }), ['first-park'], size);
  assert.ok(spreads.length > 1);
  assert.equal(pieces(spreads, 'trail').length, 9);
  assert.equal(pieces(spreads, 'patch').length, 9);
  assert.equal(pieces(spreads, 'note').map((b) => b.text).join(' ').split(/\s+/).join(' '), note);
  assert.equal(badgesIn(spreads).length, 1);
  fits(spreads);
});

test('a photo shrinks to keep a day on one page', () => {
  const d = day(1, { activities: [{ activity: 'Hiking' }], trailsHiked: [trail(1)], journal: 'A short note about the day.' });
  const spreads = tripSpreads(trip({ photos: ['a'], photoDays: [1], days: [d] }), [], size);
  assert.equal(spreads.length, 1);
  fits(spreads);
});

test('the preset follows what the day has', () => {
  assert.deepEqual(
    [presetFor(1, true), presetFor(3, false), presetFor(4, true), presetFor(0, true), presetFor(0, false)],
    ['postcard', 'snapshots', 'contact-sheet', 'journal', 'keepsakes']
  );
});

test('every mix of things fits the page without covering any writing', () => {
  for (const page of [size, { width: 290, height: 380 }, { width: 370, height: 560 }]) {
    for (const photoCount of [0, 1, 2, 3, 4, 5, 6, 9]) {
      for (const patchCount of [0, 2, 7, 14]) {
        for (const trailCount of [0, 1, 4]) {
          for (const journal of ['', 'Short.', 'A much longer note. '.repeat(20)]) {
            const photos = Array.from({ length: photoCount }, (_, i) => `p${i}`);
            const d = day(1, {
              journal,
              trailsHiked: Array.from({ length: trailCount }, (_, i) => trail(i)),
              wildlifeSightings: Array.from({ length: patchCount }, (_, i) => `animal ${i}`),
            });
            const t = trip({ photos, photoCaptions: photos, photoDays: photos.map(() => 1), days: [d] });
            const spreads = tripSpreads(t, ['one', 'two'], page);
            assert.equal(photosIn(spreads).length, photoCount);
            assert.equal(pieces(spreads, 'patch').length, patchCount);
            assert.equal(pieces(spreads, 'trail').length, trailCount);
            assert.equal(badgesIn(spreads).length, 2);
            assert.equal(pieces(spreads, 'note').map((n) => n.text).join(' ').replace(/\s+/g, ' ').trim(), journal.trim());
            fits(spreads, page);
          }
        }
      }
    }
  }
});

test('five photos and the rest of a day stay on one page', () => {
  const photos = ['a', 'b', 'c', 'd', 'e'];
  const activities = ['Hiking', 'Sunset', 'Photography'].map((activity) => ({ activity }));
  const d = day(2, { activities, weather: 'Sunny', trailsHiked: [trail(1)], journal: 'Sunset from the bridge. Worth the wait.' });
  const spreads = tripSpreads(trip({ photos, photoDays: photos.map(() => 2), days: [d] }), [], size);
  assert.equal(spreads.length, 1);
  assert.equal(photosIn(spreads).length, 5);
  fits(spreads);
});

test('a day too big for one page leaves neither page nearly empty', () => {
  const photos = Array.from({ length: 8 }, (_, i) => `p${i}`);
  const d = day(1, { journal: 'Short note.', trailsHiked: [trail(1)], wildlifeSightings: ['Elk', 'Moose', 'Fox', 'Owl'] });
  const spreads = tripSpreads(trip({ photos, photoDays: photos.map(() => 1), days: [d] }), [], size);
  assert.equal(days(spreads).length, 2);
  for (const s of days(spreads)) assert.ok(s.pieces.filter((p) => p.type === 'photo').length >= 3);
  fits(spreads);
});

test('a trip book ends with field notes: trails, places and badges', () => {
  const at = (viewpoint) => [{ activity: 'Sunset', viewpoint }];
  const t = trip({ days: [day(1, { trailsHiked: [trail(1)], activities: at('Canyon Junction') }), day(2, { trailsHiked: [trail(1), trail(2)], activities: at('Canyon Junction') })] });
  const spreads = tripSpreads(t, ['one'], size);
  assert.equal(spreads.at(-1).preset, 'field-notes');
  assert.deepEqual(rows(spreads).filter((r) => r.kind === 'trail').map((r) => r.trail.name), ['Trail 1', 'Trail 2']);
  assert.deepEqual(rows(spreads).filter((r) => r.kind === 'text').map((r) => r.text), ['Canyon Junction']);
  assert.deepEqual(badgesIn(spreads), ['one']);
  fits(spreads);
});

test('light days share a page, and full days keep their own', () => {
  const light = (n) => day(n, { activities: [{ activity: 'Hiking' }], journal: `Note ${n}.` });
  const spreads = tripSpreads(trip({ days: [light(1), light(2), light(3), light(4)] }), [], size);
  assert.ok(days(spreads).length < 4);
  assert.deepEqual(days(spreads).flatMap((s) => s.days), [1, 2, 3, 4]);
  const text = pieces(spreads, 'note').map((n) => n.text).join(' ').replace(/\s+/g, ' ');
  for (const n of [1, 2, 3, 4]) assert.ok(text.includes(`Day ${n}: Note ${n}.`));
  fits(spreads);

  const full = (n) => day(n, { trailsHiked: [trail(n)], activities: [{ activity: 'Hiking' }] });
  const photos = ['a', 'b', 'c', 'd'];
  const two = tripSpreads(trip({ photos, photoDays: [1, 1, 2, 2], days: [full(1), full(2)] }), [], size);
  assert.deepEqual(days(two).map((s) => s.days), [[1], [2]]);
});

test('long words are broken so no line is too long', () => {
  assert.ok(wrapNote('a'.repeat(100), 320).every((line) => textWidth(line) <= 320));
  assert.equal(wrapNote('a'.repeat(100), 320).join(''), 'a'.repeat(100));
});

test('the all-trips page takes a photo from each day and counts repeats', () => {
  const hiking = [{ activity: 'Hiking' }];
  const s = tripSummary(trip({
    photos: ['a', 'b', 'c', 'd', 'e'], photoDays: [1, 1, 1, 1, 2],
    days: [day(1, { activities: hiking }), day(2, { activities: hiking, journal: 'Windy.' })],
  }));
  assert.deepEqual(s.photos.map((p) => p.uri), ['a', 'e', 'b', 'c']);
  assert.deepEqual(s.patches, [{ kind: 'activity', name: 'Hiking', count: 2 }]);
  assert.equal(s.quote, 'Windy.');
  assert.equal(s.quoteDay, 2);
});

/** The picture inside a photo's card. */
const picture = (p) => ({ width: p.width - PHOTO_BORDER * 2, height: p.height - PHOTO_BORDER * 2 - captionHeight(p.photo, p.width) });

test('a busy day never squashes its photos', () => {
  const activities = ['Hiking', 'Photography', 'Scenic Drive'].map((activity) => ({ activity }));
  const busy = day(1, { activities, weather: 'Sunny', trailsHiked: [trail(1), trail(2)], journal: 'The chains were freezing and my legs are done. Worth every switchback.' });
  const quiet = day(2, { activities: [{ activity: 'Sunset' }], journal: 'Slow drive out through the tunnel.' });
  for (const page of [size, { width: 311, height: 329 }, { width: 329, height: 514 }]) {
    for (const shape of [1.5, 0.75, 0.46, 3]) {
      const photos = ['a', 'b', 'c'];
      const spreads = tripSpreads(trip({ photos, photoCaptions: ['one', '', 'three'], photoDays: [1, 1, 1], days: [busy, quiet] }), [], page, Object.fromEntries(photos.map((p) => [p, shape])));
      const shown = Math.min(2.2, Math.max(0.56, shape));
      for (const p of pieces(spreads, 'photo')) {
        const { width, height } = picture(p);
        assert.ok(Math.min(width, height) >= page.width * 0.19, `${Math.round(width)} by ${Math.round(height)} is too small`);
        assert.ok(width / height < shown * 1.4 && width / height > shown / 1.4, `a ${shape} photo is drawn ${Math.round(width)} by ${Math.round(height)}`);
      }
      fits(spreads, page);
    }
  }
});

test('a note carries on to another page only between sentences', () => {
  const sentence = (n) => `On day one we saw thing number ${n}, and it was worth the walk.`;
  const photos = Array.from({ length: 8 }, (_, i) => `p${i}`);
  for (const sentences of [1, 3, 8, 20]) {
    const journal = Array.from({ length: sentences }, (_, i) => sentence(i)).join(' ');
    const spreads = tripSpreads(trip({ photos, photoDays: photos.map(() => 1), days: [day(1, { journal })] }), [], size);
    const notes = pieces(spreads, 'note');
    assert.equal(notes.map((n) => n.text).join(' ').replace(/\s+/g, ' '), journal);
    for (const n of notes) assert.match(n.text, /walk\.$/);
    // A short one isn't parted at all.
    if (sentences === 1) assert.equal(notes.length, 1);
  }
});

test('a sentence that never ends still fits, losing nothing', () => {
  const journal = 'and then we drove on '.repeat(60).trim();
  const spreads = tripSpreads(trip({ photos: ['a'], photoDays: [1], days: [day(1, { journal })] }), [], { width: 311, height: 329 });
  assert.equal(pieces(spreads, 'note').map((n) => n.text).join(' ').replace(/\s+/g, ' '), journal);
  fits(spreads, { width: 311, height: 329 });
});

test('the painting and the stamp each go in a book once', () => {
  const spreads = tripSpreads(trip({ days: [1, 2, 3, 4, 5, 6].map((n) => day(n, { journal: 'We went a long way today and it was good. '.repeat(3), trailsHiked: [trail(n)] })) }), [], size);
  assert.equal(pieces(spreads, 'stamp').length, 1);
  assert.ok(spreads.filter((s) => s.painting).length <= 1);
});

test('a sighting typed by hand finds its patch, unless it could be two', () => {
  const inPark = ['American Bison', 'Elk', 'Gray Wolf', 'Black Bear', 'Grizzly Bear'];
  const listed = [...inPark, 'Moose', 'Gopher Snake', 'Roosevelt Elk'];
  const named = (typed) => listedName(typed, listed, inPark);
  assert.deepEqual(
    ['Elk', 'bison', '2 elk', 'wolves', 'baby black bear', 'moose', 'Bear', 'snake', 'Dave', ''].map(named),
    ['Elk', 'American Bison', 'Elk', 'Gray Wolf', 'Black Bear', 'Moose', undefined, undefined, undefined, undefined]
  );
});

test('an activity of their own keeps its name, and the field notes say what was seen', () => {
  const t = trip({ days: [day(1, { activities: [{ activity: 'Other', viewpoint: 'Horse ride' }, { activity: 'Sunset', viewpoint: 'The bridge' }], wildlifeSightings: ['Elk'], floraSightings: ['Yucca'] }), day(2, { wildlifeSightings: ['Elk'] })] });
  const spreads = tripSpreads(t, [], size);
  assert.ok(pieces(spreads, 'patch').some((p) => p.patch.label === 'Horse ride'));
  const notes = rows(spreads);
  assert.deepEqual(notes.filter((r) => r.kind === 'text').map((r) => r.text), ['The bridge', 'Horse ride']);
  assert.deepEqual(notes.flatMap((r) => r.patches ?? []).map((p) => p.name), ['Elk', 'Yucca']);
});

test('a quote ends with a sentence where it can', () => {
  assert.equal(excerpt('Rain at first. Then sun all afternoon. We stayed until dark.', 40), 'Rain at first. Then sun all afternoon.');
  assert.equal(excerpt('one two three four five six seven', 15), 'one two three\u2026');
});

test('drawings suit what was seen', () => {
  const art = (name) => doodleFor({ kind: 'animal', name });
  assert.deepEqual(['Gray Wolf', 'Western Rattlesnake', 'Belted Kingfisher', 'Gray Whale'].map(art), ['tracks', undefined, 'feathers', 'waves']);
});
