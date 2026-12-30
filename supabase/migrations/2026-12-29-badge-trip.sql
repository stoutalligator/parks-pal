-- Which trip each badge was earned on (null = earned outside a trip). No foreign key: a badge can be
-- saved while its trip is still waiting to sync, and the app removes or moves it when a trip goes.
alter table public.user_badges add column if not exists trip_id text;
