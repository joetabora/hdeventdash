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
  ADD COLUMN IF NOT EXISTS is_checkpoint boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS signed_off_by text,
  ADD COLUMN IF NOT EXISTS signed_off_at timestamptz;

ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_lifecycle_phase_check;

UPDATE public.events
SET lifecycle_phase = CASE lifecycle_phase
  WHEN 'partners' THEN 'partnerships'
  WHEN 'marketing' THEN 'partnerships'
  WHEN 'logistics' THEN 'readiness'
  WHEN 'final_week' THEN 'execution'
  WHEN 'review' THEN 'evaluation'
  ELSE lifecycle_phase
END
WHERE lifecycle_phase IN ('partners', 'marketing', 'logistics', 'final_week', 'review');

UPDATE public.checklist_items
SET section = CASE section
  WHEN 'partners' THEN 'partnerships'
  WHEN 'marketing' THEN 'partnerships'
  WHEN 'logistics' THEN 'readiness'
  WHEN 'final_week' THEN 'execution'
  WHEN 'review' THEN 'evaluation'
  ELSE section
END
WHERE section IN ('partners', 'marketing', 'logistics', 'final_week', 'review');

ALTER TABLE public.events
  ADD CONSTRAINT events_lifecycle_phase_check
  CHECK (
    lifecycle_phase IS NULL
    OR lifecycle_phase IN (
      'concept', 'budget', 'alignment', 'partnerships',
      'readiness', 'execution', 'evaluation', 'improvement'
    )
  );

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
    SELECT 1 FROM public.checklist_items
    WHERE event_id = p_event AND label = 'Target audience and intended experience defined'
  ) THEN
    RETURN;
  END IF;

  DELETE FROM public.checklist_items
  WHERE event_id = p_event
    AND section IN (
      'concept', 'budget', 'alignment', 'partnerships', 'partners', 'marketing',
      'logistics', 'readiness', 'final_week', 'execution', 'review', 'evaluation', 'improvement'
    );

  INSERT INTO public.checklist_items (
    event_id, section, label, sort_order, is_checked, owner_role,
    offset_days, deadline, is_approval, is_checkpoint, milestone_status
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
    v.is_checkpoint::boolean,
    'not_started'
  FROM (
    VALUES
      (0, 'concept', 'Target audience and intended experience defined', 'Events Lead', 108, false, false),
      (1, 'concept', 'Primary objectives established', 'Events Lead', 105, false, false),
      (2, 'concept', 'Alignment with Museum goals confirmed', 'Events Lead', 102, false, false),
      (3, 'concept', 'Feasibility and resource check completed', 'Events Lead', 100, false, false),
      (4, 'concept', 'Concept approval', 'Events Lead', 98, true, true),
      (5, 'budget', 'Preliminary budget created', 'Events Lead', 94, false, false),
      (6, 'budget', 'Expense categories and allocations set', 'Finance', 91, false, false),
      (7, 'budget', 'Revenue and sponsorship opportunities identified', 'Events Lead', 88, false, false),
      (8, 'budget', 'Contingency allowance established', 'Finance', 86, false, false),
      (9, 'budget', 'Budget approval', 'Finance', 84, true, true),
      (10, 'alignment', 'Cross-department planning meeting held', 'Events Lead', 80, false, false),
      (11, 'alignment', 'Participating departments and stakeholders identified', 'Events Lead', 77, false, false),
      (12, 'alignment', 'Task ownership and deadlines assigned', 'Craig / Event Team Manager', 75, false, false),
      (13, 'alignment', 'Master timeline created', 'Craig / Event Team Manager', 73, false, false),
      (14, 'alignment', 'Preliminary layout and logistics defined', 'Operations', 72, false, false),
      (15, 'alignment', 'Permits, safety, and compliance needs identified', 'Security', 71, false, false),
      (16, 'alignment', 'Major scope changes approved', 'Events Lead', 70, true, false),
      (17, 'alignment', 'Departmental alignment', 'Events Lead', 70, false, true),
      (18, 'partnerships', 'Critical vendors and entertainment confirmed', 'Craig / Event Team Manager', 66, false, false),
      (19, 'partnerships', 'Sponsor agreements and activation deliverables locked', 'Events Lead', 60, false, false),
      (20, 'partnerships', 'Contracts and legal approval', 'Events Lead', 58, true, false),
      (21, 'partnerships', 'Major partnerships secured', 'Events Lead', 56, false, true),
      (22, 'partnerships', 'Marketing plan, messaging, and creative assets finalized', 'Marketing', 48, false, false),
      (23, 'partnerships', 'Brand and creative approval', 'Marketing', 46, true, false),
      (24, 'partnerships', 'Marketing launch', 'Marketing', 42, false, true),
      (25, 'readiness', 'Vendor contracts and arrival schedules confirmed', 'Craig / Event Team Manager', 38, false, false),
      (26, 'readiness', 'Site layout, equipment, staffing, parking, and security finalized', 'Facilities', 32, false, false),
      (27, 'readiness', 'Sponsor deliverables verified', 'Events Lead', 30, false, false),
      (28, 'readiness', 'Production logistics confirmed', 'Operations', 28, false, true),
      (29, 'readiness', 'Safety and compliance approval', 'Security', 21, true, false),
      (30, 'readiness', 'Formal readiness meeting completed', 'Craig / Event Team Manager', 16, false, false),
      (31, 'readiness', 'Contingency and emergency plans reviewed', 'Operations', 15, false, false),
      (32, 'readiness', 'Final readiness review', 'Events Lead', 14, false, true),
      (33, 'execution', 'Final operational confirmation', 'Craig / Event Team Manager', 7, false, true),
      (34, 'execution', 'Final team briefing completed', 'Craig / Event Team Manager', 6, false, false),
      (35, 'execution', 'Setup, vendor arrival, and operational readiness confirmed', 'Craig / Event Team Manager', 1, false, false),
      (36, 'execution', 'Event execution', 'Events Lead', 0, false, true),
      (37, 'execution', 'Breakdown and site restoration completed', 'Facilities', -1, false, false),
      (38, 'evaluation', 'Attendance vs projection recorded', 'Events Lead', -3, false, false),
      (39, 'evaluation', 'Actual vs approved budget reconciled', 'Finance', -5, false, false),
      (40, 'evaluation', 'Sponsorship performance reviewed', 'Events Lead', -7, false, false),
      (41, 'evaluation', 'Guest feedback and engagement summarized', 'Marketing', -9, false, false),
      (42, 'evaluation', 'Vendor, partner, and departmental performance assessed', 'Craig / Event Team Manager', -11, false, false),
      (43, 'evaluation', 'Lessons learned and recommendations documented', 'Events Lead', -13, false, false),
      (44, 'evaluation', 'Post-event evaluation', 'Events Lead', -14, false, true),
      (45, 'improvement', 'Cost per attendee, revenue, and sponsorship contribution calculated', 'Events Lead', -16, false, false),
      (46, 'improvement', 'Trends across events reviewed', 'Events Lead', -18, false, false),
      (47, 'improvement', 'Recommendations for repeat, expand, modify, or retire', 'Events Lead', -20, false, false),
      (48, 'improvement', 'Performance report and future recommendations recorded', 'Events Lead', -21, false, false)
  ) AS v(sort_order, section, label, owner_role, offset_days, is_approval, is_checkpoint);
END;
$$;

REVOKE ALL ON FUNCTION public.seed_lifecycle_milestones(uuid, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.seed_lifecycle_milestones(uuid, date) FROM anon;
REVOKE ALL ON FUNCTION public.seed_lifecycle_milestones(uuid, date) FROM authenticated;
