-- Harley-Davidson Museum / 1903 Events OS
-- Run in the Supabase SQL Editor after organization, RBAC, and location_key migrations.
-- Adds a programming track on events plus an org-scoped sponsor directory.
-- Existing Kanban, vendors, budgets, and auth are unchanged.
-- Safe to re-run. If a previous attempt stopped on the staff-update guard,
-- run this whole file again.

-- ---------------------------------------------------------------------------
-- 1. Public vs private track
-- ---------------------------------------------------------------------------

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS event_track text;

-- The SQL editor has no auth.uid(), so events_enforce_staff_update() treats
-- the backfill as a staff edit and rejects it. Pause that guard for this
-- statement only, then turn it back on even if the update fails.
DO $$
DECLARE
  has_guard boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_events_rbac_staff'
      AND tgrelid = 'public.events'::regclass
      AND NOT tgisinternal
  ) INTO has_guard;

  IF has_guard THEN
    ALTER TABLE public.events DISABLE TRIGGER trg_events_rbac_staff;
  END IF;

  UPDATE public.events
  SET event_track = 'public'
  WHERE event_track IS NULL
     OR btrim(event_track) = ''
     OR event_track NOT IN ('public', 'private');

  IF has_guard THEN
    ALTER TABLE public.events ENABLE TRIGGER trg_events_rbac_staff;
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    IF has_guard THEN
      ALTER TABLE public.events ENABLE TRIGGER trg_events_rbac_staff;
    END IF;
    RAISE;
END $$;

ALTER TABLE public.events
  ALTER COLUMN event_track SET DEFAULT 'public';

ALTER TABLE public.events
  ALTER COLUMN event_track SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'events_event_track_check'
  ) THEN
    ALTER TABLE public.events
      ADD CONSTRAINT events_event_track_check
      CHECK (event_track IN ('public', 'private'));
  END IF;
END $$;

COMMENT ON COLUMN public.events.event_track IS
  'public = consumer programming; private = 1903 Events (weddings, corporate, rentals).';

-- ---------------------------------------------------------------------------
-- 2. Sponsors
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.sponsors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'prospect'
    CHECK (status IN ('prospect', 'active', 'renewal')),
  value NUMERIC NOT NULL DEFAULT 0 CHECK (value >= 0),
  contact_name TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sponsors_organization_id
  ON public.sponsors(organization_id);

CREATE TABLE IF NOT EXISTS public.event_sponsors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  sponsor_id UUID NOT NULL REFERENCES public.sponsors(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, sponsor_id)
);

CREATE INDEX IF NOT EXISTS idx_event_sponsors_event ON public.event_sponsors(event_id);
CREATE INDEX IF NOT EXISTS idx_event_sponsors_sponsor ON public.event_sponsors(sponsor_id);

CREATE OR REPLACE FUNCTION public.sponsors_set_organization()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  expected UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    IF NEW.organization_id IS NULL THEN
      RAISE EXCEPTION 'organization_id is required';
    END IF;
    RETURN NEW;
  END IF;

  expected := public.current_organization_id();
  IF expected IS NULL THEN
    RAISE EXCEPTION 'User has no organization membership';
  END IF;
  IF NEW.organization_id IS NULL THEN
    NEW.organization_id := expected;
  ELSIF NEW.organization_id IS DISTINCT FROM expected THEN
    RAISE EXCEPTION 'organization_id does not match your organization';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sponsors_set_organization ON public.sponsors;
CREATE TRIGGER trg_sponsors_set_organization
  BEFORE INSERT ON public.sponsors
  FOR EACH ROW
  EXECUTE FUNCTION public.sponsors_set_organization();

DROP TRIGGER IF EXISTS on_sponsors_updated ON public.sponsors;
CREATE TRIGGER on_sponsors_updated
  BEFORE UPDATE ON public.sponsors
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ---------------------------------------------------------------------------
-- 3. RLS
-- ---------------------------------------------------------------------------

ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_sponsors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Org members select sponsors" ON public.sponsors;
CREATE POLICY "Org members select sponsors"
  ON public.sponsors FOR SELECT TO authenticated
  USING (organization_id = public.current_organization_id());

DROP POLICY IF EXISTS "Managers insert sponsors" ON public.sponsors;
CREATE POLICY "Managers insert sponsors"
  ON public.sponsors FOR INSERT TO authenticated
  WITH CHECK (
    organization_id = public.current_organization_id()
    AND public.can_manage_events(auth.uid())
  );

DROP POLICY IF EXISTS "Managers update sponsors" ON public.sponsors;
CREATE POLICY "Managers update sponsors"
  ON public.sponsors FOR UPDATE TO authenticated
  USING (
    organization_id = public.current_organization_id()
    AND public.can_manage_events(auth.uid())
  )
  WITH CHECK (organization_id = public.current_organization_id());

DROP POLICY IF EXISTS "Managers delete sponsors" ON public.sponsors;
CREATE POLICY "Managers delete sponsors"
  ON public.sponsors FOR DELETE TO authenticated
  USING (
    organization_id = public.current_organization_id()
    AND public.can_manage_events(auth.uid())
  );

DROP POLICY IF EXISTS "Org select event_sponsors" ON public.event_sponsors;
CREATE POLICY "Org select event_sponsors"
  ON public.event_sponsors FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.events e
      INNER JOIN public.sponsors s ON s.id = event_sponsors.sponsor_id
      WHERE e.id = event_sponsors.event_id
        AND e.organization_id = public.current_organization_id()
        AND s.organization_id = e.organization_id
    )
  );

DROP POLICY IF EXISTS "Managers insert event_sponsors" ON public.event_sponsors;
CREATE POLICY "Managers insert event_sponsors"
  ON public.event_sponsors FOR INSERT TO authenticated
  WITH CHECK (
    public.can_manage_events(auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.events e
      INNER JOIN public.sponsors s ON s.id = event_sponsors.sponsor_id
      WHERE e.id = event_sponsors.event_id
        AND e.organization_id = public.current_organization_id()
        AND s.organization_id = e.organization_id
    )
  );

DROP POLICY IF EXISTS "Managers delete event_sponsors" ON public.event_sponsors;
CREATE POLICY "Managers delete event_sponsors"
  ON public.event_sponsors FOR DELETE TO authenticated
  USING (
    public.can_manage_events(auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.events e
      WHERE e.id = event_sponsors.event_id
        AND e.organization_id = public.current_organization_id()
    )
  );
