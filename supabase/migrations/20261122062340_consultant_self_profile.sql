
-- Allow an authenticated consultant to retrieve only
-- their own active consultant profile.
--
-- This function does not accept a user ID.
-- It always uses the identity from the verified JWT.

CREATE OR REPLACE FUNCTION public.get_my_consultant_profile()
RETURNS TABLE (
  id uuid,
  first_name text,
  last_name text,
  contact_email text,
  role text,
  is_active boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT
    c.id,
    c.first_name,
    c.last_name,
    c.contact_email,
    c.role::text,
    c.is_active
  FROM public.consultants AS c
  WHERE c.id = (SELECT auth.uid())
    AND c.is_active = true
  LIMIT 1;
$function$;

-- PostgreSQL functions may otherwise be executable
-- by PUBLIC by default.
REVOKE ALL ON FUNCTION public.get_my_consultant_profile()
FROM PUBLIC;

REVOKE ALL ON FUNCTION public.get_my_consultant_profile()
FROM anon;

GRANT EXECUTE ON FUNCTION public.get_my_consultant_profile()
TO authenticated;
