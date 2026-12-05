import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { listingService } from '@/services/listingService'

export function useListings(filters?: {
  destination_id?: string
  type?: string
  min_price?: number
  max_price?: number
  search?: string
}) {
  return useQuery({
    queryKey: ['listings', filters],
    queryFn: () => {
      if (filters?.search) {
        return listingService.searchListings(filters.search)
      } else if (filters?.type) {
        return listingService.getListingsByType(filters.type)
      }
      return listingService.getAllListings(filters)
    }
  })
}

export function useListing(id: string) {
  return useQuery({
    queryKey: ['listing', id],
    queryFn: () => listingService.getListingById(id),
    enabled: !!id
  })
}

export function useListingAvailability(checkIn: string, checkOut: string, enabled: boolean) {
  const validRange = Boolean(checkIn && checkOut && checkIn < checkOut)

  return useQuery({
    queryKey: ['listing-availability', checkIn, checkOut],
    queryFn: () => listingService.getAvailabilityForDateRange(checkIn, checkOut),
    enabled: enabled && validRange
  })
}

export function useCheckAvailability() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      listing_id,
      start_date,
      end_date
    }: {
      listing_id: string
      start_date: Date
      end_date: Date
    }) => listingService.checkAvailability(listing_id, start_date, end_date),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listings'] })
    }
  })
}