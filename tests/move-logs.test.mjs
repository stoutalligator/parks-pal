import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchLog, movedFields, planMoves, planTripTotals } from '../scripts/nps-trails/move-logs-core.mjs';

const oldTrails = [
  { id: 'p-fern', name: 'Fern Lake Trail', miles: 3, elevation_gain_ft: 400 },
  { id: 'p-fern-b', name: 'Fern Lake Overlook', miles: 3, elevation_gain_ft: 400 },
  { id: 'p-ridge', name: 'Long Ridge', miles: 2, elevation_gain_ft: 100 },
  { id: 'p-gone', name: 'Vanished Gulch', miles: 1, elevation_gain_ft: 10 },
];
const newTrails = [
  { id: 'nps-p-fern', parkId: 'p', name: 'Fern Lake', miles: 3.2, elevationGainFt: 450 },
  { id: 'nps-p-ridge', parkId: 'p', name: 'Long Ridge Loop', miles: 6, elevationGainFt: 900 },
];
const decided = { 'p|Fern Lake Overlook': 'Fern Lake' };

let n = 0;
const row = (trail_id, extra = {}) => ({
  id: `r${String(++n).padStart(3, '0')}`, user_id: 'u1', trip_id: 't1', day_number: 1, park_id: 'p',
  trail_id, name: oldTrails.find((t) => t.id === trail_id)?.name ?? 'Typed', miles: 3, elevation_gain_ft: 400,
  edited: false, completed_at: '2026-01-01', ...extra,
});
const plan = (rows) => planMoves(rows, oldTrails, newTrails, decided);
const applied = (steps) => steps.filter((s) => s.action !== 'delete').map((s) => ({ ...s.row, ...s.fields }));

test('matching: sure, decided, none and typed by the hiker', () => {
  const match = (id) => matchLog(row(id), oldTrails.find((t) => t.id === id), newTrails, decided).kind;
  assert.equal(match('p-fern'), 'sure');
  assert.equal(match('p-fern-b'), 'decided');
  assert.equal(match('p-gone'), 'none');
  assert.equal(match(null), 'own');
  assert.equal(matchLog(row('p-gone'), oldTrails[3], newTrails, { 'p|Vanished Gulch': null }).kind, 'typed');
});

test('figures: new ones unless the length moved a lot or the hiker edited them', () => {
  const [fern, , ridge] = oldTrails;
  assert.deepEqual(movedFields(row('p-fern'), fern, newTrails[0]), { trail_id: 'nps-p-fern', name: 'Fern Lake', miles: 3.2, elevation_gain_ft: 450 });
  assert.deepEqual(movedFields(row('p-ridge'), ridge, newTrails[1]), { trail_id: 'nps-p-ridge', name: 'Long Ridge Loop', edited: true });
  assert.deepEqual(movedFields(row('p-fern', { edited: true }), fern, newTrails[0]), { trail_id: 'nps-p-fern', name: 'Fern Lake' });
  assert.deepEqual(movedFields(row('p-fern', { trip_id: null, miles: 0 }), fern, newTrails[0]), { trail_id: 'nps-p-fern', name: 'Fern Lake' });
});

test('unmatched hikes become own entries, but a mark keeps its old id', () => {
  const [trip, mark] = plan([row('p-gone'), row('p-gone', { trip_id: null, miles: 0 })]);
  assert.equal(trip.action, 'unlink');
  assert.equal(trip.fields.trail_id, null);
  assert.equal(mark.action, 'keep');
});

test('two old trails on one new trail', () => {
  const mark = { trip_id: null, day_number: null, miles: 0, elevation_gain_ft: 0 };
  const steps = plan([
    row('p-fern', mark),
    row('p-fern-b', mark),
    row('p-fern', { ...mark, user_id: 'u2' }),
    row('p-fern'),
    row('p-fern-b'),
    row('p-fern-b', { day_number: 2 }),
  ]);
  assert.deepEqual(steps.map((s) => s.action), ['move', 'delete', 'move', 'move', 'unlink', 'move']);
});

test('a second run changes nothing', () => {
  const rows = [row('p-fern'), row('p-fern-b'), row('p-gone'), row('p-ridge'), row(null), row('p-gone', { trip_id: null, miles: 0 })];
  const again = plan(applied(plan(rows)));
  assert.ok(again.every((s) => s.action === 'keep'));
});

test('trip totals follow the hikes, and unexplained ones are left alone', () => {
  const rows = [row('p-fern'), row('p-ridge', { miles: 2, elevation_gain_ft: 100 })];
  const steps = plan(rows);
  const trip = { id: 't1', miles_hiked: 5, elevation_gain_ft: 500 };
  assert.deepEqual(planTripTotals([trip], steps).changes[0].fields, { miles_hiked: 3.2 + 2, elevation_gain_ft: 550 });
  const odd = planTripTotals([{ id: 't1', miles_hiked: 99, elevation_gain_ft: null }], steps);
  assert.equal(odd.changes.length, 0);
  assert.equal(odd.unexplained.length, 1);
  // Totals written but hikes not yet: nothing left to rewrite.
  const half = { id: 't1', miles_hiked: 3.2 + 2, elevation_gain_ft: 550 };
  assert.deepEqual(planTripTotals([half], steps), { changes: [], unexplained: [] });
});
