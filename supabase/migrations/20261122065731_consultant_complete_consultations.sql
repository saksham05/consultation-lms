
-- Allow an active consultant to update only consultations
-- assigned to their own authenticated account.
--
-- The update guard trigger must independently enforce
-- which status transitions and field changes are allowed.

CREATE POLICY consultations_consultant_complete
ON public.consultations
FOR UPDATE
TO authenticated
USING (
  consultant_id = (SELECT auth.uid())
  AND status = 'scheduled'
  AND EXISTS (
    SELECT 1
    FROM public.consultants c
    WHERE c.id = (SELECT auth.uid())
      AND c.is_active = true
  )
)
WITH CHECK (
  consultant_id = (SELECT auth.uid())
  AND status = 'completed'
  AND EXISTS (
    SELECT 1
    FROM public.consultants c
    WHERE c.id = (SELECT auth.uid())
      AND c.is_active = true
  )
);
