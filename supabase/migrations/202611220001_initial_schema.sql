-- Initial schema. Apply to a Supabase project with Auth enabled.
create extension if not exists pgcrypto;

create table public.students (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null check (length(btrim(first_name)) between 1 and 100),
  last_name text not null check (length(btrim(last_name)) between 1 and 100),
  contact_email text not null check (length(btrim(contact_email)) between 3 and 320),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consultants (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null check (length(btrim(first_name)) between 1 and 100),
  last_name text not null check (length(btrim(last_name)) between 1 and 100),
  contact_email text not null check (length(btrim(contact_email)) between 3 and 320),
  role text not null default 'manager' check (role in ('owner','admin','manager')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete restrict,
  consultant_id uuid not null references public.consultants(id) on delete restrict,
  reason text not null check (length(btrim(reason)) between 1 and 2000),
  scheduled_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index consultations_student_schedule_idx on public.consultations(student_id, scheduled_at desc);
create index consultations_consultant_schedule_idx on public.consultations(consultant_id, scheduled_at desc);
create index consultations_schedule_idx on public.consultations(scheduled_at desc);

create function public.set_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end; $$;
create trigger students_updated_at before update on public.students for each row execute function public.set_updated_at();
create trigger consultants_updated_at before update on public.consultants for each row execute function public.set_updated_at();
create trigger consultations_updated_at before update on public.consultations for each row execute function public.set_updated_at();
