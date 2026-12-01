# Photo safety

Trip photos are the only thing users upload. This page covers how we keep bad, inappropriate or illegal images off our storage, and what to do if one gets through.

## How it works

There are two paths, because older app versions are still out there. Once most people are on the new build, the old path is switched off (see "Finishing Phase 2").

### New app builds (Phase 2): checked before they're stored

1. **On the phone:** a picked photo is shrunk to about 2000 px and re-saved as a JPEG (`src/lib/photos.ts`). That makes every photo checkable (no iPhone HEIC), cuts uploads from megabytes to a few hundred KB, and strips GPS location.
2. **The upload goes through the `upload-trip-photo` Edge Function**, not straight to Storage. The function checks the signed-in user, that the trip is theirs, the block list and the daily limit, then runs the photo through OpenAI moderation **in memory**.
   - **Passed:** stored, and recorded in `photo_checks`.
   - **Flagged:** **never stored.** The flag is recorded, and the app tells the player the photo can't be added. Three flags block the account from uploading.
   - **OpenAI busy or down:** nothing is stored, and the app retries later (as it already does for no signal). It doesn't approve anything because a check failed.
3. Photos the player has already added are never re-checked or re-uploaded.

### Older app builds (Phase 1): checked right after upload

- They still upload straight to Storage. When the trip photo is saved, the database calls the `check-trip-photo` Edge Function, which checks it with OpenAI. **Flagged photos are deleted within seconds.**
- **A sweep every 5 minutes** checks anything that was missed, 10 photos at a time. It also works through photos uploaded before the check existed or while no OpenAI key was set.
- **iPhone HEIC photos from older builds can't be checked** (OpenAI can't read HEIC). They're kept and recorded as `error` ("Unsupported format"), not deleted. The first run on 2026-12-01 found 39 photos: 23 passed, 0 flagged, 16 HEIC unchecked.

### Both paths

- **Private by design.** Trip photos are in the private `trip-photos` bucket. Only the person who uploaded a photo can view it, through short-lived signed links. Nobody else in the app can see anyone's photos.
- **Limits:** at most 60 photo uploads a day per account, and none for blocked accounts. The bucket policy enforces this for direct uploads, and the upload function for new builds.
- **The OpenAI key** is the Supabase secret `OPENAI_API` (`OPENAI_API_KEY` also works). Without it, photos are stored unchecked and nothing is deleted; once it's set, the sweep catches up.
- **Code:** `supabase/functions/upload-trip-photo`, `supabase/functions/check-trip-photo`, shared `supabase/functions/_shared/moderation.ts`, and the migration `supabase/migrations/2026-12-01-photo-moderation.sql` (run once in the SQL editor).

### What isn't covered yet

- **No hash matching against known child sexual abuse material (CSAM).** OpenAI flags explicit content broadly, but only a hash-matching service (Microsoft PhotoDNA) matches known illegal images.
- **On older builds a flagged photo exists for a few seconds** before it's deleted. Only the uploader could see it in that window.
- **The 16 old HEIC photos** stay unchecked. Either leave them (private, owner-only) or run a one-time script that converts, checks and replaces them.

## Finishing Phase 2 (after most users are on the new build)

Checking App Store Connect's adoption numbers (or the Supabase logs for direct uploads) tells you when it's safe. Then, in one migration:
1. **Turn off direct uploads:** drop the "users upload their own trip photos" policy on `storage.objects`, so only the upload function can write to the bucket.
2. **Lower the bucket limit** from 20 MB to about 3 MB (JPEG only).
3. Retire the per-upload trigger and the sweep (`check_trip_photo` trigger, the `check-trip-photos-sweep` cron job); the sweep can stay as a backstop.

Doing this early would break photo uploads for anyone still on an old build.

## Shipping this

- **New native build needed** (it adds `expo-image-manipulator` and `expo-updates`). Build with EAS, then submit to the App Store.
- **From this build on, JS changes ship over the air:** `npm run update -- --message "…"`. Updates only reach builds with the same native code (the runtime version uses the `fingerprint` policy).
- **The EAS production environment must have the app's `EXPO_PUBLIC_*` variables** (Supabase URL and anon key, Sentry DSN), because updates read them from there, not from your local `.env`. Check with `npx eas-cli env:list production`.

## Later (before any sharing feature)

- **Microsoft PhotoDNA:** free hash matching against known CSAM. You have to apply to Microsoft and be approved, which takes weeks; forming the LLC helps. It slots into the same Edge Function.
- **A "Report photo" button** wherever photos are shown to other people.
- **Cloudflare's CSAM scanning tool** only works for images served through a Cloudflare domain. It's worth adding if shared or public photos are ever served that way.

## Reviewing what the check did

In the SQL editor:

```sql
-- Recent flags
select checked_at, user_id, result->'flaggedAs' as why from photo_checks
where status = 'flagged' order by checked_at desc limit 50;

-- Blocked accounts
select * from upload_blocks order by created_at desc;

-- Unblock someone (e.g. a false positive)
delete from upload_blocks where user_id = '<user id>';

-- Photos that couldn't be checked
select checked_at, storage_path, result->>'error' as error from photo_checks
where status = 'error' order by checked_at desc;
```

## If you find illegal content (especially child sexual abuse material)

Follow this exactly. Don't improvise.

1. **Don't open, download, copy, screenshot or forward the image.** Not even to show someone or to report it.
2. **Block the account straight away:**
   `insert into upload_blocks (user_id, reason) values ('<user id>', 'Illegal content: reported') on conflict do nothing;`
3. **Preserve the evidence, don't delete it yet.** Note the user id, the storage path and when you found it. US law expects providers to preserve reported material, so leave it in place until you've reported it and been told what to do. If the automatic check already deleted it, its `photo_checks` row is the record.
4. **Report it to NCMEC's CyberTipline** (report.cybertip.org). US providers are required to report CSAM they know about.
5. **Then** delete the account's photos and the account, unless you're asked to keep them.
6. Write down what happened and when, and keep that record.

Talk to a lawyer about your obligations when you form the LLC. This runbook is a starting point, not legal advice.
