import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'src/data/badgeRules.ts'), 'utf8');
const load = (code) => {
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
  return `data:text/javascript;base64,${Buffer.from(js).toString('base64')}`;
};
const rules = load(fs.readFileSync(path.join(root, 'src/data/tripRules.ts'), 'utf8'));
const { BADGE_PROGRESS } = await import(load(source.replace("'./tripRules'", `'${rules}'`)));

const progress = (badge, ...completedTrailIds) => BADGE_PROGRESS[badge]({ completedTrailIds });

// The measured trail set is built locally and not committed.
const file = path.join(root, 'scripts/nps-trails/app-trails.json');
const skip = fs.existsSync(file) ? false : 'app-trails.json is not here';

test('every new trail id in the badge rules exists', { skip }, () => {
  const known = new Set(JSON.parse(fs.readFileSync(file, 'utf8')).map((t) => t.id));
  const referenced = [...source.matchAll(/'(nps-[a-z0-9-]+)'/g)].map((m) => m[1]);
  assert.ok(referenced.length);
  assert.deepEqual(referenced.filter((id) => !known.has(id)), []);
});

test('district and rim badges count every trail in their areas', { skip }, () => {
  const trails = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const t of trails.filter((t) => t.parkId === 'canyonlands'))
    assert.equal(progress('canyonlands-needles', t.id), t.area === 'Needles' ? 1 : 0, t.id);
  for (const t of trails.filter((t) => t.parkId === 'grand-canyon'))
    assert.equal(progress('grand-canyon-both-rims', t.id), 1, t.id);
  const north = trails.filter((t) => t.parkId === 'grand-canyon' && t.area === 'North Rim');
  for (const t of trails.filter((t) => t.parkId === 'grand-canyon'))
    assert.equal(progress('grand-canyon-both-rims', north[0].id, t.id), t.area === 'North Rim' ? 1 : 2, t.id);
});

test('old and new trail ids both earn a badge', () => {
  for (const [badge, id] of [
    ['half-dome', 'yosemite-half-dome'],
    ['near-death', 'zion-angels-landing'],
    ['delicate-arch', 'arches-delicate-arch'],
    ['hoodoo-queen', 'bryce-canyon-queens-garden'],
  ]) {
    assert.equal(progress(badge, id), 1, id);
    assert.equal(progress(badge, `nps-${id}`), 1, `nps-${id}`);
  }
  assert.equal(progress('grand-canyon-both-rims', 'grand-canyon-bright-angel', 'nps-grand-canyon-cape-final'), 2);
});
