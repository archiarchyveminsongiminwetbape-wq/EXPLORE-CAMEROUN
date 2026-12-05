create table if not exists public.partner_integrations (
  id text primary key,
  partner_id text not null unique references public.partner_profiles(id) on delete cascade,
  provider_name text not null,
  capabilities text[] not null default array[]::text[],
  status text not null default 'requested'
    check (status in ('requested', 'reviewing', 'needs_info', 'connected', 'rejected', 'error')),
  status_message text,
  last_sync_at timestamptz,
  last_sync_status text check (last_sync_status in ('success', 'error')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.partner_integrations enable row level security;

drop policy if exists partner_integrations_owner_read on public.partner_integrations;
create policy partner_integrations_owner_read on public.partner_integrations
for select using (public.is_partner_profile_owner(partner_id) or public.is_admin_user());

drop policy if exists partner_integrations_owner_insert on public.partner_integrations;
create policy partner_integrations_owner_insert on public.partner_integrations
for insert with check (
  public.is_partner_profile_owner(partner_id)
  and status = 'requested'
);

drop policy if exists partner_integrations_owner_update on public.partner_integrations;
create policy partner_integrations_owner_update on public.partner_integrations
for update using (
  public.is_partner_profile_owner(partner_id)
  and status in ('requested', 'needs_info', 'rejected', 'error')
)
with check (
  public.is_partner_profile_owner(partner_id)
  and status = 'requested'
);

drop policy if exists partner_integrations_admin_update on public.partner_integrations;
create policy partner_integrations_admin_update on public.partner_integrations
for update using (public.is_admin_user())
with check (public.is_admin_user());

grant select, insert, update on public.partner_integrations to authenticated;
