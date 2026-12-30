-- "Off the Map": the secret badge for finding all four Easter eggs on the Home
-- map. user_badges references this table, so the row has to exist before the
-- app can save the badge. Safe to run more than once.
insert into public.badges (id, name, description, category, goal)
values ('off-the-map', 'Off the Map', 'Find all four secrets hiding past the edges of the Home map.', 'secret', 4)
on conflict (id) do nothing;
