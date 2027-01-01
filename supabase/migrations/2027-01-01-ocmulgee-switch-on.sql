-- Switches Ocmulgee Mounds (#65) on and replaces the Chiricahua notice on Home.
-- Run LAST: after the park's rows are loaded and the app update that knows the
-- park has been sent. Safe to run more than once.
update public.app_config
  set value = '["chiricahua", "ocmulgee"]'::jsonb, updated_at = now()
  where key = 'enabled_upcoming_parks';

update public.app_config
  set value = '{"id": "ocmulgee-65", "kind": "park", "eyebrow": "NEW PARK", "title": "Ocmulgee Mounds is America''s 65th national park", "parkId": "ocmulgee", "endsAt": "2027-02-28"}'::jsonb,
      updated_at = now()
  where key = 'event_notice';
