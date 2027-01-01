import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (file, swap = (js) => js) => {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
  return `data:text/javascript;base64,${Buffer.from(swap(js)).toString('base64')}`;
};
const tripRules = load('src/data/tripRules.ts');
const { BADGE_PROGRESS, badgeTrip, isBird } = await import(load('src/data/badgeRules.ts', (js) => js.replace("'./tripRules'", `'${tripRules}'`)));

const trip = (extra) => ({ id: 't', parkId: 'zion', startDate: '2026-06-01', endDate: '2026-06-01', activities: [], notes: '', photos: [], ...extra });
const ctx = (extra) => ({ parks: [], trips: [], completedTrailIds: [], spottedAnimalIds: [], mapSecrets: [], animals: [], plants: [], hikes: [], ...extra });
const count = (id, extra) => BADGE_PROGRESS[id](ctx(extra));
const day = (dayNumber, activities, extra) => ({ dayNumber, date: '', activities: activities.map((activity) => ({ activity })), trailsHiked: [], wildlifeSightings: [], ...extra });

test('every badge has a rule, art and a database row', () => {
  const ids = [...fs.readFileSync(path.join(root, 'src/data/badges.ts'), 'utf8').matchAll(/\{ id: '([^']+)'/g)].map((m) => m[1]);
  assert.equal(ids.length, 64);
  const art = fs.readFileSync(path.join(root, 'src/data/badgeImages.ts'), 'utf8');
  const sql = fs.readFileSync(path.join(root, 'supabase/migrations/2027-01-01-new-badges.sql'), 'utf8');
  for (const id of ids) {
    assert.ok(BADGE_PROGRESS[id], `rule for ${id}`);
    assert.ok(art.includes(`badge-${id}-locked-dark.webp`), `art for ${id}`);
  }
  for (const id of ids.slice(-20)) assert.ok(sql.includes(`('${id}',`), `row for ${id}`);
});

test('California Dreaming asks for as many parks as California has', () => {
  const parks = fs.readFileSync(path.join(root, 'src/data/parks.ts'), 'utf8').match(/state: '[^']*California[^']*'/g);
  assert.equal(parks.length, 9);
});

test('birds are told from animals that borrow their names', () => {
  for (const name of ['Bald Eagle', 'White Tern', "Clark's Nutcracker", 'Mallard', 'Acorn Woodpecker']) assert.ok(isBird(name), name);
  for (const name of ['Spotted Eagle Ray', 'Eastern Box Turtle', 'Swift Fox', 'Tarantula Hawk Wasp', 'Gray Bat']) assert.ok(!isBird(name), name);
});

test('Early Bird needs all three on the same day', () => {
  const split = trip({ endDate: '2026-06-02', days: [day(1, ['Sunrise', 'Hiking']), day(2, ['Wildlife'])] });
  const together = trip({ days: [day(1, ['Sunrise', 'Hiking', 'Wildlife'])] });
  assert.equal(count('early-bird', { trips: [split] }), 0);
  assert.equal(count('early-bird', { trips: [together] }), 1);
});

test('a New Year hike counts on the day it was walked', () => {
  const over = trip({ startDate: '2026-12-31', endDate: '2027-01-01', days: [day(1, []), day(2, ['Hiking'])] });
  assert.equal(count('new-years-hiker', { trips: [over] }), 1);
  assert.equal(count('new-years-hiker', { trips: [trip({ startDate: '2026-12-31', endDate: '2026-12-31', activities: ['Hiking'] })] }), 0);
});

test('rain on a day without a hike does not count', () => {
  const dry = trip({ weather: 'Rainy', activities: ['Hiking'], days: [day(1, ['Hiking']), day(2, [], { weather: 'Rainy' })] });
  assert.equal(count('rain-or-shine', { trips: [dry] }), 0);
  assert.equal(count('rain-or-shine', { trips: [trip({ weather: 'Rainy', activities: ['Hiking'] })] }), 1);
});

test('seasons, long trips and repeat visits', () => {
  const trips = ['2026-01-05', '2026-04-05', '2026-07-05', '2026-10-05'].map((startDate) => trip({ startDate, endDate: startDate }));
  assert.equal(count('four-seasons', { trips }), 4);
  assert.equal(count('old-friend', { trips }), 4);
  assert.equal(count('long-weekend', { trips }), 0);
  assert.equal(count('long-weekend', { trips: [trip({ endDate: '2026-06-03' })] }), 1);
});

test('one trail logged twice is one trail', () => {
  const hikes = [{ park_id: 'zion', name: 'Angels Landing' }, { park_id: 'zion', name: 'angels landing ' }];
  assert.equal(count('trail-collector', { hikes }), 1);
});

test('a sighting badge belongs to the trip it was seen on', () => {
  const trips = [trip({ id: 'first', startDate: '2025-01-01' }), trip({ id: 'moose', startDate: '2026-01-01' })];
  const animals = [{ animal_id: null, trip_id: 'moose', park_id: 'zion', name: 'Moose' }];
  assert.equal(badgeTrip('moose-on-the-loose', 1, { parks: [], trips, trails: [], animals, mapSecrets: [] }), 'moose');
});
