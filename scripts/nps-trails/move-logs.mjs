#!/usr/bin/env node
// Moves logged hikes from the old `trails` ids to the park_trails ids. Only run with --apply once the
// new app version is released: released versions key their checkmarks on the old ids.
//   node --env-file=.env scripts/nps-trails/move-logs.mjs            dry run, reads only
//   node --env-file=.env scripts/nps-trails/move-logs.mjs --apply    backs up, then writes
// The backup goes to ~/park-pal-backups (it holds user data, so never inside the repo).
// Safe to run again, e.g. to pick up hikes logged from an old version after the first run.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { createClient } from '@supabase/supabase-js';
import { farApart, planMoves, planTripTotals } from './move-logs-core.mjs';

const apply = process.argv.includes('--apply');
const url = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. See .env.example.');
const supabase = createClient(url, key, { auth: { persistSession: false }, realtime: { transport: WebSocket } });

const read = (file) => JSON.parse(fs.readFileSync(new URL(file, import.meta.url), 'utf8'));
const newTrails = read('./app-trails.json');
const decided = read('./log-decisions.json').moveTo;

async function fetchAll(table, columns) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select(columns).order('id').range(from, from + 999);
    if (error) throw new Error(`Reading ${table} failed: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

const [rows, oldTrails, trips, loaded] = await Promise.all([
  fetchAll('user_trail_completions', '*'),
  fetchAll('trails', 'id, name, miles, elevation_gain_ft'),
  fetchAll('trips', '*'),
  fetchAll('park_trails', 'id'),
]);

const steps = planMoves(rows, oldTrails, newTrails, decided);
const { changes: tripChanges, unexplained } = planTripTotals(trips, steps);
const writes = steps.filter((s) => s.action !== 'keep');

const count = (list, label) => {
  const counts = new Map();
  for (const item of list) counts.set(label(item), (counts.get(label(item)) ?? 0) + 1);
  return [...counts].sort(([a], [b]) => a.localeCompare(b));
};
const print = (title, list, label) => {
  console.log(`\n## ${title}: ${list.length}`);
  for (const [text, n] of count(list, label)) console.log(`${text} x${n}`);
};
// Names of hikes typed in by hikers can say anything, so only listed trail names are printed.
const oldById = new Map(oldTrails.map((t) => [t.id, t]));
const listed = (s) => `${s.row.park_id}: ${oldById.get(s.row.trail_id)?.name ?? '(old id not listed)'}`;
const marks = (list) => list.filter((s) => !s.row.trip_id).length;
const moves = steps.filter((s) => s.action === 'move');
const keptFigures = moves.filter((s) => s.fields.edited === true);
const newFigures = moves.filter((s) => s.fields.miles !== undefined);
const changedFigures = newFigures.filter(
  (s) => Number(s.row.miles) !== s.fields.miles || s.row.elevation_gain_ft !== s.fields.elevation_gain_ft
);

console.log(`${apply ? 'APPLY' : 'Dry run'}: ${rows.length} logged hikes by ${new Set(rows.map((r) => r.user_id)).size} accounts`);
console.log('By match:', Object.fromEntries(count(steps, (s) => s.kind)));
print('move to a new trail', moves, (s) => `${listed(s)} -> ${s.to.name}${s.fields.edited ? ' [keep logged figures]' : ''}`);
console.log(`  marked-hiked rows among them: ${marks(moves)}`);
console.log(`  take the new figures: ${newFigures.length} (${changedFigures.length} actually change)`);
console.log(`  keep logged figures, newly marked edited: ${keptFigures.length}`);
console.log(`  already hand-edited, figures kept: ${moves.filter((s) => s.row.trip_id && s.row.edited === true).length}`);
print("become the hiker's own entry", steps.filter((s) => s.action === 'unlink'), (s) => `${listed(s)}${s.note ? ` [${s.note}]` : ''}`);
print('duplicate marked-hiked rows to delete', steps.filter((s) => s.action === 'delete'), listed);
print('left on an old id, needs a decision', steps.filter((s) => s.kind === 'check' || s.note === 'mark-without-new-trail'), (s) => `${listed(s)}${s.to ? ` -> maybe ${s.to.name}` : ''}`);
console.log(`\nalready typed in (untouched): ${steps.filter((s) => s.kind === 'own').length}`);
console.log(`already moved (untouched): ${steps.filter((s) => s.kind === 'moved').length}`);

const unsure = newFigures.filter((s) => {
  const old = oldById.get(s.row.trail_id);
  return s.row.edited == null && old && (farApart(Number(s.row.miles), Number(old.miles)) || Number(s.row.miles) !== Number(old.miles) || s.row.elevation_gain_ft !== old.elevation_gain_ft);
});
print('WARNING edit status unknown and figures differ from the old listing, would be overwritten', unsure, listed);

console.log(`\ntrip totals to recompute: ${tripChanges.length}`);
console.log(`trip totals that match no sum of their hikes (left alone): ${unexplained.length}`);

const inDb = new Set(loaded.map((t) => t.id));
const missing = new Set(moves.filter((s) => !inDb.has(s.to.id)).map((s) => s.to.id));
console.log(`new trails needed but not loaded in park_trails: ${missing.size}${missing.size ? ` (${[...missing].join(', ')})` : ''}`);

if (!apply) {
  console.log('\nNothing was written.');
} else if (missing.size) {
  throw new Error('Load park_trails (load.mjs) before applying. Nothing was written.');
} else if (writes.length || tripChanges.length) {
  const dir = path.join(os.homedir(), 'park-pal-backups');
  const repo = fileURLToPath(new URL('../../', import.meta.url));
  if (!path.relative(repo, dir).startsWith('..') && !path.isAbsolute(path.relative(repo, dir))) {
    throw new Error('The backup folder is inside the repo. Nothing was written.');
  }
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `move-logs-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(
    file,
    JSON.stringify({ user_trail_completions: writes.map((s) => s.row), trips: tripChanges.map((c) => c.trip) }, null, 1),
    { flag: 'wx' }
  );
  console.log(`\nBackup: ${file}`);

  // Trips first: if this stops partway, a rerun sees those totals already right and finishes the hikes.
  for (const { trip, fields } of tripChanges) {
    const { error } = await supabase.from('trips').update(fields).eq('id', trip.id);
    if (error) throw new Error(`Updating a trip failed: ${error.message}`);
  }
  let done = 0;
  for (const { row, action, fields } of writes) {
    const table = supabase.from('user_trail_completions');
    const query = action === 'delete' ? table.delete() : table.update(fields);
    // Matching the old id too leaves alone a row that changed since it was read.
    const { data, error } = await query.eq('id', row.id).eq('trail_id', row.trail_id).select('id');
    if (error) throw new Error(`Writing a hike failed after ${done}: ${error.message}`);
    done += data.length;
  }
  console.log(`Wrote ${done} of ${writes.length} hikes and ${tripChanges.length} trip totals.`);
} else {
  console.log('\nNothing to do.');
}
