import { supabase } from '@/lib/supabase'

export interface Listing {
  id: string
  partner_id: string
  destination_id: string
  type: string
  title: string
  description: string
  price_per_unit: number
  currency: string
  capacity: number
  rating_avg: number
  review_count: number
  is_active: boolean
  latitude?: number
  longitude?: number
  amenities?: string
  cancellation_policy: string
  rules?: string
  min_booking_duration?: number
  max_booking_duration?: number
  check_in_time?: string
  check_out_time?: string
  address?: string
  created_at: Date
  updated_at: Date
  destinations?: { name: string; region?: string }
  listing_images?: Array<{ file_url: string; is_cover: boolean }>
  availability_calendar?: Array<{
    id: string
    date: Date | string
    is_available: boolean
    stock: number
    price: number | null
    updated_at?: Date | string
  }>
  listing_promotions?: ListingPromotion[]
}

export interface ListingPromotion {
  id: string
  listing_id: string
  title: string
  discount_percent: number
  starts_on: string
  ends_on: string
  is_active: boolean
}

export interface ListingAvailability {
  listing_id: string
  date: Date | string
  is_available: boolean
  stock: number
}

export const listingService = {
  async getAllListings(filters?: {
    destination_id?: string
    type?: string
    min_price?: number
    max_price?: number
  }): Promise<Listing[]> {
    let query = supabase
      .from('listings')
      .select('*, listing_images(*), destinations(*), listing_promotions(*)')
      .eq('is_active', true)

    if (filters?.destination_id) query = query.eq('destination_id', filters.destination_id)
    if (filters?.type) query = query.eq('type', filters.type)
    if (filters?.min_price !== undefined) query = query.gte('price_per_unit', filters.min_price)
    if (filters?.max_price !== undefined) query = query.lte('price_per_unit', filters.max_price)

    const { data, error } = await query.order('rating_avg', { ascending: false })
    if (error) throw error
    return (data || []) as Listing[]
  },

  async getListingById(id: string): Promise<Listing | null> {
    const { data, error } = await supabase
      .from('listings')
      .select('*, listing_images(*), destinations(*), availability_calendar(*), listing_promotions(*), reviews(*, users(first_name, last_name, profile_picture))')
      .eq('id', id)
      .maybeSingle()

    if (error) throw error
    return data as Listing | null
  },

  async getListingsByType(type: string): Promise<Listing[]> {
    return this.getAllListings({ type })
  },

  async searchListings(query: string): Promise<Listing[]> {
    const { data, error } = await supabase
      .from('listings')
      .select('*, listing_images(*), destinations(*), listing_promotions(*)')
      .eq('is_active', true)
      .or(`title.ilike.%${query}%,description.ilike.%${query}%`)
      .order('rating_avg', { ascending: false })

    if (error) throw error
    return (data || []) as Listing[]
  },

  async getAvailabilityForDateRange(
    checkIn: string,
    checkOut: string
  ): Promise<ListingAvailability[]> {
    const startDate = new Date(`${checkIn}T00:00:00.000Z`)
    const endDate = new Date(`${checkOut}T00:00:00.000Z`)

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      startDate >= endDate
    ) {
      throw new Error('La période de disponibilité sélectionnée est invalide.')
    }

    const { data, error } = await supabase
      .from('availability_calendar')
      .select('listing_id, date, is_available, stock')
      .gte('date', startDate.toISOString())
      .lt('date', endDate.toISOString())

    if (error) throw error
    return data || []
  },

  async checkAvailability(
    listing_id: string,
    start_date: Date,
    end_date: Date
  ): Promise<boolean> {
    const { data, error } = await supabase
      .from('availability_calendar')
      .select('is_available, stock')
      .eq('listing_id', listing_id)
      .gte('date', start_date.toISOString())
      .lte('date', end_date.toISOString())

    if (error) throw error
    return (data || []).every((day) => day.is_available && day.stock > 0)
  }
}