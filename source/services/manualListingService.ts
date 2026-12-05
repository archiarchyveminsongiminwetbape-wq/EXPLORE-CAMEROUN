import { supabase } from '@/lib/supabase'

export interface ManualListing {
  id: string
  partner_id: string
  title: string
  type: string
  price_per_unit: number
  currency: string
  is_active: boolean
  partner_profiles?: {
    company_name: string | null
    phone: string | null
    email: string | null
  }
  availability_calendar: Array<{
    id: string
    date: string
    is_available: boolean
    stock: number
    price: number | null
  }>
}

export const manualListingService = {
  async getAllListings(): Promise<ManualListing[]> {
    const today = new Date().toISOString().slice(0, 10)
    const { data: connectedPartners, error: integrationsError } = await supabase
      .from('partner_integrations')
      .select('partner_id')
      .eq('status', 'connected')

    if (integrationsError) throw integrationsError

    const { data, error } = await supabase
      .from('listings')
      .select('id, partner_id, title, type, price_per_unit, currency, is_active, partner_profiles(company_name, phone, email), availability_calendar(id, date, is_available, stock, price)')
      .order('title')

    if (error) throw error
    const connectedPartnerIds = new Set((connectedPartners || []).map((integration) => integration.partner_id))
    return (data || []).map((listing) => ({
      ...listing,
      availability_calendar: (listing.availability_calendar || [])
        .filter((day) => day.date.slice(0, 10) >= today)
        .sort((first, second) => first.date.localeCompare(second.date))
    })).filter((listing) => !connectedPartnerIds.has(listing.partner_id)) as ManualListing[]
  },

  async updateListing(
    listingId: string,
    values: { price_per_unit: number; is_active: boolean }
  ): Promise<void> {
    const { error } = await supabase
      .from('listings')
      .update({ ...values, updated_at: new Date().toISOString() })
      .eq('id', listingId)

    if (error) throw error
  },

  async saveAvailability(
    listingId: string,
    values: { date: string; is_available: boolean; stock: number; price: number | null }
  ): Promise<void> {
    const now = new Date().toISOString()
    const { error } = await supabase
      .from('availability_calendar')
      .upsert({
        id: crypto.randomUUID(),
        listing_id: listingId,
        date: `${values.date}T00:00:00.000Z`,
        is_available: values.is_available,
        stock: values.is_available ? values.stock : 0,
        price: values.price,
        created_at: now,
        updated_at: now
      }, { onConflict: 'listing_id,date' })

    if (error) throw error
  }
}