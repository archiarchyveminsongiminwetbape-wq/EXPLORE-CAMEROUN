import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { bookingService } from '@/services/bookingService'

export function useBookings(tourist_id?: string) {
  return useQuery({
    queryKey: ['bookings', tourist_id],
    queryFn: () => {
      if (tourist_id) {
        return bookingService.getUserBookings(tourist_id)
      }
      return []
    },
    enabled: !!tourist_id
  })
}

export function useBooking(id: string) {
  return useQuery({
    queryKey: ['booking', id],
    queryFn: () => bookingService.getBookingById(id),
    enabled: !!id
  })
}

export function useCreateBooking() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      tourist_id,
      items,
      notes
    }: {
      tourist_id: string
      items: Array<{
        listing_id: string
        start_date: Date
        end_date: Date
        quantity: number
      }>
      notes?: string
    }) => bookingService.createBooking(tourist_id, items, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
    }
  })
}

export function useUpdateBookingStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      bookingService.updateBookingStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
    }
  })
}

export function useCancelBooking() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => bookingService.cancelBooking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
    }
  })
}