import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'src/data/goalProgress.ts'), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { goalProgress } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);

const park = (id, region, visited) => ({ id, region, status: visited ? 'visited' : 'notVisited' });
const trip = (parkId, startDate, tripType = 'logged') => ({ parkId, startDate, tripType });
const parks = [park('a', 'Pacific', true), park('b', 'Pacific', false), park('c', 'Pacific', false), park('d', 'SouthCentral', true), park('e', 'SouthCentral', false)];
const trips = [trip('a', '2026-05-01'), trip('a', '2026-06-01'), trip('d', '2025-05-01'), trip('b', '2026-07-01', 'planned')];

test('this year counts each park once and skips planned trips', () => {
  assert.deepEqual(goalProgress('Visit 5 parks this year', parks, trips, 2026), { value: 1, total: 5, label: 'parks this year' });
});

test('a region goal shows the furthest-along region', () => {
  assert.deepEqual(goalProgress('Complete one region', parks, trips, 2026), { value: 1, total: 2, label: 'South Central parks' });
});

test('tracking past trips has no total', () => {
  assert.deepEqual(goalProgress('Track past trips', parks, trips, 2026), { value: 3, label: 'trips logged' });
});

test('no goal, or nothing visited for a region, counts every park', () => {
  assert.deepEqual(goalProgress(undefined, parks, trips, 2026), { value: 2, total: 5, label: 'parks' });
  const none = parks.map((p) => ({ ...p, status: 'notVisited' }));
  assert.deepEqual(goalProgress('Complete one region', none, [], 2026), { value: 0, total: 5, label: 'parks' });
});
