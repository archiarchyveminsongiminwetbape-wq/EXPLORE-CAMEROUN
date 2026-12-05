import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { destinations } from '@/data/destinations'
import type { Destination as StaticDestination } from '@/data/destinations'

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

export function useDestinations(filters?: { region?: string; search?: string }) {
  return useQuery({
    queryKey: ['destinations', filters],
    queryFn: () => {
      let filteredDestinations = destinations.map(dest => ({
        id: dest.id,
        name: dest.name,
        description: dest.description,
        region: dest.region,
        latitude: 0,
        longitude: 0,
        cover_image_url: dest.image,
        highlights: dest.activities.join(', '),
        is_active: true,
        listing_count: dest.accommodations.length,
        created_at: new Date(),
        updated_at: new Date()
      } as Destination))

      if (filters?.search) {
        const searchLower = filters.search.toLowerCase()
        filteredDestinations = filteredDestinations.filter(dest =>
          dest.name.toLowerCase().includes(searchLower) ||
          dest.description.toLowerCase().includes(searchLower) ||
          dest.region.toLowerCase().includes(searchLower)
        )
      }

      if (filters?.region && filters.region !== 'all') {
        filteredDestinations = filteredDestinations.filter(dest =>
          dest.region === filters.region
        )
      }

      return filteredDestinations
    }
  })
}

export function useDestination(id: string) {
  return useQuery({
    queryKey: ['destination', id],
    queryFn: () => {
      const dest = destinations.find(d => d.id === id)
      if (!dest) return null

      return {
        id: dest.id,
        name: dest.name,
        description: dest.description,
        region: dest.region,
        latitude: 0,
        longitude: 0,
        cover_image_url: dest.image,
        highlights: dest.activities.join(', '),
        is_active: true,
        listing_count: dest.accommodations.length,
        created_at: new Date(),
        updated_at: new Date()
      } as Destination
    },
    enabled: !!id
  })
}