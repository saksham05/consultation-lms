-- Prevent an Auth identity from being both a student and consultant.
-- Security definer allows the trigger to check both tables
-- independently of the caller's RLS visibility.

create or replace function public.enforce_account_type_separation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Serialize concurrent attempts to create profiles for the same user.
  perform pg_advisory_xact_lock(
    hashtextextended(new.id::text, 0)
  );

  if tg_table_name = 'students' then
    if exists (
      select 1
      from public.consultants
      where id = new.id
    ) then
      raise exception
        'An account cannot be both a student and consultant';
    end if;

  elsif tg_table_name = 'consultants' then
    if exists (
      select 1
      from public.students
      where id = new.id
    ) then
      raise exception
        'An account cannot be both a student and consultant';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_account_type_separation()
from public, anon, authenticated;

drop trigger if exists students_account_type_guard
on public.students;

create trigger students_account_type_guard
before insert or update of id
on public.students
for each row
execute function public.enforce_account_type_separation();

drop trigger if exists consultants_account_type_guard
on public.consultants;

create trigger consultants_account_type_guard
before insert or update of id
on public.consultants
for each row
execute function public.enforce_account_type_separation();