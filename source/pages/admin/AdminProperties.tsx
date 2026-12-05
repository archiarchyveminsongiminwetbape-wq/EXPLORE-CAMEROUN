import { useEffect, useMemo, useState } from 'react'
import { Building2, Loader2, Search } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

interface AdminListing {
  id: string
  title: string
  type: string
  price_per_unit: number
  currency: string
  is_active: boolean
  capacity: number
  partner_profiles?: { company_name: string | null } | null
}

export default function AdminProperties() {
  const [listings, setListings] = useState<AdminListing[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all')

  const loadListings = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('listings')
      .select('id, title, type, price_per_unit, currency, is_active, capacity, partner_profiles(company_name)')
      .order('title')

    if (error) {
      toast.error('Impossible de charger les biens')
      setListings([])
    } else {
      setListings((data || []) as AdminListing[])
    }
    setLoading(false)
  }

  useEffect(() => {
    void loadListings()
  }, [])

  const filteredListings = useMemo(() => listings.filter((listing) => {
    const matchesSearch = listing.title.toLowerCase().includes(search.trim().toLowerCase())
    const matchesStatus = status === 'all'
      || (status === 'active' && listing.is_active)
      || (status === 'inactive' && !listing.is_active)
    return matchesSearch && matchesStatus
  }), [listings, search, status])

  const toggleListing = async (listing: AdminListing) => {
    const { error } = await supabase
      .from('listings')
      .update({ is_active: !listing.is_active, updated_at: new Date().toISOString() })
      .eq('id', listing.id)

    if (error) {
      toast.error('Modification impossible')
      return
    }

    toast.success(listing.is_active ? 'Annonce désactivée' : 'Annonce publiée')
    await loadListings()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a04e32]">Administration</p>
          <h1 className="mt-1 text-2xl font-bold text-[#17233c]">Gestion des biens</h1>
        </div>
        <Button variant="outline" onClick={() => void loadListings()} disabled={loading}>
          Actualiser
        </Button>
      </div>

      <div className="flex flex-col gap-3 border-y border-gray-200 py-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher un établissement"
            className="pl-9"
          />
        </div>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value as 'all' | 'active' | 'inactive')}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="all">Tous les statuts</option>
          <option value="active">Publiés</option>
          <option value="inactive">Inactifs</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-[#17233c]" />
        </div>
      ) : filteredListings.length === 0 ? (
        <div className="py-16 text-center text-gray-500">
          <Building2 className="mx-auto mb-3 h-8 w-8" />
          Aucun bien trouvé.
        </div>
      ) : (
        <div className="overflow-auto rounded-md border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left">
              <tr>
                <th className="p-3 font-medium">Bien</th>
                <th className="p-3 font-medium">Type</th>
                <th className="p-3 font-medium">Tarif</th>
                <th className="p-3 font-medium">Capacité</th>
                <th className="p-3 font-medium">Statut</th>
                <th className="p-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredListings.map((listing) => (
                <tr key={listing.id} className="border-t border-gray-100">
                  <td className="p-3">
                    <p className="font-semibold text-gray-900">{listing.title}</p>
                    <p className="text-xs text-gray-500">{listing.partner_profiles?.company_name || 'Partenaire non renseigné'}</p>
                  </td>
                  <td className="p-3 capitalize text-gray-600">{listing.type}</td>
                  <td className="p-3">{listing.price_per_unit.toLocaleString()} {listing.currency}</td>
                  <td className="p-3">{listing.capacity}</td>
                  <td className="p-3">
                    <Badge className={listing.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'}>
                      {listing.is_active ? 'Publié' : 'Inactif'}
                    </Badge>
                  </td>
                  <td className="p-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => void toggleListing(listing)}>
                      {listing.is_active ? 'Désactiver' : 'Publier'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
