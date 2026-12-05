create table if not exists public.price_confirmations (
  id text primary key,
  customer_id uuid not null references auth.users(id) on delete cascade,
  listing_id text not null references public.listings(id) on delete cascade,
  partner_id text not null references public.partner_profiles(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  quantity integer not null default 1 check (quantity > 0),
  confirmed_unit_price numeric(12,2),
  confirmed_total_price numeric(12,2),
  currency text not null default 'XAF',
  status text not null default 'pending'
    check (status in ('pending', 'verified', 'expired', 'rejected')),
  source text not null default 'manual'
    check (source in ('manual', 'partner_api', 'partner_portal', 'central_team')),
  requested_at timestamptz not null default now(),
  verified_at timestamptz,
  expires_at timestamptz,
  verified_by uuid references auth.users(id),
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint price_confirmation_dates_valid check (end_date >= start_date)
);

create index if not exists price_confirmations_lookup
  on public.price_confirmations (listing_id, start_date, end_date, status);

alter table public.price_confirmations enable row level security;

drop policy if exists price_confirmations_partner_read on public.price_confirmations;
create policy price_confirmations_partner_read on public.price_confirmations
for select using (
  public.is_partner_profile_owner(partner_id)
  or public.is_admin_user()
);

drop policy if exists price_confirmations_customer_insert on public.price_confirmations;
create policy price_confirmations_customer_insert on public.price_confirmations
for insert with check (
  customer_id = auth.uid()
  and status = 'pending'
  and confirmed_unit_price is null
  and confirmed_total_price is null
  and verified_at is null
  and expires_at is null
);

drop policy if exists price_confirmations_partner_update on public.price_confirmations;
create policy price_confirmations_partner_update on public.price_confirmations
for update using (
  public.is_partner_profile_owner(partner_id)
  or public.is_admin_user()
)
with check (
  public.is_partner_profile_owner(partner_id)
  or public.is_admin_user()
);

drop policy if exists price_confirmations_customer_read on public.price_confirmations;
create policy price_confirmations_customer_read on public.price_confirmations
for select using (customer_id = auth.uid());

grant select, insert, update on public.price_confirmations to authenticated;
