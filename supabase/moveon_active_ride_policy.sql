-- Allow drivers to finish a ride already assigned to them even if
-- their service category changes while the ride is active.
-- New ride claims still require a matching service_type in the USING policy.

DROP POLICY IF EXISTS "Users update own or assigned bookings"
  ON public.bookings;

CREATE POLICY "Users update own or assigned bookings"
ON public.bookings
FOR UPDATE
TO authenticated
USING (
  (
    passenger_id = (SELECT auth.uid())
    AND status = 'searching'
  )
  OR (
    driver_id = (SELECT auth.uid())
    AND status IN ('accepted', 'arrived', 'in_progress')
  )
  OR (
    status = 'searching'
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      JOIN public.driver_profiles dp ON dp.user_id = p.id
      WHERE p.id = (SELECT auth.uid())
        AND p.role = 'driver'
        AND dp.is_online = true
        AND dp.service_type = public.bookings.service
    )
  )
)
WITH CHECK (
  (
    passenger_id = (SELECT auth.uid())
    AND status = 'cancelled'
    AND driver_id IS NULL
  )
  OR (
    driver_id = (SELECT auth.uid())
    AND status IN ('accepted', 'arrived', 'in_progress', 'completed')
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role = 'driver'
    )
  )
);
