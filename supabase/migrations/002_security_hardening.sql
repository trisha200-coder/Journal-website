-- Security hardening migration (idempotent: safe to run in Supabase SQL Editor)

-- 1. Revoke any anonymous direct table access; authenticated users remain gated by RLS
revoke all on public.profiles from anon;
revoke all on public.journal_entries from anon;

-- 2. Enforce reasonable column length bounds at the database layer
alter table public.profiles
  drop constraint if exists profiles_name_length_check,
  add constraint profiles_name_length_check check (name is null or char_length(name) <= 60);

alter table public.journal_entries
  drop constraint if exists journal_entries_content_length_check,
  add constraint journal_entries_content_length_check check (char_length(content) <= 50000);

-- 3. Lock function search_path to avoid search_path hijacking
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
