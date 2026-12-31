#!/usr/bin/env node
// Loads app-trails.json into park_trails. Run `python export.py` first, and the 2026-12-31 migration once.
//   node --env-file=.env scripts/nps-trails/load.mjs [--dry-run]
import fs from 'node:fs';
import WebSocket from 'ws';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. See .env.example.');
const supabase = createClient(url, key, { auth: { persistSession: false }, realtime: { transport: WebSocket } });

const trails = JSON.parse(fs.readFileSync(new URL('./app-trails.json', import.meta.url), 'utf8'));
const { data: parks, error: parksError } = await supabase.from('parks').select('id');
if (parksError) throw parksError;
const known = new Set(parks.map((p) => p.id));
const rows = trails
  .filter((t) => known.has(t.parkId))
  .map((t) => ({
    id: t.id, park_id: t.parkId, name: t.name, area: t.area, shape: t.shape, miles: t.miles,
    elevation_gain_ft: t.elevationGainFt, difficulty: t.difficulty, minutes: t.minutes,
    popularity_rank: t.rank, description: t.description, description_url: t.descriptionUrl,
    notice: t.notice, line: t.line,
  }));
console.log(`${rows.length} trails to load; skipped parks not in the database: ${[...new Set(trails.filter((t) => !known.has(t.parkId)).map((t) => t.parkId))].join(', ') || 'none'}`);

if (!process.argv.includes('--dry-run')) {
  for (let i = 0; i < rows.length; i += 100) {
    const { error } = await supabase.from('park_trails').upsert(rows.slice(i, i + 100), { onConflict: 'id' });
    if (error) throw new Error(`Loading failed at row ${i}: ${error.message}`);
  }
  console.log('Loaded.');
}
