-- Journal and rating per day, and which day each photo belongs to.
-- The whole-trip journal and rating stay in trips.notes and trips.rating.
-- Additive: app versions that don't know about these keep working.
begin;

create table if not exists public.trip_day_journal (
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day_number smallint not null check (day_number >= 1),
  journal text check (char_length(journal) <= 2000),
  rating smallint check (rating between 1 and 5),
  primary key (trip_id, day_number)
);
alter table public.trip_day_journal enable row level security;
drop policy if exists "users manage their own trip day journal" on public.trip_day_journal;
create policy "users manage their own trip day journal" on public.trip_day_journal
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.trip_day_journal to authenticated;
grant all on public.trip_day_journal to service_role;

-- null = a photo of the trip as a whole
alter table public.trip_photos add column if not exists day_number smallint check (day_number >= 1);
-- Was 0-2. The app allows 3, or one per trip day when logged day by day.
alter table public.trip_photos drop constraint if exists trip_photos_slot_check;
alter table public.trip_photos add constraint trip_photos_slot_check check (slot between 0 and 59);

commit;
