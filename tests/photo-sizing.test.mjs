import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// photoSizing.ts has no runtime imports, so it can be transpiled and loaded directly.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'src/lib/photoSizing.ts'), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { fitWithin, MAX_PHOTO_EDGE } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);

test('a photo within the limit is left alone (never scaled up)', () => {
  assert.equal(fitWithin(1200, 800), null);
  assert.equal(fitWithin(MAX_PHOTO_EDGE, 1000), null);
  assert.equal(fitWithin(300, 300), null);
});

test('a landscape photo is scaled so its width is the limit', () => {
  assert.deepEqual(fitWithin(4000, 3000), { width: 2000, height: 1500 });
});

test('a portrait photo is scaled so its height is the limit', () => {
  assert.deepEqual(fitWithin(3024, 4032), { width: 1500, height: 2000 });
});

test('the shape is kept and the longest edge never exceeds the limit', () => {
  const out = fitWithin(4284, 5712);
  assert.ok(out);
  assert.equal(out.height, MAX_PHOTO_EDGE);
  assert.ok(Math.abs(out.width / out.height - 4284 / 5712) < 0.001);
});

test('bad sizes are ignored rather than producing NaN', () => {
  assert.equal(fitWithin(0, 0), null);
  assert.equal(fitWithin(NaN, 3000), null);
});
