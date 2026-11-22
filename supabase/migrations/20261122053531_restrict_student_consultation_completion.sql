
CREATE OR REPLACE FUNCTION public.guard_consultation_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  IF NEW.student_id IS DISTINCT FROM OLD.student_id
     OR NEW.consultant_id IS DISTINCT FROM OLD.consultant_id THEN
    RAISE EXCEPTION
      'Consultation ownership and assignment cannot change';
  END IF;

  -- Students may not complete or reopen consultations.
  IF (SELECT auth.uid()) = OLD.student_id
     AND (
       NEW.status = 'completed'
       OR OLD.status = 'completed'
     ) THEN
    RAISE EXCEPTION
      'Students cannot complete or reopen consultations';
  END IF;

  IF OLD.status = 'cancelled' THEN
    RAISE EXCEPTION
      'Cancelled consultations cannot be modified';
  END IF;

  IF NEW.status = 'cancelled' THEN
    IF OLD.status <> 'scheduled'
       OR NEW.scheduled_at IS DISTINCT FROM OLD.scheduled_at
       OR NEW.reason IS DISTINCT FROM OLD.reason THEN
      RAISE EXCEPTION
        'Only scheduled consultations can be cancelled';
    END IF;

  ELSIF NEW.status = 'completed' THEN
    IF NEW.scheduled_at IS DISTINCT FROM OLD.scheduled_at
       OR NEW.reason IS DISTINCT FROM OLD.reason THEN
      RAISE EXCEPTION
        'Completion cannot modify booking details';
    END IF;

  ELSIF NEW.status = 'scheduled' THEN
    IF OLD.status = 'completed' THEN
      IF NEW.scheduled_at IS DISTINCT FROM OLD.scheduled_at
         OR NEW.reason IS DISTINCT FROM OLD.reason THEN
        RAISE EXCEPTION
          'Reopening cannot modify booking details';
      END IF;

    ELSIF OLD.status = 'scheduled' THEN
      IF NEW.scheduled_at IS DISTINCT FROM OLD.scheduled_at
         AND NEW.scheduled_at <= now() THEN
        RAISE EXCEPTION
          'Rescheduled time must be in the future';
      END IF;
    END IF;

  ELSE
    RAISE EXCEPTION 'Invalid consultation status';
  END IF;

  RETURN NEW;
END;
$function$;
