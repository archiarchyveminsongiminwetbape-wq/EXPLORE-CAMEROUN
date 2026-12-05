create or replace function public.partner_apply_listing_rate_period(
  target_listing_id text,
  target_dates date[],
  target_price double precision
)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  requested_count integer;
  unique_count integer;
  affected_rows integer;
begin
  if auth.uid() is null or not public.is_partner_listing_owner(target_listing_id) then
    raise exception 'Vous n’êtes pas autorisé à modifier les tarifs de cette annonce.'
      using errcode = '42501';
  end if;

  if target_price is null
    or target_price <= 0
    or target_price::text in ('NaN', 'Infinity', '-Infinity') then
    raise exception 'Le tarif doit être un nombre positif valide.'
      using errcode = '22023';
  end if;

  if target_dates is null
    or cardinality(target_dates) = 0
    or cardinality(target_dates) > 366 then
    raise exception 'La période doit contenir entre 1 et 366 dates.'
      using errcode = '22023';
  end if;

  select count(*), count(distinct requested.rate_date)
    into requested_count, unique_count
  from unnest(target_dates) as requested(rate_date);

  if requested_count <> cardinality(target_dates) or unique_count <> requested_count then
    raise exception 'Les dates de la période doivent être renseignées une seule fois chacune.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from unnest(target_dates) as requested(rate_date)
    where requested.rate_date is null or requested.rate_date < current_date
  ) then
    raise exception 'La période tarifaire ne peut pas contenir de date passée.'
      using errcode = '22023';
  end if;

  insert into public.availability_calendar (
    id,
    listing_id,
    date,
    is_available,
    stock,
    price,
    created_at,
    updated_at
  )
  select
    gen_random_uuid()::text,
    target_listing_id,
    requested.rate_date::timestamp at time zone 'UTC',
    false,
    0,
    target_price,
    now(),
    now()
  from unnest(target_dates) as requested(rate_date)
  on conflict (listing_id, date) do update
  set price = excluded.price,
      updated_at = now();

  get diagnostics affected_rows = row_count;
  return affected_rows;
end;
$$;

revoke all on function public.partner_apply_listing_rate_period(text, date[], double precision) from public;
revoke all on function public.partner_apply_listing_rate_period(text, date[], double precision) from anon;
grant execute on function public.partner_apply_listing_rate_period(text, date[], double precision) to authenticated;
