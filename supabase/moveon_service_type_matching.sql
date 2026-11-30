-- Match open ride requests to the service category selected by each driver.
-- Existing driver profiles default to Motorcycle; new drivers choose Motorcycle or Car.

ALTER TABLE public.driver_profiles
  ADD COLUMN IF NOT EXISTS service_type text NOT NULL DEFAULT 'Motorcycle';

UPDATE public.driver_profiles
SET service_type = CASE
  WHEN lower(trim(service_type)) = 'car' THEN 'Car'
  ELSE 'Motorcycle'
END
WHERE service_type NOT IN ('Motorcycle', 'Car');

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.driver_profiles'::regclass
      AND conname = 'driver_profiles_service_type_check'
  ) THEN
    ALTER TABLE public.driver_profiles
      ADD CONSTRAINT driver_profiles_service_type_check
      CHECK (service_type IN ('Motorcycle', 'Car'));
  END IF;
END;
$$;

REVOKE UPDATE ON public.driver_profiles FROM authenticated;
GRANT UPDATE (license_id, plate_number, vehicle_type, service_type, is_online, auto_accept)
ON public.driver_profiles TO authenticated;

CREATE OR REPLACE FUNCTION private.keep_driver_offline_when_service_changes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.service_type IS DISTINCT FROM OLD.service_type THEN
    NEW.is_online := false;
    NEW.auto_accept := false;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.keep_driver_offline_when_service_changes()
  FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS keep_driver_offline_after_service_change
  ON public.driver_profiles;
CREATE TRIGGER keep_driver_offline_after_service_change
BEFORE UPDATE OF service_type ON public.driver_profiles
FOR EACH ROW
EXECUTE FUNCTION private.keep_driver_offline_when_service_changes();

DROP POLICY IF EXISTS "Passengers and available drivers read bookings"
  ON public.bookings;
CREATE POLICY "Passengers and matching drivers read bookings"
ON public.bookings FOR SELECT TO authenticated
USING (
  passenger_id = (SELECT auth.uid())
  OR driver_id = (SELECT auth.uid())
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
);

DROP POLICY IF EXISTS "Users update own or assigned bookings"
  ON public.bookings;
CREATE POLICY "Users update own or assigned bookings"
ON public.bookings FOR UPDATE TO authenticated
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
      JOIN public.driver_profiles dp ON dp.user_id = p.id
      WHERE p.id = (SELECT auth.uid())
        AND p.role = 'driver'
    )
  )
);
