import { supabase } from '@/lib/supabase'

export type PriceConfirmationStatus = 'pending' | 'verified' | 'expired' | 'rejected'
export type RoomType = 'standard' | 'deluxe' | 'suite' | 'family'

export interface PriceConfirmation {
  id: string
  customer_id: string
  listing_id: string
  partner_id: string
  start_date: string
  end_date: string
  quantity: number
  guest_count: number
  room_type: RoomType
  confirmed_unit_price: number | null
  confirmed_total_price: number | null
  currency: string
  status: PriceConfirmationStatus
  source: 'manual' | 'partner_api' | 'partner_portal' | 'central_team'
  requested_at: string
  verified_at: string | null
  expires_at: string | null
  rejection_reason: string | null
}

export const priceConfirmationService = {
  async requestConfirmation(values: {
    customerId: string
    listingId: string
    partnerId: string
    startDate: string
    endDate: string
    quantity: number
    guestCount: number
    roomType: RoomType
    currency: string
  }): Promise<PriceConfirmation> {
    const { data, error } = await supabase
      .from('price_confirmations')
      .insert({
        id: crypto.randomUUID(),
        customer_id: values.customerId,
        listing_id: values.listingId,
        partner_id: values.partnerId,
        start_date: values.startDate,
        end_date: values.endDate,
        quantity: values.quantity,
        guest_count: values.guestCount,
        room_type: values.roomType,
        currency: values.currency,
        status: 'pending',
        source: 'manual'
      })
      .select('*')
      .single()

    if (error) throw error
    return data as PriceConfirmation
  },

  async getCurrentConfirmation(
    customerId: string,
    listingId: string,
    startDate: string,
    endDate: string,
    quantity: number,
    guestCount: number,
    roomType: RoomType
  ): Promise<PriceConfirmation | null> {
    const { data, error } = await supabase
      .from('price_confirmations')
      .select('*')
      .eq('customer_id', customerId)
      .eq('listing_id', listingId)
      .eq('start_date', startDate)
      .eq('end_date', endDate)
      .eq('quantity', quantity)
      .eq('guest_count', guestCount)
      .eq('room_type', roomType)
      .in('status', ['pending', 'verified'])
      .order('requested_at', { ascending: false })
      .limit(10)

    if (error) throw error
    const now = Date.now()
    const confirmation = data?.find((item) =>
      item.status === 'pending'
      || (item.status === 'verified' && item.expires_at && new Date(item.expires_at).getTime() > now)
    )
    return (confirmation as PriceConfirmation | undefined) || null
  }
}
