-- Run this migration in the Moveon Supabase SQL Editor.
-- Shares the assigned driver's live coordinates through the passenger's own booking row.

alter table public.bookings
  add column if not exists driver_latitude double precision,
  add column if not exists driver_longitude double precision,
  add column if not exists driver_location_updated_at timestamptz;

-- The existing booking update policy already limits active booking updates
-- to the assigned driver. This grants that driver permission to update only
-- the three live-location columns in addition to the existing status fields.
grant update (
  driver_latitude,
  driver_longitude,
  driver_location_updated_at
) on public.bookings to authenticated;
