-- Checked figures for 14 trails whose original numbers were wrong (sources: scripts/trail-maps/trail-sources.json).
-- Run after the app change that carries the same numbers. Edited and custom logged hikes are left alone.
begin;
create temp table figures (id text primary key, miles numeric, climb int, miles_source text, climb_source text) on commit drop;
insert into figures values
('cuyahoga-valley-plateau',4.6,200,'nps','nps'),
('indiana-dunes-west-beach',0.9,81,'nps','nps'),
('voyageurs-oberholtzer',1.6,100,'nps','original'),
('wind-cave-lookout-point',4.4,457,'nps','usgs'),
('hot-springs-peak',1.2,400,'nps','nps'),
('canyonlands-upheaval-dome',1.2,115,'nps','nps'),
('carlsbad-caverns-slaughter-canyon',1.0,500,'nps','nps'),
('channel-islands-torrey-pines',5.0,263,'nps','usgs'),
('pinnacles-condor-gulch',3.4,1100,'nps','nps'),
('haleakala-supply-trail',4.6,975,'nps','nps'),
('national-park-samoa-lower-sauma-ridge',0.4,232,'nps','nps'),
('denali-eielson-alpine',2.0,1000,'guide','guide'),
('kenai-fjords-marmot-meadows',3.0,1259,'nps','nps'),
('chiricahua-silver-spur-meadow',3.0,145,'nps','usgs');

create temp table moved on commit drop as
select c.id, c.trip_id, f.miles, f.climb
from public.user_trail_completions c
join public.trails t on t.id = c.trail_id
join figures f on f.id = t.id
where (c.edited is false or (c.edited is null and c.miles::numeric = t.miles::numeric and c.elevation_gain_ft = t.elevation_gain_ft))
  and (c.miles::numeric <> f.miles or c.elevation_gain_ft <> f.climb);

-- Only trips whose totals are still the sum of their hikes are recalculated.
create temp table stale on commit drop as
select t.id from public.trips t
join public.user_trail_completions c on c.trip_id = t.id
where t.id in (select trip_id from moved)
group by t.id, t.miles_hiked, t.elevation_gain_ft
having abs(coalesce(t.miles_hiked, 0)::numeric - sum(c.miles)::numeric) < 0.05
   and coalesce(t.elevation_gain_ft, 0) = sum(c.elevation_gain_ft);

update public.user_trail_completions c set miles = m.miles, elevation_gain_ft = m.climb, edited = false
from moved m where m.id = c.id;

update public.trips t set miles_hiked = s.miles, elevation_gain_ft = s.climb
from (select trip_id, sum(miles) miles, sum(elevation_gain_ft) climb from public.user_trail_completions
      where trip_id in (select id from stale) group by trip_id) s
where t.id = s.trip_id;

update public.trails t set miles = f.miles, elevation_gain_ft = f.climb, miles_source = f.miles_source, climb_source = f.climb_source
from figures f where f.id = t.id;

select (select count(*) from moved) logs_updated, (select count(*) from stale) trips_recalculated;
commit;
