// Checks trip photos with OpenAI's moderation endpoint (free) and deletes flagged ones: the Storage file and every
// trip_photos row that points at it. See docs/photo-safety.md and
// supabase/migrations/2026-12-01-photo-moderation.sql (which calls this after each new trip photo, plus a sweep
// every 5 minutes).
//
//   POST { "photoId": "<trip_photos.id>" }   check one new photo
//   POST { "sweep": true }                   check up to 10 photos that haven't been checked yet (oldest first)
//
// Deploy:
//   npx supabase functions deploy check-trip-photo
//   npx supabase secrets set OPENAI_API_KEY=<key>   (or Dashboard → Edge Functions → Secrets; OPENAI_API also works)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
//
// Safe to call with the public anon key: it takes only a photo id and looks everything else up itself, and it
// never returns photo data. Without OPENAI_API_KEY it records nothing, so once the key is set the sweep works
// through every photo uploaded before then.

import { createClient } from 'npm:@supabase/supabase-js@2';

import { moderate, openAiKey } from '../_shared/moderation.ts';

const BUCKET = 'trip-photos';
const SWEEP_BATCH = 10;

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

interface PhotoRow {
  id: string;
  user_id: string;
  storage_path: string;
}

/** Delete a flagged file and every trip_photos row pointing at it. */
async function remove(path: string) {
  await db.storage.from(BUCKET).remove([path]);
  await db.from('trip_photos').delete().eq('storage_path', path);
}

async function check(photo: PhotoRow): Promise<string> {
  const { data: done } = await db.from('photo_checks').select('status').eq('storage_path', photo.storage_path).maybeSingle();
  if (done) {
    // Already flagged and deleted, but the app re-linked it (it still had the old link): remove the new row too.
    if (done.status === 'flagged') await remove(photo.storage_path);
    return done.status;
  }
  // OpenAI fetches the image itself from a link that works for two minutes (no need to load 20 MB here).
  const { data: signed, error } = await db.storage.from(BUCKET).createSignedUrl(photo.storage_path, 120);
  if (error || !signed?.signedUrl) {
    // The file's already gone (deleted by the player): nothing to check.
    await db.from('photo_checks').insert({ storage_path: photo.storage_path, user_id: photo.user_id, status: 'error', result: { error: 'file not found' } });
    return 'error';
  }
  const verdict = await moderate(signed.signedUrl);
  if (verdict.status === 'no-key') return 'skipped';
  if (verdict.status === 'retry') {
    console.warn(`photo ${photo.id}: will retry (${verdict.reason})`);
    return 'pending';
  }
  // Record first (the strike trigger counts flags), then act.
  await db.from('photo_checks').upsert({ storage_path: photo.storage_path, user_id: photo.user_id, status: verdict.status, result: verdict.result });
  if (verdict.status === 'flagged') {
    await remove(photo.storage_path);
    console.warn(`photo ${photo.id} (user ${photo.user_id}) flagged and deleted: ${(verdict.result.flaggedAs as string[]).join(', ')}`);
  }
  return verdict.status;
}

/** Oldest photos that haven't been checked yet. */
async function unchecked(limit: number): Promise<PhotoRow[]> {
  const found: PhotoRow[] = [];
  const settled = new Date(Date.now() - 60_000).toISOString(); // leave brand-new photos to their own call
  for (let from = 0; found.length < limit && from < 5000; from += 500) {
    const { data: rows } = await db.from('trip_photos').select('id, user_id, storage_path')
      .lt('created_at', settled).order('created_at').range(from, from + 499);
    if (!rows?.length) break;
    const { data: checked } = await db.from('photo_checks').select('storage_path').in('storage_path', rows.map((r) => r.storage_path));
    const seen = new Set((checked ?? []).map((c) => c.storage_path));
    for (const r of rows) if (!seen.has(r.storage_path) && found.length < limit) found.push(r);
    if (rows.length < 500) break;
  }
  return found;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Use POST', { status: 405 });
  const body = await req.json().catch(() => ({}));
  try {
    if (body.sweep) {
      if (!openAiKey()) return Response.json({ checked: 0, note: 'no OPENAI_API_KEY set' });
      const photos = await unchecked(SWEEP_BATCH);
      const results = [];
      for (const p of photos) results.push(await check(p));
      return Response.json({ checked: photos.length, results });
    }
    if (typeof body.photoId !== 'string') return Response.json({ error: 'Send photoId or sweep' }, { status: 400 });
    const { data: photo } = await db.from('trip_photos').select('id, user_id, storage_path').eq('id', body.photoId).maybeSingle();
    if (!photo) return Response.json({ status: 'gone' });
    return Response.json({ status: await check(photo) });
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'check failed' }, { status: 500 });
  }
});
