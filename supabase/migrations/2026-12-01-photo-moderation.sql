-- Trip photo safety (docs/photo-safety.md). Every new trip photo is checked by the check-trip-photo Edge
-- Function, which runs it through OpenAI's moderation endpoint (free). A flagged photo is deleted, file and row,
-- within seconds of upload; three flagged photos block the account from uploading more. With no OPENAI_API_KEY
-- secret set, photos are marked "skipped" and nothing is deleted.
--
-- Also: a daily upload limit and a block list, enforced by the trip-photos bucket policy.
--
-- Run once in the Supabase SQL editor. Prerequisites: pg_net and pg_cron enabled (already on for
-- sync-nps-alerts), and the function deployed:
--   npx supabase functions deploy check-trip-photo
--   npx supabase secrets set OPENAI_API_KEY=<key>     (or Dashboard → Edge Functions → Secrets)
-- Replace the two placeholders in the "Calling the check" section before running:
--   <PROJECT_REF>  your project ref (the subdomain of your Supabase URL)
--   <ANON_KEY>     your project's anon (public) key
-- The anon key is enough: the function only takes a photo id and looks everything else up itself.

-- ---------------------------------------------------------------------------
-- Block list and check results (service role only: players can't read or change them)
-- ---------------------------------------------------------------------------
create table public.upload_blocks (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  reason     text,
  created_at timestamptz not null default now()
);
alter table public.upload_blocks enable row level security;
grant all on public.upload_blocks to service_role;

create table public.photo_checks (
  -- One row per stored file: a re-linked photo (same file, new trip_photos row) isn't checked twice.
  storage_path text primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  -- passed | flagged (deleted) | skipped (no OpenAI key) | error (couldn't check: see result)
  status       text not null check (status in ('passed', 'flagged', 'skipped', 'error')),
  result       jsonb,
  checked_at   timestamptz not null default now()
);
create index photo_checks_user on public.photo_checks (user_id, status);
alter table public.photo_checks enable row level security;
grant all on public.photo_checks to service_role;

-- Three flagged photos and the account can't upload photos any more. Lift it by deleting the upload_blocks row.
create function public.photo_checks_strikes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'flagged'
     and (select count(*) from public.photo_checks c where c.user_id = new.user_id and c.status = 'flagged') >= 3 then
    insert into public.upload_blocks (user_id, reason) values (new.user_id, 'Automatic: 3 photos flagged by moderation')
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

create trigger photo_checks_strikes after insert or update of status on public.photo_checks
  for each row execute function public.photo_checks_strikes();

-- ---------------------------------------------------------------------------
-- Upload limits: not blocked, and at most 60 photos a day (a normal trip has 3, so only abuse hits this)
-- ---------------------------------------------------------------------------
create function public.photo_upload_allowed(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.upload_blocks b where b.user_id = uid)
    and (select count(*) from storage.objects o
         where o.bucket_id = 'trip-photos' and o.owner_id = uid::text and o.created_at > now() - interval '1 day') < 60;
$$;

drop policy if exists "users upload their own trip photos" on storage.objects;
create policy "users upload their own trip photos"
  on storage.objects for insert
  with check (
    bucket_id = 'trip-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.photo_upload_allowed(auth.uid())
  );

-- ---------------------------------------------------------------------------
-- Calling the check: right after each new trip photo row, and every 5 minutes for anything missed
-- (a failed call, or photos uploaded before this existed: the sweep works through those 10 at a time).
-- ---------------------------------------------------------------------------
create function public.check_trip_photo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/check-trip-photo',
    headers := jsonb_build_object('Authorization', 'Bearer <ANON_KEY>', 'Content-Type', 'application/json'),
    body := jsonb_build_object('photoId', new.id)
  );
  return new;
end;
$$;

create trigger check_trip_photo after insert on public.trip_photos
  for each row execute function public.check_trip_photo();

select cron.schedule(
  'check-trip-photos-sweep',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/check-trip-photo',
    headers := jsonb_build_object('Authorization', 'Bearer <ANON_KEY>', 'Content-Type', 'application/json'),
    body := '{"sweep": true}'::jsonb
  );
  $$
);
