// Puts the height profiles from profiles.py beside each park's map squares, as park-maps/<park>/profiles.json:
//   node --env-file=.env scripts/nps-trails/upload-profiles.mjs
import { createClient } from '@supabase/supabase-js';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Missing Supabase settings in .env');
const bucket = createClient(url, key, { auth: { persistSession: false } }).storage.from('park-maps');
const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), 'work', 'profiles');

let sent = 0;
for (const file of (await readdir(folder)).filter((f) => f.endsWith('.json'))) {
  const park = file.slice(0, -5);
  const body = await readFile(path.join(folder, file));
  const { error } = await bucket.upload(`${park}/profiles.json`, body, { contentType: 'application/json', cacheControl: '300', upsert: true });
  if (error) throw new Error(`${park}: ${error.message}`);
  sent++;
}
console.log(sent, 'parks uploaded');
