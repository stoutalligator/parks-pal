import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// tripRules.ts only imports types, so it can be transpiled and loaded directly.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'src/data/tripRules.ts'), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { photoLimit, tripRating, storedRating, placeOnDayOne, gatherNotes, spreadNote, toWholeTrip, toDayByDay, isWholeTrip } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);

const day = (dayNumber, extra = {}) => ({ dayNumber, ...extra });

test('photos: 3 for a whole trip, 3 or one per day when day by day', () => {
  assert.equal(photoLimit(7, false), 3);
  assert.equal(photoLimit(2, true), 3);
  assert.equal(photoLimit(7, true), 7);
  assert.equal(photoLimit(90, true), 60);
});

test('rating: the average of rated days, else the trip rating', () => {
  const trip = { rating: 2, days: [day(1, { rating: 5 }), day(2, { rating: 4 }), day(3)] };
  assert.equal(tripRating(trip), 4.5);
  assert.equal(storedRating(trip), 5);
  assert.equal(tripRating({ rating: 3, days: [day(1)] }), 3);
  assert.equal(tripRating({ days: [] }), undefined);
});

test('day by day: a note or photos left on the trip move to day 1, once', () => {
  const placed = placeOnDayOne({ notes: 'Saw elk', photoDays: [null, 2, 0], days: [day(0), day(2)] });
  assert.equal(placed.notes, '');
  assert.deepEqual(placed.photoDays, [1, 2, 1]);
  assert.equal(placed.days.find((d) => d.dayNumber === 1).journal, 'Saw elk');
  const both = placeOnDayOne({ notes: 'Great week', days: [day(1, { journal: 'Day one' })] });
  assert.equal(both.days[0].journal, 'Great week\nDay one');
  assert.equal(placeOnDayOne(placed), placed);
  const wholeOnly = { notes: 'Great week', photoDays: [null], days: [day(0)] };
  assert.equal(placeOnDayOne(wholeOnly), wholeOnly);
});

const logged = (extra = {}) => ({ activities: [], trails: [], wildlife: [], flora: [], ...extra });

test('switching the form moves everything to one side, counting a repeat once', () => {
  const days = {
    1: logged({ wildlife: ['Elk'], activities: [{ activity: 'Scenic Drive', viewpoint: 'North' }], journal: 'One' }),
    2: logged({ wildlife: ['Elk', 'Bear'], activities: [{ activity: 'Scenic Drive', viewpoint: 'South' }] }),
    3: logged({ flora: ['Past the end date'] }),
  };
  const whole = toWholeTrip('', 0, days, 2);
  assert.deepEqual(Object.keys(whole.days), ['0']);
  assert.deepEqual(whole.days[0].wildlife, ['Elk', 'Bear']);
  assert.equal(whole.days[0].activities[0].viewpoint, 'North, South');
  assert.deepEqual(whole.days[0].flora, []);
  assert.equal(whole.notes, 'One');

  const back = toDayByDay(whole.notes, 4, whole.days, logged);
  assert.equal(back[0], undefined);
  assert.equal(back[1].journal, 'One');
  assert.equal(back[1].rating, 4);
  assert.deepEqual(back[1].wildlife, ['Elk', 'Bear']);
});

test('a whole trip has nothing on any day', () => {
  assert.equal(isWholeTrip({ notes: '', photos: [], days: [day(0)] }), true);
  assert.equal(isWholeTrip({ notes: 'Fun', photos: [] }), true);
  assert.equal(isWholeTrip({ notes: '', photos: [], days: [day(2)] }), false);
  assert.equal(isWholeTrip({ notes: '', photos: [] }), false);
});

test('field notes sit on the days or on the whole trip, never both', () => {
  const whole = gatherNotes('', 0, { 2: { journal: 'Two', rating: 4 }, 1: { journal: 'One', rating: 5 } });
  assert.equal(whole.notes, 'One\nTwo');
  assert.equal(whole.rating, 5);
  assert.ok(Object.values(whole.days).every((d) => !d.journal && !d.rating));
  const days = spreadNote(whole.notes, whole.days, () => ({}));
  assert.equal(days[1].journal, 'One\nTwo');
  const long = spreadNote('x'.repeat(2500), {}, () => ({}));
  assert.equal(long[1].journal.length + long[2].journal.length, 2500);
});
