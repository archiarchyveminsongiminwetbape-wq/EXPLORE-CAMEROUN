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
set search_path = public, auth
as $$
begin
  insert into public.profiles (
    id,
    email,
    full_name,
    role,
    created_at,
    updated_at
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', 'ARCHYVE'),
    case
      when lower(coalesce(new.email, '')) = 'archyve@gmail.com' then 'Admin'
      else 'user'
    end,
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

insert into public.profiles (id, email, full_name, role, created_at, updated_at)
select
  id,
  email,
  'ARCHYVE',
  'Admin',
  now(),
  now()
from auth.users
where lower(coalesce(email, '')) = 'archyve@gmail.com'
on conflict (id) do update
set
  email = excluded.email,
  full_name = 'ARCHYVE',
  role = 'Admin',
  updated_at = now();

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if tg_op = 'UPDATE' and new.role is distinct from old.role then
    if current_user not in ('postgres', 'service_role') and not public.is_admin_user() then
      new.role := old.role;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
before update on public.profiles
for each row execute function public.protect_profile_role();

create table if not exists public.partner_profiles (
  id text primary key,
  user_id uuid unique references auth.users(id) on delete cascade,
  company_name text,
  is_verified boolean not null default false,
  phone text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.destinations (
  id text primary key,
  name text not null,
  description text,
  region text,
  latitude double precision,
  longitude double precision,
  cover_image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.listings (
  id text primary key,
  partner_id text not null references public.partner_profiles(id) on delete cascade,
  destination_id text references public.destinations(id) on delete set null,
  type text not null,
  title text not null,
  description text,
  price_per_unit double precision not null default 0,
  currency text not null default 'XAF',
  capacity integer not null default 1,
  rating_avg double precision not null default 0,
  review_count integer not null default 0,
  is_active boolean not null default true,
  amenities text,
  cancellation_policy text not null default 'moderate',
  rules text,
  min_booking_duration integer,
  max_booking_duration integer,
  check_in_time text,
  check_out_time text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.listing_images (
  id text primary key,
  listing_id text not null references public.listings(id) on delete cascade,
  file_name text,
  file_url text not null,
  is_cover boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.availability_calendar (
  id text primary key,
  listing_id text not null references public.listings(id) on delete cascade,
  date timestamptz not null,
  is_available boolean not null default true,
  stock integer not null default 1,
  price double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint availability_calendar_unique_listing_date unique (listing_id, date)
);

create table if not exists public.listing_promotions (
  id text primary key,
  listing_id text not null references public.listings(id) on delete cascade,
  title text not null,
  discount_percent integer not null check (discount_percent between 1 and 90),
  starts_on date not null,
  ends_on date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint listing_promotions_valid_period check (ends_on >= starts_on)
);

create table if not exists public.partner_accounts (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  partner_id text not null unique references public.partner_profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_partner_profile_owner(partner_key text)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.partner_accounts account
    join public.profiles profile on profile.id::text = account.auth_user_id::text
    where account.partner_id = partner_key
      and account.auth_user_id = auth.uid()
      and lower(profile.role) = 'owner'
  );
$$;

create or replace function public.is_partner_listing_owner(listing_key text)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.listings listing
    join public.partner_accounts account on account.partner_id = listing.partner_id
    join public.profiles profile on profile.id::text = account.auth_user_id::text
    where listing.id = listing_key
      and account.auth_user_id = auth.uid()
      and lower(profile.role) = 'owner'
  );
$$;

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.profiles profile
    where profile.id::text = auth.uid()::text
      and lower(profile.role) = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.partner_profiles enable row level security;
alter table public.partner_accounts enable row level security;
alter table public.listings enable row level security;
alter table public.availability_calendar enable row level security;
alter table public.listing_promotions enable row level security;

drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles
for select using (id = auth.uid() or public.is_admin_user());

drop policy if exists profiles_self_insert on public.profiles;
create policy profiles_self_insert on public.profiles
for insert with check (id = auth.uid() or public.is_admin_user());

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles
for update using (id = auth.uid() or public.is_admin_user())
with check (id = auth.uid() or public.is_admin_user());

drop policy if exists partner_profiles_owner_read on public.partner_profiles;
create policy partner_profiles_owner_read on public.partner_profiles
for select using (public.is_partner_profile_owner(id) or public.is_admin_user());

drop policy if exists partner_accounts_owner_read on public.partner_accounts;
create policy partner_accounts_owner_read on public.partner_accounts
for select using (auth_user_id = auth.uid() or public.is_admin_user());

drop policy if exists listings_public_or_owner_read on public.listings;
create policy listings_public_or_owner_read on public.listings
for select using (is_active or public.is_partner_listing_owner(id) or public.is_admin_user());

drop policy if exists listings_owner_insert on public.listings;
create policy listings_owner_insert on public.listings
for insert with check (public.is_partner_profile_owner(partner_id) or public.is_admin_user());

drop policy if exists listings_owner_update on public.listings;
create policy listings_owner_update on public.listings
for update using (public.is_partner_listing_owner(id) or public.is_admin_user())
with check (public.is_partner_profile_owner(partner_id) or public.is_admin_user());

drop policy if exists listings_owner_delete on public.listings;
create policy listings_owner_delete on public.listings
for delete using (public.is_partner_listing_owner(id) or public.is_admin_user());

drop policy if exists availability_public_or_owner_read on public.availability_calendar;
create policy availability_public_or_owner_read on public.availability_calendar
for select using (
  public.is_partner_listing_owner(listing_id)
  or public.is_admin_user()
  or exists (select 1 from public.listings listing where listing.id = listing_id and listing.is_active)
);

drop policy if exists availability_owner_insert on public.availability_calendar;
create policy availability_owner_insert on public.availability_calendar
for insert with check (public.is_partner_listing_owner(listing_id) or public.is_admin_user());

drop policy if exists availability_owner_update on public.availability_calendar;
create policy availability_owner_update on public.availability_calendar
for update using (public.is_partner_listing_owner(listing_id) or public.is_admin_user())
with check (public.is_partner_listing_owner(listing_id) or public.is_admin_user());

drop policy if exists availability_owner_delete on public.availability_calendar;
create policy availability_owner_delete on public.availability_calendar
for delete using (public.is_partner_listing_owner(listing_id) or public.is_admin_user());

drop policy if exists promotions_public_or_owner_read on public.listing_promotions;
create policy promotions_public_or_owner_read on public.listing_promotions
for select using (
  public.is_partner_listing_owner(listing_id)
  or public.is_admin_user()
  or exists (select 1 from public.listings listing where listing.id = listing_id and listing.is_active)
);

drop policy if exists promotions_owner_insert on public.listing_promotions;
create policy promotions_owner_insert on public.listing_promotions
for insert with check (public.is_partner_listing_owner(listing_id) or public.is_admin_user());

drop policy if exists promotions_owner_update on public.listing_promotions;
create policy promotions_owner_update on public.listing_promotions
for update using (public.is_partner_listing_owner(listing_id) or public.is_admin_user())
with check (public.is_partner_listing_owner(listing_id) or public.is_admin_user());

drop policy if exists promotions_owner_delete on public.listing_promotions;
create policy promotions_owner_delete on public.listing_promotions
for delete using (public.is_partner_listing_owner(listing_id) or public.is_admin_user());

grant select, insert, update on public.profiles to authenticated;
grant select on public.partner_accounts, public.partner_profiles to authenticated;
grant select, insert, update, delete on public.listings to authenticated;
grant select on public.listings to anon;
grant select, insert, update, delete on public.availability_calendar to authenticated;
grant select on public.availability_calendar to anon;
grant select, insert, update, delete on public.listing_promotions to authenticated;
grant select on public.listing_promotions to anon;