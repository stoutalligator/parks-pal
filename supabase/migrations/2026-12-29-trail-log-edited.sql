-- Marks logged trails whose miles or climb the hiker changed, so trail figure updates leave them alone.
-- Null means unknown (saved by an app version from before this column). Custom trails have no trail_id.
alter table public.user_trail_completions add column if not exists edited boolean;

-- Rows already logged: unedited if they match the trail's current figures or an earlier listed value.
-- Run this before trail figures are updated.
with listed (trail_id, miles, climb) as (
  select id, miles, elevation_gain_ft from public.trails
  union all
  values
    ('zion-west-rim', 14.2, 3600),
    ('zion-watchman-trail', 3.3, 610),
    ('zion-kolob-arch', 14, 800),
    ('rocky-mountain-dream-lake', 2.2, 425),
    ('rocky-mountain-sky-pond', 9, 1780),
    ('rocky-mountain-emerald-lake', 3.6, 605),
    ('grand-canyon-bright-angel', 6, 3060),
    ('grand-canyon-cape-final', 4, 100),
    ('acadia-beehive', 1.5, 450),
    ('bryce-canyon-peekaboo-loop', 5.5, 1500)
)
update public.user_trail_completions c
set edited = not exists (
  select 1 from listed l
  where l.trail_id = c.trail_id and l.miles::numeric = c.miles and l.climb = c.elevation_gain_ft
)
where c.edited is null
  and c.trail_id is not null
  -- "Mark completed" rows carry no figures.
  and c.miles > 0;
