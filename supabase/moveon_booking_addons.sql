-- Booking add-ons and promo-code lookup for the Moveon NINO branch.
-- The same schema changes are applied to the connected "mob on" project.

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS base_fare numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS promo_discount numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS raincoat_requested boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS raincoat_fee numeric(10,2) NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.bookings'::regclass
      AND conname = 'bookings_base_fare_nonnegative'
  ) THEN
    ALTER TABLE public.bookings
      ADD CONSTRAINT bookings_base_fare_nonnegative CHECK (base_fare >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.bookings'::regclass
      AND conname = 'bookings_promo_discount_nonnegative'
  ) THEN
    ALTER TABLE public.bookings
      ADD CONSTRAINT bookings_promo_discount_nonnegative
      CHECK (promo_discount >= 0 AND promo_discount <= base_fare);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.bookings'::regclass
      AND conname = 'bookings_rain_tip_allowed_amounts'
  ) THEN
    ALTER TABLE public.bookings
      ADD CONSTRAINT bookings_rain_tip_allowed_amounts
      CHECK (rain_tip IN (0, 20, 30, 50, 100));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.bookings'::regclass
      AND conname = 'bookings_raincoat_fee_consistent'
  ) THEN
    ALTER TABLE public.bookings
      ADD CONSTRAINT bookings_raincoat_fee_consistent
      CHECK (
        (raincoat_requested = true AND raincoat_fee = 19)
        OR (raincoat_requested = false AND raincoat_fee = 0)
      );
  END IF;
END;
$$;

CREATE TABLE IF NOT EXISTS public.promo_codes (
  code text PRIMARY KEY,
  discount_type text NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  discount_value numeric(10,2) NOT NULL CHECK (discount_value > 0),
  is_active boolean NOT NULL DEFAULT true,
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT promo_codes_code_format CHECK (
    code = upper(trim(code)) AND code ~ '^[A-Z0-9_-]{3,30}$'
  ),
  CONSTRAINT promo_codes_percent_limit CHECK (
    discount_type <> 'percent' OR discount_value <= 100
  ),
  CONSTRAINT promo_codes_expiry_after_start CHECK (
    expires_at IS NULL OR expires_at > starts_at
  )
);

ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.promo_codes FROM anon, authenticated;
GRANT SELECT ON TABLE public.promo_codes TO authenticated;

DROP POLICY IF EXISTS "Passengers can read active promo codes" ON public.promo_codes;
CREATE POLICY "Passengers can read active promo codes"
ON public.promo_codes
FOR SELECT
TO authenticated
USING (
  is_active = true
  AND starts_at <= now()
  AND (expires_at IS NULL OR expires_at > now())
);

GRANT SELECT, INSERT ON TABLE public.bookings TO authenticated;
