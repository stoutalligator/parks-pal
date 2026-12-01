// Uploads a trip photo, checking it first: the photo is run through OpenAI's moderation endpoint in memory and only
// written to Storage if it passes, so a rejected photo is never stored. The app calls this instead of uploading to
// the trip-photos bucket directly. See docs/photo-safety.md.
//
//   POST /functions/v1/upload-trip-photo
//     Authorization: Bearer <the player's access token>     (the function gateway verifies it)
//     Content-Type: image/jpeg
//     x-trip-id: <trip id>
//     body: the JPEG bytes (the app shrinks and converts photos first; at most 3 MB)
//   → 200 { path }                               stored; save it as the trip photo's storage_path
//   → 422 { error: 'flagged' | 'unreadable' }    refused; nothing stored. The app must not retry.
//   → 403 { error: 'blocked' }                   uploads turned off for this account
//   → 429 { error: 'limit' }                     too many photos today
//   → 413 / 415 / 404                            too big / not a JPEG / not your trip
//   → 503 { error: 'unavailable' }               the check couldn't run (OpenAI busy): nothing stored; retry later
//
// Deploy: npx supabase functions deploy upload-trip-photo
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase; OPENAI_API (or OPENAI_API_KEY) is the
// moderation key. With no key the photo is stored unchecked, so uploads keep working.

import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { createClient } from 'npm:@supabase/supabase-js@2';

import { moderate } from '../_shared/moderation.ts';

const BUCKET = 'trip-photos';
const MAX_BYTES = 3 * 1024 * 1024;
const DAILY_LIMIT = 60;

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

const reply = (status: number, body: Record<string, unknown>) => Response.json(body, { status });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply(405, { error: 'Use POST' });
  try {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: auth } = await db.auth.getUser(token);
    const user = auth?.user;
    if (!user) return reply(401, { error: 'Sign in first' });

    const tripId = req.headers.get('x-trip-id') ?? '';
    if (!/^[0-9a-f-]{36}$/i.test(tripId)) return reply(400, { error: 'Send x-trip-id' });
    const { data: trip } = await db.from('trips').select('id').eq('id', tripId).eq('user_id', user.id).maybeSingle();
    if (!trip) return reply(404, { error: 'No such trip' });

    const { data: blocked } = await db.from('upload_blocks').select('user_id').eq('user_id', user.id).maybeSingle();
    if (blocked) return reply(403, { error: 'blocked' });
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { count } = await db.from('photo_checks').select('storage_path', { count: 'exact', head: true })
      .eq('user_id', user.id).gte('checked_at', since);
    if ((count ?? 0) >= DAILY_LIMIT) return reply(429, { error: 'limit' });

    if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES) return reply(413, { error: 'too big' });
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (bytes.byteLength > MAX_BYTES) return reply(413, { error: 'too big' });
    // JPEG files start FF D8 FF. Anything else (HEIC, a renamed file) is refused: the app always sends JPEG.
    if (bytes.byteLength < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return reply(415, { error: 'not a JPEG' });

    const path = `${user.id}/${tripId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.jpg`;
    const verdict = await moderate(`data:image/jpeg;base64,${encodeBase64(bytes)}`);

    if (verdict.status === 'retry') {
      console.warn(`upload for ${user.id}: check unavailable (${verdict.reason})`);
      return reply(503, { error: 'unavailable' });
    }
    if (verdict.status === 'flagged' || verdict.status === 'error') {
      // Nothing is stored. Record it (a flag counts as a strike: three block the account).
      await db.from('photo_checks').insert({ storage_path: `rejected/${path}`, user_id: user.id, status: verdict.status, result: verdict.result });
      if (verdict.status === 'flagged') {
        console.warn(`photo from ${user.id} flagged, not stored: ${(verdict.result.flaggedAs as string[]).join(', ')}`);
        return reply(422, { error: 'flagged' });
      }
      return reply(422, { error: 'unreadable' });
    }

    const { error: uploadError } = await db.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg' });
    if (uploadError) throw uploadError;
    // 'passed', or no OpenAI key (stored unchecked: nothing recorded, so the sweep checks it once a key is set).
    if (verdict.status === 'passed') {
      await db.from('photo_checks').insert({ storage_path: path, user_id: user.id, status: 'passed', result: verdict.result });
    }
    return reply(200, { path });
  } catch (e) {
    console.error(e);
    return reply(500, { error: 'upload failed' });
  }
});
