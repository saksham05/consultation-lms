
-- Security hardening for the initial consultation LMS schema.
-- Append-only migration: do not modify previously applied migrations.

-- 1. Avoid recursive RLS lookups when consultants read student profiles.
-- SECURITY DEFINER allows this narrow existence check without evaluating
-- the consultations table's RLS policies recursively.
create or replace function public.is_assigned_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.consultations c
    join public.consultants staff
      on staff.id = c.consultant_id
    where c.student_id = p_student_id
      and c.consultant_id = (select auth.uid())
      and staff.is_active = true
  );
$$;

revoke all on function public.is_assigned_student(uuid)
from public, anon;

grant execute on function public.is_assigned_student(uuid)
to authenticated;

drop policy if exists students_read on public.students;

create policy students_read
on public.students
for select
to authenticated
using (
  id = (select auth.uid())
  or (select public.current_consultant_role()) in ('owner', 'admin')
  or (select public.is_assigned_student(id))
);

-- 2. Limit columns accessible through the consultant directory.
-- The API will additionally project only the name and ID.
revoke select on public.consultants from authenticated;

grant select (
  id,
  first_name,
  last_name,
  is_active
) on public.consultants to authenticated;

-- 3. Only active students may change their consultations.
drop policy if exists consultations_student_edit
on public.consultations;

create policy consultations_student_edit
on public.consultations
for update
to authenticated
using (
  student_id = (select auth.uid())
  and exists (
    select 1
    from public.students s
    where s.id = (select auth.uid())
      and s.is_active = true
  )
)
with check (
  student_id = (select auth.uid())
  and exists (
    select 1
    from public.students s
    where s.id = (select auth.uid())
      and s.is_active = true
  )
);

-- 4. Enforce consultation lifecycle rules.
create or replace function public.guard_consultation_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.student_id is distinct from old.student_id
     or new.consultant_id is distinct from old.consultant_id then
    raise exception 'Consultation ownership and assignment cannot change';
  end if;

  if old.status = 'cancelled' then
    raise exception 'Cancelled consultations cannot be modified';
  end if;

  if new.status = 'cancelled' then
    if old.status <> 'scheduled'
       or new.scheduled_at is distinct from old.scheduled_at
       or new.reason is distinct from old.reason then
      raise exception 'Only scheduled consultations can be cancelled';
    end if;

  elsif new.status = 'completed' then
    if new.scheduled_at is distinct from old.scheduled_at
       or new.reason is distinct from old.reason then
      raise exception 'Completion cannot modify booking details';
    end if;

  elsif new.status = 'scheduled' then
    if old.status = 'completed' then
      if new.scheduled_at is distinct from old.scheduled_at
         or new.reason is distinct from old.reason then
        raise exception 'Reopening cannot modify booking details';
      end if;
    elsif old.status = 'scheduled' then
      if new.scheduled_at is distinct from old.scheduled_at
         and new.scheduled_at <= now() then
        raise exception 'Rescheduled time must be in the future';
      end if;
    end if;

  else
    raise exception 'Invalid consultation status';
  end if;

  return new;
end;
$$;
