alter table public.price_confirmations
  add column if not exists guest_count integer not null default 1,
  add column if not exists room_type text not null default 'standard';

alter table public.price_confirmations
  add constraint price_confirmations_guest_count_positive check (guest_count > 0),
  add constraint price_confirmations_room_type_valid
    check (room_type in ('standard', 'deluxe', 'suite', 'family'));

create table if not exists public.reservation_requests (
  id text primary key,
  price_confirmation_id text not null references public.price_confirmations(id) on delete restrict,
  customer_id uuid not null references auth.users(id) on delete cascade,
  partner_id text not null references public.partner_profiles(id) on delete cascade,
  listing_id text not null references public.listings(id) on delete cascade,
  guest_name text not null,
  guest_email text not null,
  start_date date not null,
  end_date date not null,
  room_count integer not null check (room_count > 0),
  guest_count integer not null check (guest_count > 0),
  room_type text not null check (room_type in ('standard', 'deluxe', 'suite', 'family')),
  confirmed_total_price numeric(12, 2) not null check (confirmed_total_price > 0),
  currency text not null default 'XAF',
  notes text,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'rejected')),
  rejection_reason text,
  confirmed_at timestamptz,
  confirmed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reservation_requests_dates_valid check (end_date > start_date)
);

create index if not exists reservation_requests_partner_status
  on public.reservation_requests (partner_id, status, created_at desc);

create index if not exists reservation_requests_customer
  on public.reservation_requests (customer_id, created_at desc);

alter table public.reservation_requests enable row level security;

create policy reservation_requests_participant_read on public.reservation_requests
for select using (
  customer_id = auth.uid()
  or public.is_partner_profile_owner(partner_id)
  or public.is_admin_user()
);

create policy reservation_requests_customer_insert on public.reservation_requests
for insert with check (
  customer_id = auth.uid()
  and status = 'pending'
  and confirmed_at is null
  and confirmed_by is null
  and exists (
    select 1
    from public.price_confirmations confirmation
    where confirmation.id = reservation_requests.price_confirmation_id
      and confirmation.customer_id = reservation_requests.customer_id
      and confirmation.partner_id = reservation_requests.partner_id
      and confirmation.listing_id = reservation_requests.listing_id
      and confirmation.start_date = reservation_requests.start_date
      and confirmation.end_date = reservation_requests.end_date
      and confirmation.quantity = reservation_requests.room_count
      and confirmation.guest_count = reservation_requests.guest_count
      and confirmation.room_type = reservation_requests.room_type
      and confirmation.confirmed_total_price = reservation_requests.confirmed_total_price
      and confirmation.currency = reservation_requests.currency
      and confirmation.status = 'verified'
      and confirmation.expires_at > now()
  )
);

grant select, insert on public.reservation_requests to authenticated;

create or replace function public.respond_to_reservation_request(
  request_key text,
  approve boolean,
  rejection_note text default null
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  request_row public.reservation_requests%rowtype;
begin
  select *
  into request_row
  from public.reservation_requests
  where id = request_key
  for update;

  if not found then
    raise exception 'Reservation request not found';
  end if;

  if not (
    public.is_partner_profile_owner(request_row.partner_id)
    or public.is_admin_user()
  ) then
    raise exception 'Not authorized to respond to this reservation request';
  end if;

  if request_row.status <> 'pending' then
    raise exception 'Reservation request is no longer pending';
  end if;

  if not approve and nullif(trim(rejection_note), '') is null then
    raise exception 'A rejection reason is required';
  end if;

  update public.reservation_requests
  set status = case when approve then 'confirmed' else 'rejected' end,
      rejection_reason = case when approve then null else trim(rejection_note) end,
      confirmed_at = case when approve then now() else null end,
      confirmed_by = auth.uid(),
      updated_at = now()
  where id = request_key;
end;
$$;

revoke all on function public.respond_to_reservation_request(text, boolean, text) from public;
revoke all on function public.respond_to_reservation_request(text, boolean, text) from anon;
grant execute on function public.respond_to_reservation_request(text, boolean, text) to authenticated;
