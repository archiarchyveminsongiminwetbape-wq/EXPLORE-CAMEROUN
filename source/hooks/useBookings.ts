import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { CalendarEvent, RoomBooking } from '@/types/booking'

interface UseBookingsReturn {
  bookings: CalendarEvent[]
  loading: boolean
  page: number
  totalPages: number
  setPage: (page: number | ((prevPage: number) => number)) => void
  refresh: () => Promise<void>
  createBooking: (booking: Omit<RoomBooking, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => Promise<{ success: boolean; error?: Error }>
}

export const useBookings = (filters: Record<string, any> = {}): UseBookingsReturn => {
  const [bookings, setBookings] = useState<RoomBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const pageSize = 10

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('bookings')
        .select('*, users(first_name,last_name,email,phone), booking_items(start_date,end_date,quantity,unit_price,subtotal,listing_id,listings(title))', { count: 'exact' })
        .order('created_at', { ascending: false })

      if (filters.status && filters.status !== 'all') query = query.eq('status', filters.status)
      if (filters.startDate) query = query.gte('created_at', `${filters.startDate}T00:00:00.000Z`)
      if (filters.endDate) query = query.lte('created_at', `${filters.endDate}T23:59:59.999Z`)

      const { data, count, error } = await query.range((page - 1) * pageSize, page * pageSize - 1)
      if (error) throw error

      const formatted = (data || []).map((booking: any) => {
        const firstItem = booking.booking_items?.[0]
        const user = booking.users
        const guestName = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'Client'
        return {
          id: booking.id,
          roomId: firstItem?.listing_id || '',
          startDate: firstItem?.start_date ? new Date(firstItem.start_date) : new Date(booking.created_at),
          endDate: firstItem?.end_date ? new Date(firstItem.end_date) : new Date(booking.created_at),
          guestName,
          guestEmail: user?.email || '',
          status: booking.status,
          totalPrice: booking.total_amount || 0,
          specialRequests: booking.notes || '',
          createdAt: new Date(booking.created_at),
          updatedAt: booking.updated_at ? new Date(booking.updated_at) : undefined
        } as RoomBooking
      })

      setBookings(formatted)
      setTotalCount(count || 0)
    } catch (error) {
      console.error('Error fetching bookings:', error)
      setBookings([])
      setTotalCount(0)
    } finally {
      setLoading(false)
    }
  }, [page, JSON.stringify(filters)])

  useEffect(() => {
    void fetchBookings()
  }, [fetchBookings])

  useEffect(() => {
    const channel = supabase.channel('bookings_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => void fetchBookings())
      .subscribe()

    return () => { void supabase.removeChannel(channel) }
  }, [fetchBookings])

  const createBooking = async (booking: Omit<RoomBooking, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) throw new Error('Connexion requise')

      const { data: listing } = await supabase
        .from('listings')
        .select('id, price_per_unit')
        .eq('id', booking.roomId)
        .maybeSingle()
      if (!listing) throw new Error('Annonce introuvable')

      const start = new Date(booking.startDate)
      const end = new Date(booking.endDate)
      const nights = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86_400_000))
      const total = listing.price_per_unit * nights

      const bookingId = crypto.randomUUID()
      const { data, error } = await supabase
        .from('bookings')
        .insert({
          id: bookingId,
          tourist_id: session.user.id,
          status: 'pending',
          total_amount: total,
          currency: 'XAF',
          notes: booking.specialRequests || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single()

      if (error) throw error

      const { error: itemError } = await supabase
        .from('booking_items')
        .insert({
          id: crypto.randomUUID(),
          booking_id: bookingId,
          listing_id: listing.id,
          start_date: start.toISOString(),
          end_date: end.toISOString(),
          quantity: 1,
          unit_price: listing.price_per_unit,
          subtotal: total,
          created_at: new Date().toISOString()
        })

      if (itemError) throw itemError
      return { success: Boolean(data) }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error : new Error('Réservation impossible') }
    }
  }

  return {
    bookings: bookings.map((booking) => ({
      start: new Date(booking.startDate),
      end: new Date(booking.endDate),
      title: `Réservation - ${booking.guestName}`,
      resource: booking
    })),
    loading,
    page,
    totalPages: Math.ceil(totalCount / pageSize),
    setPage,
    refresh: fetchBookings,
    createBooking
  }
}
