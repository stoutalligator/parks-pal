-- The 20 badges added 2027-01-01. user_badges references this table, so these rows
-- have to exist before the app can save them. Safe to run more than once.
insert into public.badges (id, name, description, category, goal)
values
  ('wildflower-finder', 'Wildflower Finder', 'Log plants in 3 parks.', 'activity', 3),
  ('among-giants', 'Among Giants', 'Spot a giant sequoia or coast redwood.', 'activity', 1),
  ('bear-aware', 'Bear Aware', 'Spot a bear from a safe distance.', 'activity', 1),
  ('birder', 'Birder', 'Spot 10 different birds.', 'activity', 10),
  ('paddler', 'Paddler', 'Kayak in 2 parks.', 'activity', 2),
  ('four-seasons', 'Four Seasons', 'Visit a park in spring, summer, fall and winter.', 'activity', 4),
  ('snow-day', 'Snow Day', 'Log a snowy day.', 'activity', 1),
  ('rain-or-shine', 'Rain or Shine', 'Hike on a rainy day.', 'activity', 1),
  ('golden-hour', 'Golden Hour', 'See a sunrise and a sunset on the same trip.', 'activity', 1),
  ('island-hopper', 'Island Hopper', 'Visit 3 island parks.', 'region', 3),
  ('desert-rat', 'Desert Rat', 'Visit 5 desert parks.', 'region', 5),
  ('underground', 'Underground', 'Visit Carlsbad Caverns, Mammoth Cave and Wind Cave.', 'region', 3),
  ('dark-sky-collector', 'Dark Sky Collector', 'Stargaze in 3 dark sky parks.', 'region', 3),
  ('california-dreaming', 'California Dreaming', 'Visit every California park.', 'region', 9),
  ('old-friend', 'Old Friend', 'Visit the same park 3 times.', 'parks', 3),
  ('long-weekend', 'Long Weekend', 'Take a trip of 3 days or more.', 'memory', 1),
  ('trail-collector', 'Trail Collector', 'Hike 25 different trails.', 'activity', 25),
  ('early-bird', 'Early Bird', 'Catch a sunrise, hike and see wildlife in one day.', 'secret', 1),
  ('new-years-hiker', 'New Year’s Hiker', 'Hike on January 1.', 'secret', 1),
  ('moose-on-the-loose', 'Moose on the Loose', 'Spot a moose.', 'secret', 1)
on conflict (id) do nothing;
