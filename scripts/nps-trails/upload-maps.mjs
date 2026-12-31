// Puts the map squares from tiles.py in the public Supabase storage bucket "park-maps":
//   node --env-file=.env scripts/nps-trails/upload-maps.mjs <park id> ...
// Squares go under a new dated folder, and manifest.json is switched to it last, so the app
// never sees half a set.
import { createClient } from '@supabase/supabase-js';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BUCKET = 'park-maps';
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Missing Supabase settings in .env');
const storage = createClient(url, key, { auth: { persistSession: false } }).storage;
const tiles = path.join(path.dirname(fileURLToPath(import.meta.url)), 'work', 'tiles');

const { data: buckets, error: listError } = await storage.listBuckets();
if (listError) throw listError;
if (!buckets.some((b) => b.name === BUCKET)) {
  const { error } = await storage.createBucket(BUCKET, { public: true });
  if (error) throw error;
  console.log('Created public bucket', BUCKET);
}

async function put(name, body, contentType, cacheControl) {
  for (let tries = 1; ; tries++) {
    const { error } = await storage.from(BUCKET).upload(name, body, { contentType, cacheControl, upsert: true });
    if (!error) return;
    if (tries === 4) throw new Error(`${name}: ${error.message}`);
    await new Promise((r) => setTimeout(r, 2000 * tries));
  }
}

for (const park of process.argv.slice(2)) {
  const manifest = JSON.parse(await readFile(path.join(tiles, park, 'manifest.json'), 'utf8'));
  const queue = Object.entries(manifest.tiles).flatMap(([z, list]) => list.map((xy) => `${z}/${xy}.webp`));
  const total = queue.length;
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let name = queue.pop(); name; name = queue.pop()) {
        await put(`${park}/${manifest.version}/${name}`, await readFile(path.join(tiles, park, name)), 'image/webp', '31536000');
      }
    })
  );
  await put(`${park}/manifest.json`, JSON.stringify(manifest), 'application/json', '60');
  console.log(park, total, 'squares uploaded');
}
