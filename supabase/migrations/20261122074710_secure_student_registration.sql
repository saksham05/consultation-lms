
-- Restrict direct writes to student profiles.
REVOKE INSERT, UPDATE
ON TABLE public.students
FROM authenticated;

-- Allow students to edit only their names.
GRANT UPDATE (first_name, last_name)
ON TABLE public.students
TO authenticated;

-- Student profile creation is handled by a controlled RPC.
CREATE OR REPLACE FUNCTION public.register_my_student_profile(
  p_first_name text,
  p_last_name text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := (SELECT auth.uid());
  v_email text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_first_name IS NULL
     OR p_last_name IS NULL
     OR length(trim(p_first_name)) NOT BETWEEN 1 AND 100
     OR length(trim(p_last_name)) NOT BETWEEN 1 AND 100
  THEN
    RAISE EXCEPTION 'Invalid student registration details';
  END IF;

  -- Serialize competing registrations for the same identity.
  PERFORM pg_advisory_xact_lock(
    hashtextextended(v_user_id::text, 0)
  );

  -- Read email from the trusted Auth record,
  -- not user-editable metadata.
  SELECT u.email
  INTO v_email
  FROM auth.users AS u
  WHERE u.id = v_user_id
    AND u.email_confirmed_at IS NOT NULL;

  IF v_email IS NULL THEN
    RAISE EXCEPTION 'Confirmed email required';
  END IF;

  -- Existing consultant accounts cannot become students.
  IF EXISTS (
    SELECT 1
    FROM public.consultants
    WHERE id = v_user_id
  ) THEN
    RAISE EXCEPTION 'Student registration unavailable';
  END IF;

  -- Never overwrite an existing student account.
  INSERT INTO public.students (
    id,
    first_name,
    last_name,
    contact_email
  )
  VALUES (
    v_user_id,
    trim(p_first_name),
    trim(p_last_name),
    v_email
  )
  ON CONFLICT (id) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.register_my_student_profile(
  text, text
) FROM PUBLIC;

REVOKE ALL ON FUNCTION public.register_my_student_profile(
  text, text
) FROM anon;

GRANT EXECUTE ON FUNCTION public.register_my_student_profile(
  text, text
) TO authenticated;
