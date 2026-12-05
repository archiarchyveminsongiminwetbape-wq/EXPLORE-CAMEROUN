create table if not exists public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  applicant_name text not null,
  contact_email text not null,
  contact_phone text not null,
  company_name text not null,
  business_type text not null check (business_type in ('hotel', 'restaurant', 'activity', 'transport', 'agency', 'other')),
  city text not null,
  website text,
  description text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null
);

create unique index if not exists partner_applications_one_pending_per_user
on public.partner_applications (user_id)
where status = 'pending';

alter table public.partner_applications enable row level security;

drop policy if exists partner_applications_read_own_or_admin on public.partner_applications;
create policy partner_applications_read_own_or_admin on public.partner_applications
for select using (user_id = auth.uid() or public.is_admin_user());

grant select on public.partner_applications to authenticated;

create or replace function public.submit_partner_application(
  application_company_name text,
  application_business_type text,
  application_contact_phone text,
  application_city text,
  application_website text default null,
  application_description text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  applicant_id uuid := auth.uid();
  applicant_email text := auth.jwt() ->> 'email';
  applicant_full_name text;
  new_application_id uuid;
begin
  if applicant_id is null then
    raise exception 'Vous devez être connecté pour envoyer une demande partenaire.';
  end if;

  if length(btrim(coalesce(application_company_name, ''))) < 2
    or length(btrim(application_company_name)) > 160
    or length(btrim(coalesce(application_contact_phone, ''))) < 6
    or length(btrim(application_contact_phone)) > 30
    or length(btrim(coalesce(application_city, ''))) < 2
    or length(btrim(application_city)) > 100
    or coalesce(application_business_type, '') not in ('hotel', 'restaurant', 'activity', 'transport', 'agency', 'other')
    or length(btrim(coalesce(application_website, ''))) > 255
    or (
      nullif(btrim(coalesce(application_website, '')), '') is not null
      and btrim(application_website) !~* '^https?://[^[:space:]]+$'
    )
    or length(btrim(coalesce(application_description, ''))) > 1000
  then
    raise exception 'Vérifiez les informations de votre demande partenaire.';
  end if;

  if applicant_email is null then
    raise exception 'Une adresse email est nécessaire pour traiter votre demande.';
  end if;

  if exists (
    select 1
    from public.partner_accounts
    where auth_user_id = applicant_id
  ) then
    raise exception 'Ce compte est déjà associé à un partenaire.';
  end if;

  if exists (
    select 1
    from public.partner_applications
    where user_id = applicant_id
      and status = 'pending'
  ) then
    raise exception 'Une demande partenaire est déjà en cours pour ce compte.';
  end if;

  select full_name
  into applicant_full_name
  from public.profiles
  where id = applicant_id;

  insert into public.partner_applications (
    user_id,
    applicant_name,
    contact_email,
    contact_phone,
    company_name,
    business_type,
    city,
    website,
    description
  )
  values (
    applicant_id,
    coalesce(nullif(btrim(applicant_full_name), ''), applicant_email),
    applicant_email,
    btrim(application_contact_phone),
    btrim(application_company_name),
    application_business_type,
    btrim(application_city),
    nullif(btrim(coalesce(application_website, '')), ''),
    nullif(btrim(coalesce(application_description, '')), '')
  )
  returning id into new_application_id;

  return new_application_id;
end;
$$;

revoke all on function public.submit_partner_application(text, text, text, text, text, text) from public;
grant execute on function public.submit_partner_application(text, text, text, text, text, text) to authenticated;

create or replace function public.review_partner_application(
  application_id uuid,
  decision text,
  rejection_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  application_row public.partner_applications%rowtype;
  partner_identifier text;
begin
  if not public.is_admin_user() then
    raise exception 'Seule l’équipe Explore Cameroun peut traiter les demandes partenaires.';
  end if;

  if lower(coalesce(decision, '')) not in ('approve', 'reject') then
    raise exception 'Décision partenaire invalide.';
  end if;

  select *
  into application_row
  from public.partner_applications
  where id = application_id
  for update;

  if not found then
    raise exception 'Demande partenaire introuvable.';
  end if;

  if application_row.status <> 'pending' then
    raise exception 'Cette demande partenaire a déjà été traitée.';
  end if;

  if lower(decision) = 'approve' then
    if exists (
      select 1
      from public.partner_accounts
      where auth_user_id = application_row.user_id
    ) then
      raise exception 'Ce compte est déjà associé à un partenaire.';
    end if;

    partner_identifier := 'partner-' || application_row.id::text;

    insert into public.partner_profiles (id, user_id, company_name, is_verified, phone, email)
    values (
      partner_identifier,
      application_row.user_id,
      application_row.company_name,
      true,
      application_row.contact_phone,
      application_row.contact_email
    );

    insert into public.partner_accounts (auth_user_id, partner_id)
    values (application_row.user_id, partner_identifier);

    update public.profiles
    set role = 'owner',
        updated_at = now()
    where id = application_row.user_id;
  else
    if length(btrim(coalesce(rejection_note, ''))) > 1000 then
      raise exception 'Le motif de refus ne peut pas dépasser 1000 caractères.';
    end if;
  end if;

  update public.partner_applications
  set status = lower(decision),
      rejection_reason = case when lower(decision) = 'reject' then nullif(btrim(coalesce(rejection_note, '')), '') else null end,
      reviewed_at = now(),
      reviewed_by = auth.uid()
  where id = application_row.id;
end;
$$;

revoke all on function public.review_partner_application(uuid, text, text) from public;
grant execute on function public.review_partner_application(uuid, text, text) to authenticated;
