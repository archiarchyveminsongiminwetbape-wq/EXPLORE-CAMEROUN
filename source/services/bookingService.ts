import { prisma } from '@/lib/prisma'

export interface BookingItem {
  id: string
  booking_id: string
  listing_id: string
  start_date: Date
  end_date: Date
  quantity: number
  unit_price: number
  subtotal: number
  created_at: Date
  listings?: any
  bookings?: any
}

export interface Booking {
  id: string
  tourist_id: string
  status: string
  total_amount: number
  currency: string
  qr_code_url: string | null
  notes: string | null
  created_at: Date
  updated_at: Date
  booking_items?: BookingItem[]
  users?: any
  payments?: any[]
}

export const bookingService = {
  async createBooking(
    tourist_id: string,
    items: Array<{
      listing_id: string
      start_date: Date
      end_date: Date
      quantity: number
    }>,
    notes?: string
  ): Promise<any> {
    // Calculate total amount
    let total_amount = 0
    const booking_items_data = []

    for (const item of items) {
      const listing = await prisma.listings.findUnique({
        where: { id: item.listing_id }
      })

      if (!listing) {
        throw new Error(`Listing ${item.listing_id} not found`)
      }

      const days = Math.ceil(
        (item.end_date.getTime() - item.start_date.getTime()) / (1000 * 60 * 60 * 24)
      )
      const subtotal = listing.price_per_unit * days * item.quantity
      total_amount += subtotal

      booking_items_data.push({
        id: crypto.randomUUID(),
        listing_id: item.listing_id,
        start_date: item.start_date,
        end_date: item.end_date,
        quantity: item.quantity,
        unit_price: listing.price_per_unit,
        subtotal,
        created_at: new Date()
      })
    }

    return await prisma.bookings.create({
      data: {
        id: crypto.randomUUID(),
        tourist_id,
        total_amount,
        currency: 'XAF',
        status: 'pending',
        notes,
        created_at: new Date(),
        updated_at: new Date(),
        booking_items: {
          create: booking_items_data
        }
      },
      include: {
        booking_items: {
          include: {
            listings: {
              include: {
                listing_images: true
              }
            }
          }
        }
      }
    })
  },

  async getBookingById(id: string): Promise<any> {
    return await prisma.bookings.findUnique({
      where: { id },
      include: {
        booking_items: {
          include: {
            listings: {
              include: {
                listing_images: true,
                destinations: true
              }
            }
          }
        },
        users: {
          select: {
            first_name: true,
            last_name: true,
            email: true,
            phone: true
          }
        },
        payments: true
      }
    })
  },

  async getUserBookings(tourist_id: string): Promise<any[]> {
    return await prisma.bookings.findMany({
      where: { tourist_id },
      include: {
        booking_items: {
          include: {
            listings: {
              include: {
                listing_images: true,
                destinations: true
              }
            }
          }
        },
        payments: true
      },
      orderBy: { created_at: 'desc' }
    })
  },

  async updateBookingStatus(
    id: string,
    status: string
  ): Promise<any> {
    return await prisma.bookings.update({
      where: { id },
      data: { status },
      include: {
        booking_items: true,
        payments: true
      }
    })
  },

  async cancelBooking(id: string): Promise<any> {
    return await prisma.bookings.update({
      where: { id },
      data: { status: 'cancelled' },
      include: {
        booking_items: true,
        payments: true
      }
    })
  }
}