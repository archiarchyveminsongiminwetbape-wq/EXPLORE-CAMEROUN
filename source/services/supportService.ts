import { supabase } from '@/lib/supabase'

export type SupportStatus = 'open' | 'in_review' | 'awaiting_partner' | 'refunded' | 'closed' | 'rejected'
export type SupportCategory = 'cancellation' | 'refund' | 'booking_error' | 'complaint' | 'other'

export interface SupportCase {
  id: string
  customer_id: string
  booking_id: string | null
  partner_id: string | null
  category: SupportCategory
  subject: string
  description: string
  status: SupportStatus
  refund_amount: number | null
  refund_reference: string | null
  assigned_to: string | null
  resolution: string | null
  created_at: string
  updated_at: string
  closed_at: string | null
}

export const supportService = {
  async getCases(): Promise<SupportCase[]> {
    const { data, error } = await supabase
      .from('support_cases')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return (data || []) as SupportCase[]
  },

  async updateCase(id: string, values: {
    status: SupportStatus
    resolution: string | null
    refundAmount?: number | null
    refundReference?: string | null
  }): Promise<void> {
    const closed = ['closed', 'rejected', 'refunded'].includes(values.status)
    const { error } = await supabase
      .from('support_cases')
      .update({
        status: values.status,
        resolution: values.resolution,
        refund_amount: values.refundAmount ?? null,
        refund_reference: values.refundReference?.trim() || null,
        closed_at: closed ? new Date().toISOString() : null,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)

    if (error) throw error
  }
}
