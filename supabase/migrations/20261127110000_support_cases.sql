create table if not exists public.support_cases (
  id text primary key,
  customer_id uuid not null references auth.users(id) on delete cascade,
  booking_id text,
  partner_id text references public.partner_profiles(id) on delete set null,
  category text not null check (category in ('cancellation', 'refund', 'booking_error', 'complaint', 'other')),
  subject text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'in_review', 'awaiting_partner', 'refunded', 'closed', 'rejected')),
  refund_amount numeric(12,2),
  refund_reference text,
  assigned_to uuid references auth.users(id),
  resolution text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);

create index if not exists support_cases_customer on public.support_cases(customer_id, created_at desc);
create index if not exists support_cases_status on public.support_cases(status, updated_at desc);

alter table public.support_cases enable row level security;

drop policy if exists support_cases_customer_read on public.support_cases;
create policy support_cases_customer_read on public.support_cases
for select using (customer_id = auth.uid() or public.is_admin_user());

drop policy if exists support_cases_customer_insert on public.support_cases;
create policy support_cases_customer_insert on public.support_cases
for insert with check (customer_id = auth.uid() and status = 'open');

drop policy if exists support_cases_admin_update on public.support_cases;
create policy support_cases_admin_update on public.support_cases
for update using (public.is_admin_user()) with check (public.is_admin_user());

grant select, insert on public.support_cases to authenticated;
grant update on public.support_cases to authenticated;
