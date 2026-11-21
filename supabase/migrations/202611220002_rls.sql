-- RLS: authenticated user context, never a browser-supplied role.
-- Consultant profiles are provisioned through a trusted administrative workflow.
create function public.current_consultant_role() returns text
language sql stable security definer set search_path = '' as $$
  select c.role from public.consultants c
  where c.id = (select auth.uid()) and c.is_active = true
$$;
revoke all on function public.current_consultant_role() from public, anon;
grant execute on function public.current_consultant_role() to authenticated;

alter table public.students enable row level security;
alter table public.consultants enable row level security;
alter table public.consultations enable row level security;

revoke all on public.students, public.consultants, public.consultations from anon, authenticated;
grant select on public.students, public.consultants, public.consultations to authenticated;
grant insert on public.students, public.consultations to authenticated;
grant update (first_name, last_name, contact_email) on public.students to authenticated;
grant update (reason, scheduled_at, status) on public.consultations to authenticated;

create policy students_read on public.students for select to authenticated using (
  id = (select auth.uid())
  or (select public.current_consultant_role()) in ('owner','admin')
  or exists (select 1 from public.consultations c where c.student_id = students.id and c.consultant_id = (select auth.uid()))
);
create policy students_signup on public.students for insert to authenticated
  with check (id = (select auth.uid()));
create policy students_edit_self on public.students for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- All signed-in users may discover active consultants for booking.
-- For privacy, API responses should return only public directory fields.
create policy consultants_directory on public.consultants for select to authenticated using (
  is_active = true or id = (select auth.uid())
  or (select public.current_consultant_role()) in ('owner','admin')
);

create policy consultations_read on public.consultations for select to authenticated using (
  student_id = (select auth.uid())
  or (consultant_id = (select auth.uid()) and (select public.current_consultant_role()) is not null)
  or (select public.current_consultant_role()) in ('owner','admin')
);
create policy consultations_book on public.consultations for insert to authenticated with check (
  student_id = (select auth.uid())
  and status = 'scheduled'
  and scheduled_at > now()
  and exists (select 1 from public.students s where s.id = (select auth.uid()) and s.is_active)
  and exists (select 1 from public.consultants c where c.id = consultant_id and c.is_active)
);
create policy consultations_student_edit on public.consultations for update to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()));

-- Enforce transitions in the database as well as the API, because direct
-- Supabase requests otherwise bypass service-layer transition validation.
create function public.guard_consultation_update() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.student_id is distinct from old.student_id or new.consultant_id is distinct from old.consultant_id then
    raise exception 'Consultation ownership and consultant assignment cannot be changed';
  end if;
  if old.status = 'cancelled' then
    raise exception 'Cancelled consultations cannot be modified';
  end if;
  if new.status = 'cancelled' then
    if new.scheduled_at is distinct from old.scheduled_at or new.reason is distinct from old.reason then
      raise exception 'Cancellation cannot also reschedule or edit reason';
    end if;
  elsif new.status not in ('scheduled', 'completed') then
    raise exception 'Invalid status transition';
  end if;
  if new.scheduled_at is distinct from old.scheduled_at and (old.status <> 'scheduled' or new.status <> 'scheduled' or new.scheduled_at <= now()) then
    raise exception 'Only future scheduled consultations may be rescheduled';
  end if;
  return new;
end; $$;
create trigger consultations_guard_update before update on public.consultations
for each row execute function public.guard_consultation_update();

-- Explicitly no client UPDATE/INSERT/DELETE grants on consultants.
-- Owner provisioning/reassignment requires a separate, trusted admin workflow.
