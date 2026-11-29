-- Adds the optional passenger booking details shown in the booking sheet.
alter table public.bookings
  add column if not exists payment_method text not null default 'Cash',
  add column if not exists promo_code text,
  add column if not exists trip_notes text,
  add column if not exists rain_tip numeric(10,2) not null default 0,
  add column if not exists insurance_plus boolean not null default false;

alter table public.bookings
  add constraint bookings_rain_tip_nonnegative
  check (rain_tip >= 0);
