-- Interview walkthrough data for the 10-phase timeline.
-- Run AFTER supabase-migration-event-lifecycle.sql and the museum event seed.
-- Re-running resets phase, weekly status, and milestone progress on these
-- named events so the board stays demo-ready. It does not delete events.

BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_events_rbac_staff'
  ) THEN
    ALTER TABLE public.events DISABLE TRIGGER trg_events_rbac_staff;
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_events_set_organization'
  ) THEN
    ALTER TABLE public.events DISABLE TRIGGER trg_events_set_organization;
  END IF;
END $$;

DO $$
DECLARE
  org uuid;
  owner_id uuid;
  bike uuid;
  demo uuid;
  fest uuid;
  corp uuid;
  wedding uuid;
  summer uuid;
  next_thu date;
  dow int;
BEGIN
  SELECT id INTO org FROM public.organizations ORDER BY created_at ASC LIMIT 1;
  IF org IS NULL THEN
    RAISE EXCEPTION 'No organization found.';
  END IF;

  SELECT om.user_id INTO owner_id
  FROM public.organization_members om
  LEFT JOIN public.user_roles ur
    ON ur.user_id = om.user_id AND ur.organization_id = om.organization_id
  WHERE om.organization_id = org
  ORDER BY CASE ur.role WHEN 'admin' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END, om.created_at
  LIMIT 1;

  dow := EXTRACT(DOW FROM CURRENT_DATE)::int;
  next_thu := CURRENT_DATE + ((4 - dow + 7) % 7);
  IF next_thu = CURRENT_DATE THEN
    next_thu := next_thu + 7;
  END IF;

  SELECT id INTO bike FROM public.events
  WHERE organization_id = org AND name = 'Thursday Bike Night' LIMIT 1;
  SELECT id INTO demo FROM public.events
  WHERE organization_id = org AND name = 'Saturday Demo Rides' LIMIT 1;
  SELECT id INTO fest FROM public.events
  WHERE organization_id = org AND name = 'Wild Ones Homecoming Weekend' LIMIT 1;
  SELECT id INTO corp FROM public.events
  WHERE organization_id = org AND name = 'Motor Co. Leadership Meeting' LIMIT 1;
  SELECT id INTO wedding FROM public.events
  WHERE organization_id = org AND name = '1903 Wedding Reception' LIMIT 1;

  IF bike IS NOT NULL THEN
    UPDATE public.events
    SET date = next_thu,
        lifecycle_phase = 'execution',
        weekly_status = 'yellow',
        status = 'ready_for_execution',
        projected_attendance = COALESCE(projected_attendance, attendance, 280)
    WHERE id = bike;
  END IF;

  IF demo IS NOT NULL THEN
    UPDATE public.events
    SET date = CURRENT_DATE + 35,
        lifecycle_phase = 'readiness',
        weekly_status = 'red',
        status = 'in_progress',
        projected_attendance = COALESCE(projected_attendance, attendance, 90)
    WHERE id = demo;
  END IF;

  IF fest IS NOT NULL THEN
    UPDATE public.events
    SET date = CURRENT_DATE + 21,
        lifecycle_phase = 'readiness',
        weekly_status = 'yellow',
        status = 'in_progress',
        projected_attendance = COALESCE(projected_attendance, attendance, 2400)
    WHERE id = fest;
  END IF;

  IF corp IS NOT NULL THEN
    UPDATE public.events
    SET date = CURRENT_DATE + 63,
        lifecycle_phase = 'partnerships',
        weekly_status = 'green',
        status = 'planning',
        projected_attendance = COALESCE(projected_attendance, attendance, 80)
    WHERE id = corp;
  END IF;

  IF wedding IS NOT NULL THEN
    UPDATE public.events
    SET date = CURRENT_DATE + 84,
        lifecycle_phase = 'alignment',
        weekly_status = 'green',
        status = 'planning',
        projected_attendance = COALESCE(projected_attendance, attendance, 140)
    WHERE id = wedding;
  END IF;

  SELECT id INTO summer FROM public.events
  WHERE organization_id = org AND name = 'Summer Garage Social' LIMIT 1;

  IF summer IS NULL AND owner_id IS NOT NULL THEN
    INSERT INTO public.events (
      organization_id, user_id, name, date, location, owner, status, description,
      event_track, event_type, planned_budget, actual_budget, attendance,
      projected_attendance, lifecycle_phase, weekly_status,
      eval_sponsorship, eval_guest_feedback, eval_lessons
    ) VALUES (
      org, owner_id, 'Summer Garage Social', CURRENT_DATE - 12, 'Garage', 'Events Lead',
      'completed',
      'Closed public night in the Garage. Used as the post-event review example.',
      'public', 'community', 8000, 7400, 460, 400,
      'evaluation', 'green',
      'Harley-Davidson Motor Company activated the stage. Renewal conversation is open for Homecoming.',
      'Guests stayed for the second set. The patio line needed a second register.',
      'Brief the floor team 30 minutes earlier. Repeat the Garage layout. Add a second point of sale on the patio.'
    )
    RETURNING id INTO summer;
  ELSIF summer IS NOT NULL THEN
    UPDATE public.events
    SET date = CURRENT_DATE - 12,
        status = 'completed',
        lifecycle_phase = 'evaluation',
        weekly_status = 'green',
        planned_budget = 8000,
        actual_budget = 7400,
        attendance = 460,
        projected_attendance = 400,
        eval_sponsorship = 'Harley-Davidson Motor Company activated the stage. Renewal conversation is open for Homecoming.',
        eval_guest_feedback = 'Guests stayed for the second set. The patio line needed a second register.',
        eval_lessons = 'Brief the floor team 30 minutes earlier. Repeat the Garage layout. Add a second point of sale on the patio.'
    WHERE id = summer;
  END IF;

  IF bike IS NOT NULL THEN PERFORM public.seed_lifecycle_milestones(bike, next_thu); END IF;
  IF demo IS NOT NULL THEN PERFORM public.seed_lifecycle_milestones(demo, CURRENT_DATE + 35); END IF;
  IF fest IS NOT NULL THEN PERFORM public.seed_lifecycle_milestones(fest, CURRENT_DATE + 21); END IF;
  IF corp IS NOT NULL THEN PERFORM public.seed_lifecycle_milestones(corp, CURRENT_DATE + 63); END IF;
  IF wedding IS NOT NULL THEN PERFORM public.seed_lifecycle_milestones(wedding, CURRENT_DATE + 84); END IF;
  IF summer IS NOT NULL THEN PERFORM public.seed_lifecycle_milestones(summer, CURRENT_DATE - 12); END IF;

  UPDATE public.checklist_items AS item
  SET deadline = (event.date - item.offset_days)
  FROM public.events AS event
  WHERE item.event_id = event.id
    AND item.offset_days IS NOT NULL
    AND event.organization_id = org
    AND event.name IN (
      'Thursday Bike Night',
      'Saturday Demo Rides',
      'Wild Ones Homecoming Weekend',
      'Motor Co. Leadership Meeting',
      '1903 Wedding Reception',
      'Summer Garage Social'
    );

  -- Earlier phases are signed off. The current phase shows the live work.
  UPDATE public.checklist_items
  SET milestone_status = 'complete', is_checked = true,
      signed_off_by = CASE WHEN is_approval THEN 'Events Lead' ELSE signed_off_by END
  WHERE event_id = bike
    AND section IN ('concept', 'budget', 'alignment', 'partnerships', 'readiness');

  UPDATE public.checklist_items
  SET milestone_status = 'in_progress', is_checked = false, assignee = 'Craig'
  WHERE event_id = bike AND label = 'Final operational confirmation';

  UPDATE public.checklist_items
  SET milestone_status = 'complete', is_checked = true,
      signed_off_by = CASE WHEN is_approval THEN 'Events Lead' ELSE signed_off_by END
  WHERE event_id = demo
    AND section IN ('concept', 'budget', 'alignment', 'partnerships');

  UPDATE public.checklist_items
  SET milestone_status = 'in_progress', is_checked = false, assignee = 'Craig'
  WHERE event_id = demo AND label = 'Vendor contracts and arrival schedules confirmed';

  UPDATE public.checklist_items
  SET milestone_status = 'blocked', is_checked = false,
      comment = 'Waiting on the fleet confirmation from EagleRider.'
  WHERE event_id = demo AND label = 'Production logistics confirmed';

  UPDATE public.checklist_items
  SET milestone_status = 'complete', is_checked = true,
      signed_off_by = CASE WHEN is_approval THEN 'Events Lead' ELSE signed_off_by END
  WHERE event_id = fest
    AND (
      section IN ('concept', 'budget', 'alignment', 'partnerships')
      OR label = 'Production logistics confirmed'
    );

  UPDATE public.checklist_items
  SET milestone_status = 'in_progress', is_checked = false
  WHERE event_id = fest AND label = 'Formal readiness meeting completed';

  UPDATE public.checklist_items
  SET milestone_status = 'not_started', is_checked = false,
      comment = 'Safety walk is booked. Sign-off is still open.'
  WHERE event_id = fest AND label = 'Safety and compliance approval';

  UPDATE public.checklist_items
  SET milestone_status = 'complete', is_checked = true,
      signed_off_by = CASE WHEN is_approval THEN 'Events Lead' ELSE signed_off_by END
  WHERE event_id = corp
    AND section IN ('concept', 'budget', 'alignment');

  UPDATE public.checklist_items
  SET milestone_status = 'in_progress', is_checked = false
  WHERE event_id = corp AND label = 'Major partnerships secured';

  UPDATE public.checklist_items
  SET milestone_status = 'not_started', is_checked = false
  WHERE event_id = corp AND label = 'Contracts and legal approval';

  UPDATE public.checklist_items
  SET milestone_status = 'complete', is_checked = true,
      signed_off_by = CASE WHEN is_approval THEN 'Events Lead' ELSE signed_off_by END
  WHERE event_id = wedding
    AND section IN ('concept', 'budget');

  UPDATE public.checklist_items
  SET milestone_status = 'in_progress', is_checked = false
  WHERE event_id = wedding AND label = 'Cross-department planning meeting held';

  UPDATE public.checklist_items
  SET milestone_status = 'not_started', is_checked = false
  WHERE event_id = wedding AND label IN ('Departmental alignment', 'Major scope changes approved');

  UPDATE public.checklist_items
  SET milestone_status = 'complete', is_checked = true, signed_off_by = 'Events Lead'
  WHERE event_id = summer
    AND section <> 'improvement';

  UPDATE public.checklist_items
  SET assignee = 'Craig'
  WHERE event_id IN (bike, demo, fest)
    AND owner_role = 'Craig / Event Team Manager'
    AND assignee IS NULL;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_events_rbac_staff'
  ) THEN
    ALTER TABLE public.events ENABLE TRIGGER trg_events_rbac_staff;
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_events_set_organization'
  ) THEN
    ALTER TABLE public.events ENABLE TRIGGER trg_events_set_organization;
  END IF;
END $$;

COMMIT;
