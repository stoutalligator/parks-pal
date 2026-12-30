import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// badgeRules.ts imports only types and tripRules.ts, so both can be transpiled and loaded directly.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (file, swap = (js) => js) => {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
  return `data:text/javascript;base64,${Buffer.from(swap(js)).toString('base64')}`;
};
const rules = load('src/data/tripRules.ts');
const { badgeTrip } = await import(load('src/data/badgeRules.ts', (js) => js.replace("'./tripRules'", `'${rules}'`)));

const trip = (id, parkId, startDate) => ({ id, parkId, startDate, endDate: startDate, activities: [], notes: '', photos: [] });
const park = (id, status = 'visited') => ({ id, status });
const data = (extra) => ({ parks: [], trips: [], trails: [], animals: [], mapSecrets: [], ...extra });

test('a badge belongs to the first trip, by date, that met it', () => {
  const trips = [trip('later', 'zion', '2026-02-01'), trip('first', 'acadia', '2025-02-01')];
  assert.equal(badgeTrip('first-park', 1, data({ trips, parks: [park('zion'), park('acadia')] })), 'first');
});

test('a badge earned by hand has no trip', () => {
  const trips = [trip('t', 'zion', '2026-02-01')];
  assert.equal(badgeTrip('first-park', 1, data({ trips, parks: [park('zion'), park('arches')] })), undefined);
});

test('the trip that tips it over gets it, counting parks marked by hand', () => {
  const parks = ['a', 'b', 'c', 'd', 'e'].map((id) => park(id));
  const trips = [trip('one', 'd', '2025-01-01'), trip('two', 'e', '2026-01-01')];
  assert.equal(badgeTrip('parks-5', 5, data({ parks, trips })), 'two');
});
