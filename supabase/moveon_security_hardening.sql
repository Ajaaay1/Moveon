-- Moveon security hardening migration.
-- Run this after moveon_setup.sql, moveon_booking_workflow.sql, and
-- moveon_driver_profile_update_policy.sql in the Supabase SQL Editor.
--
-- Drivers must be approved before going online or seeing/accepting open rides.
-- Drivers with an active assigned ride may still read/update that ride if they
-- go offline while completing it.

alter table public.driver_profiles
  add column if not exists verification_status text not null default 'pending';

alter table public.driver_profiles
  drop constraint if exists driver_profiles_verification_status_check;

alter table public.driver_profiles
  add constraint driver_profiles_verification_status_check
  check (verification_status in ('pending', 'approved', 'rejected'));

update public.driver_profiles
set is_online = false, auto_accept = false
where verification_status <> 'approved';

-- A driver may edit their own permitted fields, but cannot turn online unless
-- their application has been approved. Column grants still control which
-- fields can be changed by authenticated clients.
drop policy if exists "Drivers update own profile settings and registration"
  on public.driver_profiles;
create policy "Drivers update own profile settings and registration"
on public.driver_profiles
for update
to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'driver'
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'driver'
  )
  and (
    is_online = false
    or verification_status = 'approved'
  )
);

-- Changing license, plate, or vehicle details requires a fresh approval.
create or replace function private.reset_driver_approval_on_details_change()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  if new.license_id is distinct from old.license_id
    or new.plate_number is distinct from old.plate_number
    or new.vehicle_type is distinct from old.vehicle_type then
    new.verification_status := 'pending';
    new.is_online := false;
    new.auto_accept := false;
  end if;

  return new;
end;
$;

revoke all on function private.reset_driver_approval_on_details_change()
  from public, anon, authenticated;

drop trigger if exists reset_driver_approval_after_details_change
  on public.driver_profiles;
create trigger reset_driver_approval_after_details_change
before update of license_id, plate_number, vehicle_type
on public.driver_profiles
for each row
execute function private.reset_driver_approval_on_details_change();

-- Only approved and online drivers can discover unassigned requests.
drop policy if exists "Passengers and available drivers read bookings"
  on public.bookings;
create policy "Passengers and available drivers read bookings"
on public.bookings
for select
to authenticated
using (
  passenger_id = (select auth.uid())
  or driver_id = (select auth.uid())
  or (
    status = 'searching'
    and exists (
      select 1
      from public.profiles p
      join public.driver_profiles dp on dp.user_id = p.id
      where p.id = (select auth.uid())
        and p.role = 'driver'
        and dp.verification_status = 'approved'
        and dp.is_online = true
    )
  )
);

-- A driver can claim a searching booking only while approved and online.
-- An already-assigned driver may continue updating their own active ride
-- even if they go offline after accepting it.
drop policy if exists "Users update own or assigned bookings"
  on public.bookings;
create policy "Users update own or assigned bookings"
on public.bookings
for update
to authenticated
using (
  (
    passenger_id = (select auth.uid())
    and status = 'searching'
  )
  or (
    driver_id = (select auth.uid())
    and status in ('accepted', 'arrived', 'in_progress')
  )
  or (
    status = 'searching'
    and exists (
      select 1
      from public.profiles p
      join public.driver_profiles dp on dp.user_id = p.id
      where p.id = (select auth.uid())
        and p.role = 'driver'
        and dp.verification_status = 'approved'
        and dp.is_online = true
    )
  )
)
with check (
  (
    passenger_id = (select auth.uid())
    and status = 'cancelled'
    and driver_id is null
  )
  or (
    driver_id = (select auth.uid())
    and status in ('accepted', 'arrived', 'in_progress', 'completed')
    and exists (
      select 1
      from public.profiles p
      join public.driver_profiles dp on dp.user_id = p.id
      where p.id = (select auth.uid())
        and p.role = 'driver'
        and dp.verification_status = 'approved'
    )
  )
);

