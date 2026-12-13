-- Museum event intake.
-- Run in the Supabase SQL editor after the lifecycle migration.
-- Stores Phase 1 concept fields and the Phase 2 expense plan captured on /events/new.
-- Safe to re-run. Adds columns only; it does not update existing event rows.

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS concept_theme text,
  ADD COLUMN IF NOT EXISTS target_audience text,
  ADD COLUMN IF NOT EXISTS intended_experience text,
  ADD COLUMN IF NOT EXISTS primary_objectives text,
  ADD COLUMN IF NOT EXISTS museum_goal_alignment text,
  ADD COLUMN IF NOT EXISTS sponsorship_target numeric,
  ADD COLUMN IF NOT EXISTS contingency_amount numeric,
  ADD COLUMN IF NOT EXISTS expense_plan jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_sponsorship_target_nonnegative;
ALTER TABLE public.events
  ADD CONSTRAINT events_sponsorship_target_nonnegative
  CHECK (sponsorship_target IS NULL OR sponsorship_target >= 0);

ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_contingency_amount_nonnegative;
ALTER TABLE public.events
  ADD CONSTRAINT events_contingency_amount_nonnegative
  CHECK (contingency_amount IS NULL OR contingency_amount >= 0);

ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_projected_attendance_nonnegative;
ALTER TABLE public.events
  ADD CONSTRAINT events_projected_attendance_nonnegative
  CHECK (projected_attendance IS NULL OR projected_attendance >= 0);
