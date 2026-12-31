// Pure rules for move-logs.mjs: where each logged hike moves. No I/O.
// The matching mirrors match-logs.py (and `words` in hikes_common.py); keep them in step.

const FILLER = new Set(['the', 'a', 'to', 'and', 'of', 'trail', 'trails', 'hike', 'hiking', 'walk', 'loop', 'path']);

export function words(s) {
  const ascii = s.normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase().replace(/'/g, '');
  return new Set((ascii.match(/[a-z0-9]+/g) ?? []).filter((w) => !FILLER.has(w)));
}

/** New ids carry this prefix, so a row that has one has already been moved. */
export const isMoved = (trailId) => !!trailId && trailId.startsWith('nps-');

/** The length or the climb a log was made against has changed too much to overwrite what was logged. */
export const farApart = (newMiles, oldMiles) => {
  const gap = Math.abs(newMiles - oldMiles);
  return gap > 0.5 || gap > 0.25 * oldMiles;
};

/**
 * kind: own (typed by the hiker), sure, decided, typed (user's call), check (needs a person), none.
 * `trails` are the new trails of the log's park; `old` is the old listed trail, if it still exists.
 */
export function matchLog(log, old, trails, decided) {
  if (!log.trail_id) return { kind: 'own' };
  const oldName = old?.name || log.name;
  const key = `${log.park_id}|${oldName}`;
  if (Object.hasOwn(decided, key)) {
    if (decided[key] === null) return { kind: 'typed' };
    const to = trails.find((t) => t.name === decided[key]);
    if (!to) throw new Error(`No trail called ${decided[key]} for ${key}`);
    return { kind: 'decided', to };
  }
  const oldWords = words(oldName);
  const miles = Number(old?.miles || log.miles || 0);
  const near = (t) => !miles || Math.abs(t.miles - miles) <= Math.max(0.5, miles * 0.25);
  const scored = [];
  for (const t of trails) {
    const newWords = words(t.name);
    const both = [...oldWords].filter((w) => newWords.has(w)).length;
    const either = oldWords.size + newWords.size - both;
    const shared = either ? both / either : 0;
    if (shared) scored.push({ score: shared + (near(t) ? 0.5 : 0), shared, near: near(t), t });
  }
  scored.sort((a, b) => b.score - a.score);
  if (!scored.length) return { kind: 'none' };
  const exact = scored.filter((s) => s.shared === 1);
  if (exact.length === 1 && exact[0].near) return { kind: 'sure', to: exact[0].t };
  const [best] = scored;
  if (best.shared >= 0.5 || (best.shared >= 0.34 && best.near)) return { kind: 'check', to: best.t };
  return { kind: 'none' };
}

/** The columns to change on a row that moves to `to`. */
export function movedFields(log, old, to) {
  const fields = { trail_id: to.id, name: to.name };
  // A "marked hiked" row carries no figures, and must not start adding miles.
  if (!log.trip_id) return fields;
  if (log.edited === true) return fields;
  const oldMiles = Number(old?.miles || log.miles || 0);
  if (farApart(to.miles, oldMiles)) return { ...fields, edited: true };
  return { ...fields, miles: to.miles, elevation_gain_ft: to.elevationGainFt };
}

const byAge = (a, b) =>
  String(a.completed_at ?? '').localeCompare(String(b.completed_at ?? '')) || String(a.id).localeCompare(String(b.id));

const ownEntry = { trail_id: null, edited: null };

/**
 * rows: user_trail_completions. oldTrails: old `trails` rows. newTrails: app-trails.json.
 * Returns one step per row: { row, kind, action: 'move'|'unlink'|'delete'|'keep', fields?, to?, note? }.
 * Running it again on the result changes nothing.
 */
export function planMoves(rows, oldTrails, newTrails, decided) {
  const oldById = new Map(oldTrails.map((t) => [t.id, t]));
  const byPark = new Map();
  for (const t of newTrails) byPark.set(t.parkId, [...(byPark.get(t.parkId) ?? []), t]);

  // One new trail appears once per trip day, and once per person as a "marked hiked" row.
  const slot = (row, trailId) =>
    row.trip_id ? `${row.trip_id}|${row.day_number ?? ''}|${trailId}` : `mark|${row.user_id}|${trailId}`;
  const taken = new Set(rows.filter((r) => isMoved(r.trail_id)).map((r) => slot(r, r.trail_id)));

  return [...rows].sort(byAge).map((row) => {
    if (isMoved(row.trail_id)) return { row, kind: 'moved', action: 'keep' };
    const old = oldById.get(row.trail_id);
    const { kind, to } = matchLog(row, old, byPark.get(row.park_id) ?? [], decided);
    if (kind === 'own' || kind === 'check') return { row, kind, to, action: 'keep' };
    if (!to) {
      // Unlinking a mark would leave a row nothing can show, so it keeps its old id.
      if (!row.trip_id) return { row, kind, action: 'keep', note: 'mark-without-new-trail' };
      return { row, kind, action: 'unlink', fields: ownEntry };
    }
    if (taken.has(slot(row, to.id))) {
      if (!row.trip_id) return { row, kind, to, action: 'delete', note: 'duplicate-mark' };
      // Keeps this entry's miles on the trip without two entries sharing one trail.
      return { row, kind, to, action: 'unlink', fields: ownEntry, note: 'same-day-duplicate' };
    }
    taken.add(slot(row, to.id));
    return { row, kind, to, action: 'move', fields: movedFields(row, old, to) };
  });
}

const sum = (rows, column) => rows.reduce((acc, r) => acc + Number(r[column]), 0);
const same = (a, b) => Math.abs(a - b) < 0.01;

/**
 * Trip totals to rewrite. The app stores the sum of a trip's trail rows, so a total is only rewritten
 * when it was that sum before the move; anything else is left alone and listed as `unexplained`.
 */
export function planTripTotals(trips, steps) {
  const changes = [];
  const unexplained = [];
  const byTrip = new Map();
  for (const step of steps) {
    if (step.row.trip_id) byTrip.set(step.row.trip_id, [...(byTrip.get(step.row.trip_id) ?? []), step]);
  }
  for (const trip of trips) {
    const own = byTrip.get(trip.id);
    if (!own) continue;
    const before = own.map((s) => s.row);
    const after = own.map((s) => ({ ...s.row, ...s.fields }));
    const fields = {};
    for (const [total, column] of [['miles_hiked', 'miles'], ['elevation_gain_ft', 'elevation_gain_ft']]) {
      const next = sum(after, column);
      if (same(sum(before, column), next) || trip[total] === null) continue;
      if (same(Number(trip[total]), next)) continue;
      if (same(Number(trip[total]), sum(before, column))) fields[total] = next;
      else unexplained.push({ trip, total });
    }
    if (Object.keys(fields).length) changes.push({ trip, fields });
  }
  return { changes, unexplained };
}
