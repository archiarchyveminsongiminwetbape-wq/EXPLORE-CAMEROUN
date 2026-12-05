import { prisma } from '@/lib/prisma'

export interface Destination {
  id: string
  name: string
  description: string
  region: string
  latitude: number
  longitude: number
  cover_image_url: string
  highlights?: string
  is_active: boolean
  listing_count: number
  created_at: Date
  updated_at: Date
}

export const destinationService = {
  async getAllDestinations(): Promise<Destination[]> {
    const destinations = await prisma.destinations.findMany({
      where: { is_active: true },
      include: {
        _count: {
          select: { listings: true }
        }
      },
      orderBy: { name: 'asc' }
    })

    return destinations.map(dest => ({
      id: dest.id,
      name: dest.name,
      description: dest.description,
      region: dest.region,
      latitude: dest.latitude,
      longitude: dest.longitude,
      cover_image_url: dest.cover_image_url,
      highlights: dest.highlights,
      is_active: dest.is_active,
      listing_count: dest._count.listings,
      created_at: dest.created_at,
      updated_at: dest.updated_at
    }))
  },

  async getDestinationById(id: string): Promise<Destination | null> {
    const dest = await prisma.destinations.findUnique({
      where: { id },
      include: {
        _count: {
          select: { listings: true }
        },
        listings: {
          where: { is_active: true },
          include: {
            listing_images: true
          },
          take: 6
        }
      }
    })

    if (!dest) return null

    return {
      id: dest.id,
      name: dest.name,
      description: dest.description,
      region: dest.region,
      latitude: dest.latitude,
      longitude: dest.longitude,
      cover_image_url: dest.cover_image_url,
      highlights: dest.highlights,
      is_active: dest.is_active,
      listing_count: dest._count.listings,
      created_at: dest.created_at,
      updated_at: dest.updated_at
    }
  },

  async getDestinationsByRegion(region: string): Promise<Destination[]> {
    const destinations = await prisma.destinations.findMany({
      where: { 
        region,
        is_active: true
      },
      include: {
        _count: {
          select: { listings: true }
        }
      },
      orderBy: { name: 'asc' }
    })

    return destinations.map(dest => ({
      id: dest.id,
      name: dest.name,
      description: dest.description,
      region: dest.region,
      latitude: dest.latitude,
      longitude: dest.longitude,
      cover_image_url: dest.cover_image_url,
      highlights: dest.highlights,
      is_active: dest.is_active,
      listing_count: dest._count.listings,
      created_at: dest.created_at,
      updated_at: dest.updated_at
    }))
  },

  async searchDestinations(query: string): Promise<Destination[]> {
    const destinations = await prisma.destinations.findMany({
      where: {
        is_active: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { region: { contains: query, mode: 'insensitive' } }
        ]
      },
      include: {
        _count: {
          select: { listings: true }
        }
      },
      orderBy: { name: 'asc' }
    })

    return destinations.map(dest => ({
      id: dest.id,
      name: dest.name,
      description: dest.description,
      region: dest.region,
      latitude: dest.latitude,
      longitude: dest.longitude,
      cover_image_url: dest.cover_image_url,
      highlights: dest.highlights,
      is_active: dest.is_active,
      listing_count: dest._count.listings,
      created_at: dest.created_at,
      updated_at: dest.updated_at
    }))
  },

  async createDestination(data: {
    name: string
    description: string
    region: string
    latitude: number
    longitude: number
    cover_image_url: string
    highlights?: string
  }): Promise<Destination> {
    const destination = await prisma.destinations.create({
      data: {
        id: crypto.randomUUID(),
        ...data,
        is_active: true,
        listing_count: 0,
        created_at: new Date(),
        updated_at: new Date()
      }
    })

    return {
      id: destination.id,
      name: destination.name,
      description: destination.description,
      region: destination.region,
      latitude: destination.latitude,
      longitude: destination.longitude,
      cover_image_url: destination.cover_image_url,
      highlights: destination.highlights,
      is_active: destination.is_active,
      listing_count: destination.listing_count,
      created_at: destination.created_at,
      updated_at: destination.updated_at
    }
  }
}