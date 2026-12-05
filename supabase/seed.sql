insert into public.partner_profiles (id, company_name, is_verified, phone, email)
values
  ('partner-kribi', 'Hôtel du Littoral', true, '+237 6 00 00 00 01', 'kribi@explore.local'),
  ('partner-yaounde', 'Hôtel Mont Fébé Palace', true, '+237 6 00 00 00 02', 'yaounde@explore.local')
on conflict (id) do update set
  company_name = excluded.company_name,
  is_verified = excluded.is_verified,
  phone = excluded.phone,
  email = excluded.email,
  updated_at = now();

insert into public.destinations (
  id, name, description, region, latitude, longitude, cover_image_url, is_active
)
values
  ('destination-kribi', 'Kribi', 'Plages, chutes de la Lobé et escapades côtières.', 'Sud', 2.939, 9.906, '/assets/Lobe.jpg', true),
  ('destination-yaounde', 'Yaoundé', 'Capitale verdoyante, musées et panoramas sur les sept collines.', 'Centre', 3.848, 11.502, '/assets/Yaoundé.jpg', true)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  region = excluded.region,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  cover_image_url = excluded.cover_image_url,
  is_active = excluded.is_active,
  updated_at = now();

insert into public.listings (
  id, partner_id, destination_id, type, title, description,
  price_per_unit, currency, capacity, rating_avg, review_count,
  is_active, amenities, cancellation_policy, min_booking_duration,
  max_booking_duration, check_in_time, check_out_time, address
)
values
  (
    'listing-kribi-hotel', 'partner-kribi', 'destination-kribi', 'hotel',
    'Chambre vue océan à Kribi', 'Chambre confortable à proximité de la plage avec petit déjeuner.',
    55000, 'XAF', 2, 4.6, 42, true,
    'Wi-Fi, Climatisation, Parking, Petit déjeuner', 'moderate', 1, 14,
    '14:00', '11:00', 'Kribi, Cameroun'
  ),
  (
    'listing-yaounde-hotel', 'partner-yaounde', 'destination-yaounde', 'hotel',
    'Chambre vue panoramique à Yaoundé', 'Hébergement calme avec vue sur la ville et restaurant sur place.',
    75000, 'XAF', 2, 4.5, 128, true,
    'Wi-Fi, Piscine, Restaurant, Parking, Spa', 'strict', 1, 30,
    '14:00', '12:00', 'Mont Fébé, Yaoundé'
  )
on conflict (id) do update set
  partner_id = excluded.partner_id,
  destination_id = excluded.destination_id,
  type = excluded.type,
  title = excluded.title,
  description = excluded.description,
  price_per_unit = excluded.price_per_unit,
  currency = excluded.currency,
  capacity = excluded.capacity,
  rating_avg = excluded.rating_avg,
  review_count = excluded.review_count,
  is_active = excluded.is_active,
  amenities = excluded.amenities,
  cancellation_policy = excluded.cancellation_policy,
  min_booking_duration = excluded.min_booking_duration,
  max_booking_duration = excluded.max_booking_duration,
  check_in_time = excluded.check_in_time,
  check_out_time = excluded.check_out_time,
  address = excluded.address,
  updated_at = now();

insert into public.availability_calendar (
  id, listing_id, date, is_available, stock, price
)
values
  ('calendar-kribi-' || to_char(current_date, 'YYYYMMDD'), 'listing-kribi-hotel', current_date::timestamptz, true, 3, 55000),
  ('calendar-yaounde-' || to_char(current_date, 'YYYYMMDD'), 'listing-yaounde-hotel', current_date::timestamptz, true, 2, 75000)
on conflict (listing_id, date) do update set
  is_available = excluded.is_available,
  stock = excluded.stock,
  price = excluded.price,
  updated_at = now();
