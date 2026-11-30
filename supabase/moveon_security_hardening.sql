-- Moveon security hardening and vehicle-category matching.
-- Run after moveon_setup.sql, moveon_booking_workflow.sql, and
-- moveon_driver_profile_update_policy.sql.

alter table public.driver_profiles
  add column if not exists service_type text not null default 'Motorcycle';

update public.driver_profiles
set service_type = case
  when lower(trim(service_type)) = 'car' then 'Car'
  else 'Motorcycle'
end
where service_type not in ('Motorcycle', 'Car');

alter table public.driver_profiles
  drop constraint if exists driver_profiles_service_type_check;
alter table public.driver_profiles
  add constraint driver_profiles_service_type_check
  check (service_type in ('Motorcycle', 'Car'));

create or replace function private.keep_driver_offline_when_service_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.service_type is distinct from old.service_type then
    new.is_online := false;
    new.auto_accept := false;
  end if;
  return new;
end;
$$;

revoke all on function private.keep_driver_offline_when_service_changes()
  from public, anon, authenticated;

drop trigger if exists keep_driver_offline_after_service_change
  on public.driver_profiles;
create trigger keep_driver_offline_after_service_change
before update of service_type on public.driver_profiles
for each row
execute function private.keep_driver_offline_when_service_changes();

revoke update on public.driver_profiles from authenticated;
grant update (license_id, plate_number, vehicle_type, service_type, is_online, auto_accept)
on public.driver_profiles to authenticated;

drop policy if exists "Drivers update own profile settings and registration"
  on public.driver_profiles;
create policy "Drivers update own profile settings and registration"
on public.driver_profiles
for update
to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'driver'
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'driver'
  )
);

drop policy if exists "Passengers and available drivers read bookings"
  on public.bookings;
drop policy if exists "Passengers and matching drivers read bookings"
  on public.bookings;
create policy "Passengers and matching drivers read bookings"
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
        and dp.is_online = true
        and dp.service_type = public.bookings.service
    )
  )
);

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
        and dp.is_online = true
        and dp.service_type = public.bookings.service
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
    )
  )
);
