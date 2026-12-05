create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_email text := coalesce(new.email, '');
begin
  insert into public.profiles (id, email, full_name, role, created_at, updated_at)
  values (
    new.id,
    normalized_email,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(split_part(normalized_email, '@', 1), ''),
      'Utilisateur'
    ),
    case when lower(normalized_email) = 'archyve@gmail.com' then 'Admin' else 'user' end,
    now(),
    now()
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = case
        when public.profiles.full_name is null or public.profiles.full_name = ''
        then excluded.full_name
        else public.profiles.full_name
      end,
      updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.profiles (id, email, full_name, role)
select
  users.id,
  coalesce(users.email, ''),
  coalesce(
    nullif(users.raw_user_meta_data ->> 'full_name', ''),
    nullif(split_part(coalesce(users.email, ''), '@', 1), ''),
    'Utilisateur'
  ),
  case when lower(coalesce(users.email, '')) = 'archyve@gmail.com' then 'Admin' else 'user' end
from auth.users as users
on conflict (id) do update
set email = excluded.email,
    full_name = case
      when public.profiles.full_name is null or public.profiles.full_name = ''
      then excluded.full_name
      else public.profiles.full_name
    end,
    updated_at = now();

alter table public.profiles enable row level security;

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and lower(role) = 'admin'
  );
$$;

drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles
for select using (id = auth.uid() or public.is_admin_user());

drop policy if exists profiles_self_insert on public.profiles;
create policy profiles_self_insert on public.profiles
for insert with check (
  (id = auth.uid() and lower(role) = 'user')
  or public.is_admin_user()
);

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles
for update using (id = auth.uid() or public.is_admin_user())
with check (id = auth.uid() or public.is_admin_user());

grant select, insert, update on public.profiles to authenticated;
