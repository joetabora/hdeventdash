-- 1903 Events OS lifecycle.
-- Run in the Supabase SQL editor after the museum events migration.
-- Adds the playbook phase, weekly status, milestone fields, and evaluation notes.
-- Safe to re-run.

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS lifecycle_phase text,
  ADD COLUMN IF NOT EXISTS weekly_status text NOT NULL DEFAULT 'green',
  ADD COLUMN IF NOT EXISTS projected_attendance integer,
  ADD COLUMN IF NOT EXISTS eval_sponsorship text,
  ADD COLUMN IF NOT EXISTS eval_guest_feedback text,
  ADD COLUMN IF NOT EXISTS eval_lessons text;

ALTER TABLE public.checklist_items
  ADD COLUMN IF NOT EXISTS milestone_status text NOT NULL DEFAULT 'not_started',
  ADD COLUMN IF NOT EXISTS owner_role text,
  ADD COLUMN IF NOT EXISTS deadline date,
  ADD COLUMN IF NOT EXISTS offset_days integer,
  ADD COLUMN IF NOT EXISTS is_approval boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS signed_off_by text,
  ADD COLUMN IF NOT EXISTS signed_off_at timestamptz;

DO $$
BEGIN
  ALTER TABLE public.events
    ADD CONSTRAINT events_lifecycle_phase_check
    CHECK (
      lifecycle_phase IS NULL
      OR lifecycle_phase IN (
        'concept', 'budget', 'alignment', 'partners', 'marketing',
        'logistics', 'readiness', 'final_week', 'execution', 'review'
      )
    );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.events
    ADD CONSTRAINT events_weekly_status_check
    CHECK (weekly_status IN ('green', 'yellow', 'red'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.checklist_items
    ADD CONSTRAINT checklist_items_milestone_status_check
    CHECK (milestone_status IN ('not_started', 'in_progress', 'complete', 'blocked'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

UPDATE public.checklist_items
SET milestone_status = 'complete'
WHERE is_checked = true
  AND milestone_status = 'not_started';

CREATE INDEX IF NOT EXISTS idx_events_lifecycle_phase
  ON public.events (lifecycle_phase);

CREATE INDEX IF NOT EXISTS idx_checklist_items_event_phase
  ON public.checklist_items (event_id, section);

-- Used by the demo seed. The app inserts the same rows from src/lib/event-lifecycle.ts.
CREATE OR REPLACE FUNCTION public.seed_lifecycle_milestones(p_event uuid, p_date date)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.checklist_items
    WHERE event_id = p_event
      AND section IN (
        'concept', 'budget', 'alignment', 'partners', 'marketing',
        'logistics', 'readiness', 'final_week', 'execution', 'review'
      )
  ) THEN
    RETURN;
  END IF;

  INSERT INTO public.checklist_items (
    event_id, section, label, sort_order, is_checked, owner_role,
    offset_days, deadline, is_approval, milestone_status
  )
  SELECT
    p_event,
    v.section,
    v.label,
    v.sort_order::int,
    false,
    v.owner_role,
    v.offset_days::int,
    (p_date - v.offset_days::int),
    v.is_approval::boolean,
    'not_started'
  FROM (
    VALUES
      (0, 'concept', 'Concept brief drafted', 'Events Lead', 112, false),
      (1, 'concept', 'Concept approval', 'Events Lead', 105, true),
      (2, 'budget', 'Resource plan and draft budget', 'Events Lead', 98, false),
      (3, 'budget', 'Budget approval', 'Events Lead', 91, true),
      (4, 'alignment', 'Departmental alignment meeting', 'Operations', 84, false),
      (5, 'alignment', 'Production plan locked', 'Craig/Event Team', 77, false),
      (6, 'alignment', 'Major scope changes approved', 'Events Lead', 70, true),
      (7, 'partners', 'Vendor and sponsor shortlist', 'Operations', 70, false),
      (8, 'partners', 'Partnership outreach underway', 'Events Lead', 63, false),
      (9, 'partners', 'Contracts signed', 'Events Lead', 56, true),
      (10, 'marketing', 'Brand and creative approval', 'Marketing', 56, true),
      (11, 'marketing', 'Promotional launch', 'Marketing', 42, false),
      (12, 'logistics', 'Run of show drafted', 'Craig/Event Team', 42, false),
      (13, 'logistics', 'Logistics confirmation', 'Operations', 28, false),
      (14, 'readiness', 'Departmental confirmation', 'Operations', 28, false),
      (15, 'readiness', 'Safety approval', 'Operations', 21, true),
      (16, 'readiness', 'Final readiness check', 'Craig/Event Team', 14, false),
      (17, 'final_week', 'Seven-day preparation list', 'Craig/Event Team', 7, false),
      (18, 'final_week', 'Staff briefing', 'Craig/Event Team', 1, false),
      (19, 'execution', 'Event day execution', 'Craig/Event Team', 0, false),
      (20, 'review', 'Attendance and budget actuals', 'Events Lead', -3, false),
      (21, 'review', 'Sponsorship and guest feedback', 'Events Lead', -7, false),
      (22, 'review', 'Lessons and recommendations', 'Events Lead', -14, false)
  ) AS v(sort_order, section, label, owner_role, offset_days, is_approval);
END;
$$;

REVOKE ALL ON FUNCTION public.seed_lifecycle_milestones(uuid, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.seed_lifecycle_milestones(uuid, date) FROM anon;
REVOKE ALL ON FUNCTION public.seed_lifecycle_milestones(uuid, date) FROM authenticated;
