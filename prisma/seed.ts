import { prisma } from '../source/lib/prisma'
import bcrypt from 'bcryptjs'

async function main() {
  console.log('🌱 Starting seed...')

  // Créer un utilisateur admin
  const adminPassword = await bcrypt.hash('admin123', 12)
  const admin = await prisma.users.upsert({
    where: { email: 'admin@explore-cameroun.com' },
    update: {},
    create: {
      id: crypto.randomUUID(),
      email: 'admin@explore-cameroun.com',
      phone: '+237123456789',
      password_hash: adminPassword,
      first_name: 'Admin',
      last_name: 'System',
      role: 'ADMIN',
      is_active: true,
      preferred_language: 'FR',
      created_at: new Date(),
      updated_at: new Date()
    }
  })
  console.log('✅ Admin user created')

  // Créer des destinations
  const destinations = [
    {
      id: crypto.randomUUID(),
      name: 'Yaoundé',
      description: 'Capitale politique du Cameroun, connue pour ses collines verdoyantes et son architecture moderne. Yaoundé offre une expérience unique avec ses marchés colorés, musées fascinants et cuisine locale délicieuse.',
      region: 'Centre',
      latitude: 3.8480,
      longitude: 11.5020,
      cover_image_url: 'https://images.unsplash.com/photo-1596395846545-6e3d9b4c7f4c?w=800',
      highlights: 'Musée National, Marché Central, Mont Fébé',
      is_active: true,
      listing_count: 0,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      name: 'Douala',
      description: 'Capitale économique du Cameroun, Douala est une ville dynamique située sur le littoral atlantique. C\'est le centre commercial et industriel du pays, avec un port majeur et une vie nocturne animée.',
      region: 'Littoral',
      latitude: 4.0493,
      longitude: 9.7043,
      cover_image_url: 'https://images.unsplash.com/photo-1548013146-72479768bada?w=800',
      highlights: 'Port de Douala, Marché central, Plages',
      is_active: true,
      listing_count: 0,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      name: 'Bamenda',
      description: 'Capitale de la région du Nord-Ouest, Bamenda est connue pour son climat frais, ses paysages montagneux spectaculaires et sa riche culture traditionnelle.',
      region: 'Nord-Ouest',
      latitude: 5.9667,
      longitude: 10.1833,
      cover_image_url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800',
      highlights: 'Montagnes, Culture traditionnelle, Climat frais',
      is_active: true,
      listing_count: 0,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      name: 'Buea',
      description: 'Capitale de la région du Sud-Ouest, Buea est une ville universitaire au pied du mont Cameroun. Elle offre une vue imprenable sur le volcan et une ambiance détendue.',
      region: 'Sud-Ouest',
      latitude: 4.1517,
      longitude: 9.2333,
      cover_image_url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800',
      highlights: 'Mont Cameroun, Université, Jardins botaniques',
      is_active: true,
      listing_count: 0,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      name: 'Garoua',
      description: 'Plus grande ville du nord du Cameroun, Garoua est une ville historique avec une architecture coloniale préservée et une richesse culturelle exceptionnelle.',
      region: 'Nord',
      latitude: 9.3017,
      longitude: 13.3917,
      cover_image_url: 'https://images.unsplash.com/photo-1489392191049-fc10c97e64b6?w=800',
      highlights: 'Parc national de Waza, Architecture coloniale, Culture peule',
      is_active: true,
      listing_count: 0,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      name: 'Kribi',
      description: 'Station balnéaire populaire sur la côte atlantique, Kribi est célèbre pour ses plages de sable blanc, ses chutes d\'eau spectaculaires et sa cuisine de fruits de mer.',
      region: 'Littoral',
      latitude: 2.9333,
      longitude: 9.9167,
      cover_image_url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
      highlights: 'Plages, Chutes de la Lobé, Fruits de mer',
      is_active: true,
      listing_count: 0,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      name: 'Limbé',
      description: 'Anciennement Victoria, Limbé est une ville côtière charmante connue pour son jardin botanique, ses plages volcaniques noires et son zoo.',
      region: 'Sud-Ouest',
      latitude: 4.0167,
      longitude: 9.2167,
      cover_image_url: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800',
      highlights: 'Jardin botanique, Plages noires, Zoo de Limbé',
      is_active: true,
      listing_count: 0,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      name: 'Foumban',
      description: 'Capitale du royaume Bamoun, Foumban est un centre culturel important avec son palais royal, ses musées et son artisanat traditionnel renommé.',
      region: 'Ouest',
      latitude: 5.4833,
      longitude: 10.9167,
      cover_image_url: 'https://images.unsplash.com/photo-1579033461380-adb47c3eb938?w=800',
      highlights: 'Palais royal, Musée des Arts Bamoun, Artisanat',
      is_active: true,
      listing_count: 0,
      created_at: new Date(),
      updated_at: new Date()
    }
  ]

  for (const dest of destinations) {
    await prisma.destinations.upsert({
      where: { id: dest.id },
      update: {},
      create: dest
    })
  }
  console.log('✅ Destinations created')

  // Créer un partenaire
  const partnerPassword = await bcrypt.hash('partner123', 12)
  const partner = await prisma.users.upsert({
    where: { email: 'partner@explore-cameroun.com' },
    update: {},
    create: {
      id: crypto.randomUUID(),
      email: 'partner@explore-cameroun.com',
      phone: '+237987654321',
      password_hash: partnerPassword,
      first_name: 'John',
      last_name: 'Partner',
      role: 'OWNER',
      is_active: true,
      preferred_language: 'FR',
      created_at: new Date(),
      updated_at: new Date()
    }
  })

  const partnerProfile = await prisma.partner_profiles.upsert({
    where: { user_id: partner.id },
    update: {},
    create: {
      id: crypto.randomUUID(),
      user_id: partner.id,
      company_name: 'Explore Cameroun Tours',
      rccm: 'RC/YAO/2023/B/1234',
      is_verified: true,
      verification_at: new Date(),
      created_at: new Date(),
      updated_at: new Date()
    }
  })
  console.log('✅ Partner user created')

  // Créer des listings
  const listings = [
    {
      id: crypto.randomUUID(),
      partner_id: partner.id,
      destination_id: destinations[0].id, // Yaoundé
      type: 'hotel',
      title: 'Hôtel Mont Fébé Palace',
      description: 'Hôtel de luxe avec vue panoramique sur Yaoundé. Chambres spacieuses, piscine, restaurant gastronomique et spa.',
      price_per_unit: 75000,
      currency: 'XAF',
      capacity: 2,
      rating_avg: 4.5,
      review_count: 128,
      is_active: true,
      latitude: 3.8600,
      longitude: 11.4900,
      amenities: 'WiFi, Piscine, Restaurant, Spa, Parking, Climatisation',
      cancellation_policy: 'moderate',
      min_booking_duration: 1,
      max_booking_duration: 30,
      check_in_time: '14:00',
      check_out_time: '11:00',
      address: 'Mont Fébé, Yaoundé',
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      partner_id: partner.id,
      destination_id: destinations[1].id, // Douala
      type: 'hotel',
      title: 'Pullman Douala Rabingh',
      description: 'Hôtel 5 étoiles au cœur de Douala. Équipements modernes, centre de conférence, piscine et restaurant international.',
      price_per_unit: 85000,
      currency: 'XAF',
      capacity: 2,
      rating_avg: 4.7,
      review_count: 215,
      is_active: true,
      latitude: 4.0500,
      longitude: 9.7000,
      amenities: 'WiFi, Piscine, Restaurant, Centre de conférence, Parking, Gym',
      cancellation_policy: 'flexible',
      min_booking_duration: 1,
      max_booking_duration: 30,
      check_in_time: '14:00',
      check_out_time: '12:00',
      address: 'Boulevard de la Liberté, Douala',
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      partner_id: partner.id,
      destination_id: destinations[3].id, // Buea
      type: 'restaurant',
      title: 'Restaurant Le Mont Cameroun',
      description: 'Restaurant traditionnel avec spécialités locales. Vue imprenable sur le mont Cameroun.',
      price_per_unit: 15000,
      currency: 'XAF',
      capacity: 50,
      rating_avg: 4.3,
      review_count: 89,
      is_active: true,
      latitude: 4.1500,
      longitude: 9.2300,
      amenities: 'Vue panoramique, Cuisine locale, Parking',
      cancellation_policy: 'strict',
      min_booking_duration: 1,
      max_booking_duration: 1,
      address: 'Mount Cameroon Road, Buea',
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      partner_id: partner.id,
      destination_id: destinations[5].id, // Kribi
      type: 'activity',
      title: 'Excursion Chutes de la Lobé',
      description: 'Visite guidée des magnifiques chutes de la Lobé. Baignade, pique-nique et découverte de la faune locale.',
      price_per_unit: 25000,
      currency: 'XAF',
      capacity: 10,
      rating_avg: 4.8,
      review_count: 156,
      is_active: true,
      latitude: 2.9400,
      longitude: 9.9200,
      amenities: 'Guide professionnel, Transport inclus, Équipement fourni',
      cancellation_policy: 'moderate',
      min_booking_duration: 1,
      max_booking_duration: 1,
      address: 'Chutes de la Lobé, Kribi',
      created_at: new Date(),
      updated_at: new Date()
    }
  ]

  for (const listing of listings) {
    await prisma.listings.upsert({
      where: { id: listing.id },
      update: {},
      create: listing
    })
  }
  console.log('✅ Listings created')

  // Créer des images pour les listings
  const listingImages = [
    {
      id: crypto.randomUUID(),
      listing_id: listings[0].id,
      file_name: 'hotel-mont-febe-1.jpg',
      file_url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
      file_size: 250000,
      mime_type: 'image/jpeg',
      order: 0,
      is_cover: true,
      created_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      listing_id: listings[1].id,
      file_name: 'pullman-douala-1.jpg',
      file_url: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800',
      file_size: 300000,
      mime_type: 'image/jpeg',
      order: 0,
      is_cover: true,
      created_at: new Date()
    },
    {
      id: crypto.randomUUID(),
      listing_id: listings[3].id,
      file_name: 'chutes-lobe-1.jpg',
      file_url: 'https://images.unsplash.com/photo-1432405972618-c6b9b5e1f6d8?w=800',
      file_size: 350000,
      mime_type: 'image/jpeg',
      order: 0,
      is_cover: true,
      created_at: new Date()
    }
  ]

  for (const image of listingImages) {
    await prisma.listing_images.upsert({
      where: { id: image.id },
      update: {},
      create: image
    })
  }
  console.log('✅ Listing images created')

  console.log('🎉 Seed completed successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
