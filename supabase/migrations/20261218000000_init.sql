-- OpenCSArticles: preferências, artigos salvos e artigos lidos por usuário
-- Execute com psql ou no SQL Editor do Supabase.

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  preferred_subfields text[] not null default '{}',
  default_tab text not null default 'for-you'
    check (default_tab in ('for-you', 'recent', 'cited')),
  open_access_only boolean not null default false,
  from_year integer
    check (from_year is null or (from_year >= 1900 and from_year <= extract(year from now())::integer)),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_works (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  work_id text not null,
  work_snapshot jsonb not null default '{}'::jsonb,
  saved_at timestamptz not null default now(),
  unique (user_id, work_id)
);

create table if not exists public.read_works (
  user_id uuid not null references auth.users (id) on delete cascade,
  work_id text not null,
  read_at timestamptz not null default now(),
  primary key (user_id, work_id)
);

create index if not exists saved_works_user_saved_at_idx
  on public.saved_works (user_id, saved_at desc);

create index if not exists read_works_user_read_at_idx
  on public.read_works (user_id, read_at desc);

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

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row
  execute function public.set_updated_at();

alter table public.user_preferences enable row level security;
alter table public.saved_works enable row level security;
alter table public.read_works enable row level security;

drop policy if exists "user_preferences_owner" on public.user_preferences;
create policy "user_preferences_owner"
  on public.user_preferences
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "saved_works_owner" on public.saved_works;
create policy "saved_works_owner"
  on public.saved_works
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "read_works_owner" on public.read_works;
create policy "read_works_owner"
  on public.read_works
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.user_preferences from anon;
revoke all on public.saved_works from anon;
revoke all on public.read_works from anon;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.user_preferences to authenticated;
grant select, insert, update, delete on public.saved_works to authenticated;
grant select, insert, update, delete on public.read_works to authenticated;
grant usage, select on all sequences in schema public to authenticated;
