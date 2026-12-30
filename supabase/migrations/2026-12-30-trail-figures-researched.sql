-- Researched figures (sources: scripts/trail-maps/trail-sources.json); climbs without a published total come from the drawn line.
-- Run with the app change that carries the same numbers. Edited and custom logged hikes are left alone.
begin;
create temp table figures (id text primary key, miles numeric, climb int, miles_source text, climb_source text) on commit drop;
insert into figures values
('yellowstone-grand-prismatic-overlook',1.2,105,'nps','nps'),
('yellowstone-bunsen-peak',4.6,1300,'nps','nps'),
('zion-canyon-overlook',1,517,'nps','usgs'),
('rocky-mountain-ute-trail',6.2,193,'nps','usgs'),
('acadia-precipice',3.2,1000,'nps','original'),
('great-smoky-clingmans-dome',1.0,323,'original','usgs'),
('arches-tower-arch',2.6,400,'nps','original'),
('shenandoah-old-rag',9.4,2348,'nps','nps'),
('shenandoah-rose-river-falls',4.0,868,'original','usgs'),
('shenandoah-marys-rock',2.9,830,'nps','nps'),
('new-river-gorge-grandview-rim',3.2,339,'nps','usgs'),
('new-river-gorge-diamond-point',2,270,'nps','usgs'),
('biscayne-boca-chita',0.5,7,'nps','usgs'),
('everglades-shark-valley',15.0,6,'original','usgs'),
('everglades-long-pine-key',14,10,'nps','original'),
('congaree-bluff-trail',1.8,39,'nps','usgs'),
('congaree-fork-swamp',0.6,6,'nps','usgs'),
('cuyahoga-valley-blue-hen-falls',3,545,'nps','usgs'),
('cuyahoga-valley-wetmore',4.6,326,'nps','usgs'),
('voyageurs-cruiser-lake',8,354,'nps','usgs'),
('wind-cave-rankin-ridge',1,250,'nps','nps'),
('wind-cave-centennial',6,554,'nps','usgs'),
('wind-cave-highland-creek',8.6,1018,'nps','usgs'),
('theodore-roosevelt-buck-hill',0.2,69,'nps','usgs'),
('theodore-roosevelt-coal-vein',0.8,68,'nps','usgs'),
('big-bend-chimneys',4.8,389,'nps','usgs'),
('guadalupe-mountains-devils-hall',4.2,589,'nps','usgs'),
('guadalupe-mountains-el-capitan',11.3,1688,'original','usgs'),
('guadalupe-mountains-permian-reef',8.4,2204,'original','usgs'),
('black-canyon-gunnison-route',3,1800,'nps','original'),
('black-canyon-rim-rock',1.8,285,'nps','usgs'),
('black-canyon-sob-draw',3.5,1700,'nps','original'),
('bryce-canyon-rim-trail',5.5,326,'nps','usgs'),
('glacier-highline',11.8,2388,'nps','nps'),
('glacier-bay-point-gustavus',12,20,'nps','original'),
('carlsbad-caverns-big-room',1.25,100,'nps','original'),
('white-sands-lake-lucero',1.5,100,'nps','original'),
('white-sands-sunset-stroll',0.5,50,'nps','original'),
('great-basin-lexington-arch',5.6,1220,'nps','nps'),
('great-basin-osceola-ditch',3,180,'nps','usgs'),
('kings-canyon-lookout-peak',13,4000,'nps','nps'),
('death-valley-golden-canyon',3,593,'nps','usgs'),
('death-valley-ubehebe-crater',1.5,500,'nps','nps'),
('channel-islands-inspiration-point',1.5,175,'original','usgs'),
('channel-islands-water-canyon',3,126,'nps','usgs'),
('channel-islands-lobo-canyon',9.6,932,'nps','usgs'),
('pinnacles-bear-gulch-cave',2.2,550,'nps','original'),
('redwood-coastal-demartin',6,1333,'nps','usgs'),
('redwood-yurok-loop',1.0,124,'nps','usgs'),
('lassen-volcanic-cinder-cone',4.0,818,'original','usgs'),
('north-cascades-maple-pass-loop',7.2,2005,'original','usgs'),
('crater-lake-watchman-peak',1.6,414,'original','usgs'),
('crater-lake-annie-creek',1.7,200,'nps','nps'),
('crater-lake-boundary-springs',5,400,'nps','nps'),
('hawaii-volcanoes-mauna-iki',8.0,369,'nps','usgs'),
('national-park-samoa-wwii-heritage',1.7,720,'nps','usgs'),
('kenai-fjords-coastal-tonsina',4.0,622,'original','usgs'),
('lake-clark-tanalian-mountain',8.6,3536,'nps','usgs'),
('wrangell-st-elias-root-glacier',3,200,'nps','original'),
('wrangell-st-elias-nugget-creek',30,1218,'nps','usgs');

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
