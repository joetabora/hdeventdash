-- Demo programming for the Harley-Davidson Museum Events Lead interview.
-- Run AFTER supabase-migration-museum-events-os.sql, in the Supabase SQL Editor
-- (postgres). It targets the oldest organization and an admin/manager member.
-- Re-running skips events that already exist by name in that organization.
--
-- Dates stay relative to CURRENT_DATE so Bike Night and Demo Rides stay upcoming.
-- The SQL editor has no auth.uid(), so the membership trigger is paused inside
-- this transaction and restored even if a statement fails.

BEGIN;

ALTER TABLE public.events DISABLE TRIGGER trg_events_set_organization;

DO $$
DECLARE
  org uuid;
  owner_id uuid;
  owner_name text;
  bike_id uuid;
  demo_id uuid;
  fest_id uuid;
  corp_id uuid;
  wedding_id uuid;
  hd_sponsor uuid;
  eagle_sponsor uuid;
  next_thu date;
  next_sat date;
  dow int;
BEGIN
  SELECT id INTO org
  FROM public.organizations
  ORDER BY created_at ASC
  LIMIT 1;

  IF org IS NULL THEN
    RAISE EXCEPTION 'No organization found. Create one before seeding.';
  END IF;

  SELECT om.user_id, COALESCE(u.email, 'Events Lead')
  INTO owner_id, owner_name
  FROM public.organization_members om
  LEFT JOIN public.user_roles ur
    ON ur.user_id = om.user_id AND ur.organization_id = om.organization_id
  LEFT JOIN auth.users u ON u.id = om.user_id
  WHERE om.organization_id = org
  ORDER BY CASE ur.role WHEN 'admin' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END, om.created_at
  LIMIT 1;

  IF owner_id IS NULL THEN
    RAISE EXCEPTION 'Organization % has no members to own the demo events.', org;
  END IF;

  dow := EXTRACT(DOW FROM CURRENT_DATE)::int;
  next_thu := CURRENT_DATE + ((4 - dow + 7) % 7);
  next_sat := CURRENT_DATE + ((6 - dow + 7) % 7);
  IF next_thu = CURRENT_DATE THEN
    next_thu := next_thu + 7;
  END IF;
  IF next_sat = CURRENT_DATE THEN
    next_sat := next_sat + 7;
  END IF;

  INSERT INTO public.sponsors (organization_id, name, status, value, contact_name, notes)
  SELECT org, 'Harley-Davidson Motor Company', 'active', 75000, 'Brand Partnerships',
         'Title partner for public museum programming and Homecoming-scale festivals.'
  WHERE NOT EXISTS (
    SELECT 1 FROM public.sponsors
    WHERE organization_id = org AND name = 'Harley-Davidson Motor Company'
  );

  INSERT INTO public.sponsors (organization_id, name, status, value, contact_name, notes)
  SELECT org, 'EagleRider Milwaukee', 'renewal', 18000, 'Fleet desk',
         'Demo fleet and riding-experience support. Renewal conversation this quarter.'
  WHERE NOT EXISTS (
    SELECT 1 FROM public.sponsors
    WHERE organization_id = org AND name = 'EagleRider Milwaukee'
  );

  SELECT id INTO hd_sponsor FROM public.sponsors
  WHERE organization_id = org AND name = 'Harley-Davidson Motor Company';
  SELECT id INTO eagle_sponsor FROM public.sponsors
  WHERE organization_id = org AND name = 'EagleRider Milwaukee';

  INSERT INTO public.events (
    organization_id, user_id, name, date, location, owner, status, description,
    event_track, event_type, planned_budget, attendance, event_goals, core_activities,
    event_time_start, event_time_end
  )
  SELECT org, owner_id, 'Thursday Bike Night', next_thu, 'Rumble', 'Events Lead',
         'ready_for_execution',
         'Weekly public bike night on the museum floor. Guest flow, music, and a short riding story.',
         'public', 'community', 4500, 280,
         'Fill Rumble, welcome first-time museum guests, and give sponsors a visible night.',
         'Live music, bike showcase, Motor Bar special, photo moment at the tanks.',
         '5:00 PM', '9:00 PM'
  WHERE NOT EXISTS (
    SELECT 1 FROM public.events WHERE organization_id = org AND name = 'Thursday Bike Night'
  )
  RETURNING id INTO bike_id;

  IF bike_id IS NULL THEN
    SELECT id INTO bike_id FROM public.events
    WHERE organization_id = org AND name = 'Thursday Bike Night';
  END IF;

  INSERT INTO public.events (
    organization_id, user_id, name, date, location, owner, status, description,
    event_track, event_type, planned_budget, attendance, event_goals, core_activities,
    event_time_start, event_time_end
  )
  SELECT org, owner_id, 'Saturday Demo Rides', next_sat, 'Experience Gallery', 'Guest Experience',
         'in_progress',
         'Public demo-ride morning. Waiver desk, fleet staging, and a guided first loop.',
         'public', 'demo_day', 6200, 90,
         'Put guests on bikes and capture riding-experience demand for the season.',
         'Check-in, safety briefing, demo loop, Motor Bar recovery.',
         '9:00 AM', '1:00 PM'
  WHERE NOT EXISTS (
    SELECT 1 FROM public.events WHERE organization_id = org AND name = 'Saturday Demo Rides'
  )
  RETURNING id INTO demo_id;

  IF demo_id IS NULL THEN
    SELECT id INTO demo_id FROM public.events
    WHERE organization_id = org AND name = 'Saturday Demo Rides';
  END IF;

  INSERT INTO public.events (
    organization_id, user_id, name, date, location, owner, status, description,
    event_track, event_type, planned_budget, attendance, event_goals, core_activities,
    event_time_start, event_time_end
  )
  SELECT org, owner_id, 'Wild Ones Homecoming Weekend', (CURRENT_DATE + 21), 'Garage', 'Events Lead',
         'planning',
         'Festival-scale public weekend in the Garage. Multi-day guest experience with sponsor stages.',
         'public', 'community', 48000, 2400,
         'Anchor the public calendar and show sponsorship value on the museum floor.',
         'Exhibit takeovers, live music, riding stories, family hours, evening concert.',
         '10:00 AM', '10:00 PM'
  WHERE NOT EXISTS (
    SELECT 1 FROM public.events WHERE organization_id = org AND name = 'Wild Ones Homecoming Weekend'
  )
  RETURNING id INTO fest_id;

  IF fest_id IS NULL THEN
    SELECT id INTO fest_id FROM public.events
    WHERE organization_id = org AND name = 'Wild Ones Homecoming Weekend';
  END IF;

  INSERT INTO public.events (
    organization_id, user_id, name, date, location, owner, status, description,
    event_track, event_type, planned_budget, attendance, event_goals, core_activities,
    event_time_start, event_time_end
  )
  SELECT org, owner_id, 'Motor Co. Leadership Meeting', (CURRENT_DATE + 10), 'Garage', '1903 Sales',
         'planning',
         'Private 1903 corporate meeting. Closed to the public. Theater seating plus a hosted lunch.',
         'private', 'other', 12500, 80,
         'Deliver a closed-door client experience without colliding with public hours.',
         'Arrival, gallery walk, working session, Motor Bar lunch, departure.',
         '8:30 AM', '2:00 PM'
  WHERE NOT EXISTS (
    SELECT 1 FROM public.events WHERE organization_id = org AND name = 'Motor Co. Leadership Meeting'
  )
  RETURNING id INTO corp_id;

  IF corp_id IS NULL THEN
    SELECT id INTO corp_id FROM public.events
    WHERE organization_id = org AND name = 'Motor Co. Leadership Meeting';
  END IF;

  INSERT INTO public.events (
    organization_id, user_id, name, date, location, owner, status, description,
    event_track, event_type, planned_budget, attendance, event_goals, core_activities,
    event_time_start, event_time_end
  )
  SELECT org, owner_id, '1903 Wedding Reception', (CURRENT_DATE + 18), '1903 Bridge / Patio', '1903 Events',
         'in_progress',
         'Private wedding reception. Ceremony photos on the bridge, dinner, and a short museum toast.',
         'private', 'other', 22000, 140,
         'Protect the guest experience and keep public galleries on their own clock.',
         'Ceremony hold, cocktail hour, dinner, first dance, museum toast.',
         '4:00 PM', '11:00 PM'
  WHERE NOT EXISTS (
    SELECT 1 FROM public.events WHERE organization_id = org AND name = '1903 Wedding Reception'
  )
  RETURNING id INTO wedding_id;

  IF wedding_id IS NULL THEN
    SELECT id INTO wedding_id FROM public.events
    WHERE organization_id = org AND name = '1903 Wedding Reception';
  END IF;

  INSERT INTO public.checklist_items (event_id, section, label, assignee, is_checked, sort_order)
  SELECT bike_id, 'Roles & Responsibilities', 'Floor lead on Rumble doors', 'Events Lead', true, 1
  WHERE bike_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.checklist_items
      WHERE event_id = bike_id AND label = 'Floor lead on Rumble doors'
    );
  INSERT INTO public.checklist_items (event_id, section, label, assignee, is_checked, sort_order)
  SELECT bike_id, 'Roles & Responsibilities', 'Sponsor welcome at the tank photo', 'Partnerships', false, 2
  WHERE bike_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.checklist_items
      WHERE event_id = bike_id AND label = 'Sponsor welcome at the tank photo'
    );
  INSERT INTO public.checklist_items (event_id, section, label, assignee, is_checked, sort_order)
  SELECT demo_id, 'Pre-Event Preparation', 'Waiver desk and fleet staging', 'Guest Experience', false, 1
  WHERE demo_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.checklist_items
      WHERE event_id = demo_id AND label = 'Waiver desk and fleet staging'
    );
  INSERT INTO public.checklist_items (event_id, section, label, assignee, is_checked, sort_order)
  SELECT fest_id, 'Pre-Event Preparation', 'Garage load-in plan with title sponsor', 'Events Lead', false, 1
  WHERE fest_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.checklist_items
      WHERE event_id = fest_id AND label = 'Garage load-in plan with title sponsor'
    );
  INSERT INTO public.checklist_items (event_id, section, label, assignee, is_checked, sort_order)
  SELECT corp_id, 'Roles & Responsibilities', 'Closed-campus host and AV check', '1903 Sales', false, 1
  WHERE corp_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.checklist_items
      WHERE event_id = corp_id AND label = 'Closed-campus host and AV check'
    );
  INSERT INTO public.checklist_items (event_id, section, label, assignee, is_checked, sort_order)
  SELECT wedding_id, 'Event Week Flow', 'Bridge timeline with couple and catering', '1903 Events', true, 1
  WHERE wedding_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.checklist_items
      WHERE event_id = wedding_id AND label = 'Bridge timeline with couple and catering'
    );

  INSERT INTO public.event_sponsors (event_id, sponsor_id, role)
  SELECT bike_id, hd_sponsor, 'Presenting'
  WHERE bike_id IS NOT NULL AND hd_sponsor IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.event_sponsors
      WHERE event_id = bike_id AND sponsor_id = hd_sponsor
    );
  INSERT INTO public.event_sponsors (event_id, sponsor_id, role)
  SELECT demo_id, eagle_sponsor, 'Demo fleet'
  WHERE demo_id IS NOT NULL AND eagle_sponsor IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.event_sponsors
      WHERE event_id = demo_id AND sponsor_id = eagle_sponsor
    );
  INSERT INTO public.event_sponsors (event_id, sponsor_id, role)
  SELECT fest_id, hd_sponsor, 'Title'
  WHERE fest_id IS NOT NULL AND hd_sponsor IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.event_sponsors
      WHERE event_id = fest_id AND sponsor_id = hd_sponsor
    );
  INSERT INTO public.event_sponsors (event_id, sponsor_id, role)
  SELECT fest_id, eagle_sponsor, 'Riding experiences'
  WHERE fest_id IS NOT NULL AND eagle_sponsor IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.event_sponsors
      WHERE event_id = fest_id AND sponsor_id = eagle_sponsor
    );
END $$;

ALTER TABLE public.events ENABLE TRIGGER trg_events_set_organization;

COMMIT;
