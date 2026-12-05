import { supabase } from '@/lib/supabase'
import type { RoomType } from '@/services/priceConfirmationService'

export type ReservationRequestStatus = 'pending' | 'confirmed' | 'rejected'

export interface ReservationRequest {
  id: string
  price_confirmation_id: string
  customer_id: string
  partner_id: string
  listing_id: string
  guest_name: string
  guest_email: string
  start_date: string
  end_date: string
  room_count: number
  guest_count: number
  room_type: RoomType
  confirmed_total_price: number
  currency: string
  notes: string | null
  status: ReservationRequestStatus
  rejection_reason: string | null
  confirmed_at: string | null
  created_at: string
  listings?: { title: string }
}

export const reservationRequestService = {
  async getCustomerReservationRequests(customerId: string): Promise<ReservationRequest[]> {
    const { data, error } = await supabase
      .from('reservation_requests')
      .select('*, listings(title)')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) throw error
    return (data || []) as ReservationRequest[]
  },

  async getLatestForSearch(values: {
    customerId: string
    listingId: string
    startDate: string
    endDate: string
    roomCount: number
    guestCount: number
    roomType: RoomType
  }): Promise<ReservationRequest | null> {
    const { data, error } = await supabase
      .from('reservation_requests')
      .select('*')
      .eq('customer_id', values.customerId)
      .eq('listing_id', values.listingId)
      .eq('start_date', values.startDate)
      .eq('end_date', values.endDate)
      .eq('room_count', values.roomCount)
      .eq('guest_count', values.guestCount)
      .eq('room_type', values.roomType)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw error
    return data as ReservationRequest | null
  },

  async getLatestForConfirmation(
    customerId: string,
    priceConfirmationId: string
  ): Promise<ReservationRequest | null> {
    const { data, error } = await supabase
      .from('reservation_requests')
      .select('*')
      .eq('customer_id', customerId)
      .eq('price_confirmation_id', priceConfirmationId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw error
    return data as ReservationRequest | null
  },

  async requestReservation(values: {
    priceConfirmationId: string
    customerId: string
    partnerId: string
    listingId: string
    guestName: string
    guestEmail: string
    startDate: string
    endDate: string
    roomCount: number
    guestCount: number
    roomType: RoomType
    totalPrice: number
    currency: string
    notes?: string
  }): Promise<ReservationRequest> {
    const latest = await this.getLatestForConfirmation(values.customerId, values.priceConfirmationId)
    if (latest?.status === 'pending' || latest?.status === 'confirmed') return latest

    const { data, error } = await supabase
      .from('reservation_requests')
      .insert({
        id: crypto.randomUUID(),
        price_confirmation_id: values.priceConfirmationId,
        customer_id: values.customerId,
        partner_id: values.partnerId,
        listing_id: values.listingId,
        guest_name: values.guestName.trim(),
        guest_email: values.guestEmail.trim(),
        start_date: values.startDate,
        end_date: values.endDate,
        room_count: values.roomCount,
        guest_count: values.guestCount,
        room_type: values.roomType,
        confirmed_total_price: values.totalPrice,
        currency: values.currency,
        notes: values.notes?.trim() || null,
        status: 'pending'
      })
      .select('*')
      .single()

    if (error) throw error
    return data as ReservationRequest
  }
}
