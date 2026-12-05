import { supabase } from '@/lib/supabase'
import type { ReservationRequest } from '@/services/reservationRequestService'
import type { RoomType } from '@/services/priceConfirmationService'

export interface PartnerProfile {
  id: string
  company_name: string | null
}

export type PartnerApplicationStatus = 'pending' | 'approved' | 'rejected'

export interface PartnerApplication {
  id: string
  user_id: string
  applicant_name: string
  contact_email: string
  contact_phone: string
  company_name: string
  business_type: 'hotel' | 'restaurant' | 'activity' | 'transport' | 'agency' | 'other'
  city: string
  website: string | null
  description: string | null
  status: PartnerApplicationStatus
  rejection_reason: string | null
  created_at: string
  reviewed_at: string | null
}

export type PartnerApplicationInput = Pick<
  PartnerApplication,
  'company_name' | 'business_type' | 'contact_phone' | 'city' | 'website' | 'description'
>

export type IntegrationStatus = 'requested' | 'reviewing' | 'needs_info' | 'connected' | 'rejected' | 'error'

export interface PartnerIntegration {
  id: string
  partner_id: string
  provider_name: string
  capabilities: string[]
  status: IntegrationStatus
  status_message: string | null
  last_sync_at: string | null
  last_sync_status: 'success' | 'error' | null
  updated_at: string
  partner_profiles?: { company_name: string | null }
}

export interface PartnerPromotion {
  id: string
  listing_id: string
  title: string
  discount_percent: number
  starts_on: string
  ends_on: string
  is_active: boolean
}

export interface PriceConfirmationRequest {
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
  status: 'pending' | 'verified' | 'expired' | 'rejected'
  source: 'manual' | 'partner_api' | 'partner_portal' | 'central_team'
  requested_at: string
  verified_at: string | null
  expires_at: string | null
  rejection_reason: string | null
  listings?: { title: string }
}

export interface PartnerListing {
  id: string
  title: string
  type: string
  price_per_unit: number
  currency: string
  is_active: boolean
  updated_at: string
  availability_calendar: Array<{
    id: string
    date: string
    is_available: boolean
    stock: number
    price: number | null
  }>
  listing_promotions: PartnerPromotion[]
}

async function throwIfError<T>(result: { data: T; error: { message: string } | null }): Promise<T> {
  if (result.error) throw new Error(result.error.message)
  return result.data
}

export const partnerService = {
  async getMyApplication(userId: string): Promise<PartnerApplication | null> {
    const result = await supabase
      .from('partner_applications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    return (await throwIfError(result)) as PartnerApplication | null
  },

  async submitApplication(values: PartnerApplicationInput): Promise<string> {
    const result = await supabase.rpc('submit_partner_application', {
      application_company_name: values.company_name,
      application_business_type: values.business_type,
      application_contact_phone: values.contact_phone,
      application_city: values.city,
      application_website: values.website || null,
      application_description: values.description || null,
    })

    return throwIfError(result)
  },

  async getApplications(): Promise<PartnerApplication[]> {
    const result = await supabase
      .from('partner_applications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)

    return (await throwIfError(result) || []) as PartnerApplication[]
  },

  async reviewApplication(
    applicationId: string,
    decision: 'approve' | 'reject',
    rejectionNote?: string
  ): Promise<void> {
    const result = await supabase.rpc('review_partner_application', {
      application_id: applicationId,
      decision,
      rejection_note: rejectionNote || null,
    })

    await throwIfError(result)
  },

  async getProfile(userId: string): Promise<PartnerProfile | null> {
    const accountResult = await supabase
      .from('partner_accounts')
      .select('partner_id')
      .eq('auth_user_id', userId)
      .maybeSingle()

    const account = await throwIfError(accountResult)
    if (!account) return null

    const profileResult = await supabase
      .from('partner_profiles')
      .select('id, company_name')
      .eq('id', account.partner_id)
      .maybeSingle()

    return throwIfError(profileResult)
  },

  async getListings(partnerId: string): Promise<PartnerListing[]> {
    const result = await supabase
      .from('listings')
      .select('id, title, type, price_per_unit, currency, is_active, updated_at, availability_calendar(id, date, is_available, stock, price), listing_promotions(id, listing_id, title, discount_percent, starts_on, ends_on, is_active)')
      .eq('partner_id', partnerId)
      .order('title')

    return (await throwIfError(result) || []) as PartnerListing[]
  },

  async getIntegration(partnerId: string): Promise<PartnerIntegration | null> {
    const result = await supabase
      .from('partner_integrations')
      .select('id, partner_id, provider_name, capabilities, status, status_message, last_sync_at, last_sync_status, updated_at')
      .eq('partner_id', partnerId)
      .maybeSingle()

    return throwIfError(result)
  },

  async getIntegrationRequests(): Promise<PartnerIntegration[]> {
    const result = await supabase
      .from('partner_integrations')
      .select('*, partner_profiles(company_name)')
      .order('updated_at', { ascending: false })

    return (await throwIfError(result) || []) as PartnerIntegration[]
  },

  async updateIntegrationRequest(
    integrationId: string,
    values: { status: IntegrationStatus; status_message: string | null }
  ): Promise<void> {
    const result = await supabase
      .from('partner_integrations')
      .update({ ...values, updated_at: new Date().toISOString() })
      .eq('id', integrationId)

    await throwIfError(result)
  },

  async requestIntegration(
    partnerId: string,
    values: { provider_name: string; capabilities: string[] }
  ): Promise<PartnerIntegration> {
    const existing = await this.getIntegration(partnerId)
    const result = await supabase
      .from('partner_integrations')
      .upsert({
        id: existing?.id || crypto.randomUUID(),
        partner_id: partnerId,
        provider_name: values.provider_name.trim(),
        capabilities: values.capabilities,
        status: 'requested',
        status_message: null,
        updated_at: new Date().toISOString()
      }, { onConflict: 'partner_id' })
      .select('id, partner_id, provider_name, capabilities, status, status_message, last_sync_at, last_sync_status, updated_at')
      .single()

    return await throwIfError(result) as PartnerIntegration
  },

  async updateListing(
    listingId: string,
    partnerId: string,
    values: { price_per_unit: number; is_active: boolean }
  ): Promise<void> {
    const result = await supabase
      .from('listings')
      .update({ ...values, updated_at: new Date().toISOString() })
      .eq('id', listingId)
      .eq('partner_id', partnerId)

    await throwIfError(result)
  },

  async saveAvailability(
    listingId: string,
    values: { date: string; is_available: boolean; stock: number; price: number | null }
  ): Promise<void> {
    const result = await supabase
      .from('availability_calendar')
      .upsert({
        id: crypto.randomUUID(),
        listing_id: listingId,
        date: `${values.date}T00:00:00.000Z`,
        is_available: values.is_available,
        stock: values.stock,
        price: values.price,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, { onConflict: 'listing_id,date' })

    await throwIfError(result)
  },

  async applyRatePeriod(
    listingId: string,
    dates: string[],
    price: number
  ): Promise<number> {
    const result = await supabase.rpc('partner_apply_listing_rate_period', {
      target_listing_id: listingId,
      target_dates: dates,
      target_price: price
    })

    const affectedRows = await throwIfError(result)
    if (typeof affectedRows !== 'number' || !Number.isInteger(affectedRows)) {
      throw new Error('La base de données n’a pas confirmé le nombre de tarifs enregistrés.')
    }
    return affectedRows
  },

  async savePromotion(
    listingId: string,
    values: Omit<PartnerPromotion, 'id' | 'listing_id'>,
    promotionId?: string
  ): Promise<void> {
    const result = await supabase
      .from('listing_promotions')
      .upsert({
        id: promotionId || crypto.randomUUID(),
        listing_id: listingId,
        ...values,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' })

    await throwIfError(result)
  },

  async getAllPriceConfirmations(): Promise<PriceConfirmationRequest[]> {
    const result = await supabase
      .from('price_confirmations')
      .select('*, listings(title)')
      .in('status', ['pending', 'rejected'])
      .order('requested_at', { ascending: false })

    return (await throwIfError(result) || []) as PriceConfirmationRequest[]
  },

  async getPriceConfirmations(partnerId: string): Promise<PriceConfirmationRequest[]> {
    const result = await supabase
      .from('price_confirmations')
      .select('*, listings(title)')
      .eq('partner_id', partnerId)
      .in('status', ['pending', 'rejected'])
      .order('requested_at', { ascending: false })

    return (await throwIfError(result) || []) as PriceConfirmationRequest[]
  },

  async getReservationRequests(partnerId: string): Promise<ReservationRequest[]> {
    const result = await supabase
      .from('reservation_requests')
      .select('*, listings(title)')
      .eq('partner_id', partnerId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })

    return (await throwIfError(result) || []) as ReservationRequest[]
  },

  async respondToReservationRequest(
    requestId: string,
    approve: boolean,
    rejectionReason?: string
  ): Promise<void> {
    const result = await supabase.rpc('respond_to_reservation_request', {
      request_key: requestId,
      approve,
      rejection_note: rejectionReason || null
    })

    await throwIfError(result)
  },

  async verifyPriceConfirmation(
    confirmationId: string,
    values: { unitPrice: number; totalPrice: number; validityMinutes: number; source: PriceConfirmationRequest['source'] }
  ): Promise<void> {
    const now = new Date()
    const expiresAt = new Date(now.getTime() + values.validityMinutes * 60_000)
    const result = await supabase
      .from('price_confirmations')
      .update({
        confirmed_unit_price: values.unitPrice,
        confirmed_total_price: values.totalPrice,
        status: 'verified',
        source: values.source,
        verified_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
        rejection_reason: null,
        updated_at: now.toISOString()
      })
      .eq('id', confirmationId)

    await throwIfError(result)
  },

  async verifyPriceConfirmationByAdmin(
    confirmationId: string,
    values: { unitPrice: number; totalPrice: number; validityMinutes: number }
  ): Promise<void> {
    await this.verifyPriceConfirmation(confirmationId, {
      unitPrice: values.unitPrice,
      totalPrice: values.totalPrice,
      validityMinutes: values.validityMinutes,
      source: 'central_team'
    })
  },

  async rejectPriceConfirmation(confirmationId: string, reason: string): Promise<void> {
    const result = await supabase
      .from('price_confirmations')
      .update({
        status: 'rejected',
        rejection_reason: reason.trim(),
        updated_at: new Date().toISOString()
      })
      .eq('id', confirmationId)

    await throwIfError(result)
  },

  async deletePromotion(listingId: string, promotionId: string): Promise<void> {
    const result = await supabase
      .from('listing_promotions')
      .delete()
      .eq('id', promotionId)
      .eq('listing_id', listingId)

    await throwIfError(result)
  }
}