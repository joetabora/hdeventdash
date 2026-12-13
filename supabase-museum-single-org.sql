-- Demo lock: one campus name for the Harley-Davidson Museum.
-- Run in the Supabase SQL Editor. Does not delete West Bend or any events.
-- The app no longer shows an organization switcher. This renames the oldest
-- organization, which is the one the seed and the original Milwaukee data use.
-- If you are signed into a different organization, also run the optional
-- metadata update below so row-level security follows the museum campus.
-- Then sign out and back in so the browser drops any old campus cookie.

UPDATE public.organizations
SET name = 'Harley-Davidson Museum'
WHERE id = (
  SELECT id
  FROM public.organizations
  ORDER BY created_at ASC
  LIMIT 1
);

-- Optional: point every user's active organization at that campus.
-- Skip this if you still need a second organization for real work.
UPDATE auth.users
SET raw_user_meta_data = jsonb_set(
  COALESCE(raw_user_meta_data, '{}'::jsonb),
  '{active_organization_id}',
  to_jsonb((
    SELECT id::text
    FROM public.organizations
    ORDER BY created_at ASC
    LIMIT 1
  ))
)
WHERE raw_user_meta_data ? 'active_organization_id'
   OR EXISTS (
     SELECT 1
     FROM public.organization_members om
     WHERE om.user_id = auth.users.id
   );
