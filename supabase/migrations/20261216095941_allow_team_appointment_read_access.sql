-- Give every active staff member read access to appointments.
drop policy if exists "appointments: view" on public.appointments;
create policy "appointments: view"
  on public.appointments for select to authenticated
  using ((select public.my_role()) is not null);
