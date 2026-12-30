// Checks every trail's figures against its drawn line. Read-only apart from the report.
// Run from the repo root:  node scripts/trail-maps/check.js [pipeline run folder]
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const ts = require(root + '/node_modules/typescript');

function load(file) {
  const js = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), { compilerOptions: { module: 1, target: 7 } }).outputText;
  const m = { exports: {} };
  new Function('module', 'exports', 'require', js)(m, m.exports, () => ({}));
  return m.exports;
}

const trails = new Map();
(function walk(v) {
  if (Array.isArray(v)) v.forEach(walk);
  else if (v && typeof v === 'object') {
    if (v.id && v.miles !== undefined) trails.set(v.id, v);
    else Object.values(v).forEach(walk);
  }
})(load('src/data/trails.ts'));
const { TRAIL_ROUTES } = load('src/data/trailRoutes.ts');

const run = process.argv[2];
const built = {};
function gapOf(t) {
  if (!run) return 0;
  const park = t.parkId.replace(/-/g, '_');
  if (!(park in built)) {
    const file = [park, t.parkId].map((p) => path.join(run, p, 'data.json')).find((f) => fs.existsSync(f));
    built[park] = file ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  }
  return built[park][t.id.slice(t.parkId.length + 1)]?.gap ?? 0;
}

const rows = [...trails.values()].map((t) => {
  const route = TRAIL_ROUTES[t.id];
  const profile = route?.profile ?? [];
  const line = profile.length ? profile[profile.length - 1].mile : null;
  const climb = profile.length
    ? profile.reduce((up, p, i) => up + (i ? Math.max(0, p.elevationFt - profile[i - 1].elevationFt) : 0), 0)
    : null;
  const reasons = [];
  if (t.milesSource === 'original') reasons.push('miles unsourced');
  if (t.climbSource === 'original') reasons.push('climb unsourced');
  if (line === null) reasons.push('no line');
  else {
    const off = (line - t.miles) / t.miles;
    // Within 0.15 mi counts as rounding between a published figure and the measured line.
    if (Math.abs(off) > 0.1 && Math.abs(line - t.miles) > 0.15) reasons.push(`line ${off > 0 ? 'long' : 'short'} ${Math.round(Math.abs(off) * 100)}%`);
    const diff = climb - t.elevationGainFt;
    if (Math.abs(diff) > 100 && Math.abs(diff) > 0.25 * t.elevationGainFt) reasons.push(`climb differs ${Math.round(diff)} ft`);
    if (gapOf(t) > 0.15) reasons.push(`long straight stretch ${gapOf(t)} mi`);
  }
  return {
    id: t.id, park: t.parkId, name: t.name, type: route?.type ?? '',
    miles: t.miles, milesSource: t.milesSource, lineMiles: line === null ? '' : +line.toFixed(2),
    climbFt: t.elevationGainFt, climbSource: t.climbSource, lineClimbFt: climb === null ? '' : Math.round(climb),
    status: !reasons.length ? 'pass' : line === null ? 'no line' : 'review',
    reasons: reasons.join('; '),
  };
});

const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v);
const keys = Object.keys(rows[0]);
fs.writeFileSync(path.join(root, 'docs/trail-check.csv'), [keys.join(','), ...rows.map((r) => keys.map((k) => cell(r[k])).join(','))].join('\n') + '\n');

const count = (f) => rows.filter(f).length;
console.log(`${rows.length} trails: ${count((r) => r.status === 'pass')} pass, ${count((r) => r.status === 'review')} review, ${count((r) => r.status === 'no line')} no line`);
for (const [label, re] of [['miles unsourced', /miles unsourced/], ['climb unsourced', /climb unsourced/], ['line length off', /line (long|short)/], ['climb differs', /climb differs/], ['straight stretch over 0.15 mi', /straight stretch/]]) {
  console.log(`  ${label}: ${count((r) => re.test(r.reasons))}`);
}
