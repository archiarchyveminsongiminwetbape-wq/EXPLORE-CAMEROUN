import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { paymentService } from '@/services/paymentService'

export function usePayments(tourist_id?: string) {
  return useQuery({
    queryKey: ['payments', tourist_id],
    queryFn: () => {
      if (tourist_id) {
        return paymentService.getUserPayments(tourist_id)
      }
      return []
    },
    enabled: !!tourist_id
  })
}

export function usePayment(id: string) {
  return useQuery({
    queryKey: ['payment', id],
    queryFn: () => paymentService.getPaymentById(id),
    enabled: !!id
  })
}

export function usePaymentsByBooking(booking_id: string) {
  return useQuery({
    queryKey: ['payments', booking_id],
    queryFn: () => paymentService.getPaymentsByBooking(booking_id),
    enabled: !!booking_id
  })
}

export function useCreatePayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      booking_id,
      amount,
      method,
      phone_number
    }: {
      booking_id: string
      amount: number
      method: 'mtn' | 'orange' | 'card'
      phone_number?: string
    }) => paymentService.createPayment(booking_id, amount, method, phone_number),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
    }
  })
}

export function useUpdatePaymentStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      status,
      reference,
      external_id
    }: {
      id: string
      status: string
      reference?: string
      external_id?: string
    }) => paymentService.updatePaymentStatus(id, status, reference, external_id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
    }
  })
}

export function useMarkPaymentAsFailed() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      paymentService.markPaymentAsFailed(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
    }
  })
}