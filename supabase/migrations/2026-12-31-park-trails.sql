-- The measured NPS trail set, beside the old `trails` table so released app versions see no change.
-- Load it with: node --env-file=.env scripts/nps-trails/load.mjs
begin;

create table public.park_trails (
  id text primary key,
  park_id text not null references public.parks(id) on delete cascade,
  name text not null,
  area text not null default '',
  shape text not null check (shape in ('outAndBack', 'loop', 'oneWay', 'network')),
  miles numeric not null,
  elevation_gain_ft int not null,
  difficulty text not null check (difficulty in ('Easy', 'Moderate', 'Hard')),
  minutes int not null,
  -- Default order within a park until enough hikes are logged.
  popularity_rank int not null,
  description text not null default '',
  description_url text,
  notice text,
  -- [[[lon, lat], ...], ...]; fetched only for the park whose map is open.
  line jsonb not null
);
create index park_trails_park on public.park_trails (park_id);

alter table public.park_trails enable row level security;
create policy "park trails are publicly readable" on public.park_trails for select using (true);
grant select on public.park_trails to anon, authenticated;
grant all on public.park_trails to service_role;

-- A logged hike may now name a trail in either table. Old ids are moved over in a later step.
alter table public.user_trail_completions drop constraint if exists user_trail_completions_trail_id_fkey;

-- How many people have logged each trail in a park: counts only, never who.
create or replace function public.park_trail_popularity(p_park_id text)
returns table (trail_id text, hikers bigint)
language sql stable security definer set search_path = ''
as $$
  select c.trail_id, count(distinct c.user_id)
  from public.user_trail_completions c
  left join public.trips t on t.id = c.trip_id
  where c.park_id = p_park_id and c.trail_id is not null and (t.id is null or t.trip_type = 'logged')
  group by c.trail_id
$$;
revoke all on function public.park_trail_popularity(text) from public;
grant execute on function public.park_trail_popularity(text) to anon, authenticated;

-- Readers can suggest a description, or a correction to one.
alter table public.content_reports drop constraint if exists content_reports_reason_check;
alter table public.content_reports add constraint content_reports_reason_check check (reason in (
  'distance_elevation', 'closed_or_permit', 'difficulty', 'wrong_park',
  'not_found_here', 'rarity', 'tip_wrong', 'description', 'other'
));

commit;
