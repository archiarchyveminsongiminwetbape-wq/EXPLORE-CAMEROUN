import { useEffect, useMemo, useState } from 'react'
import { Loader2, Search, Users } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

interface AdminProfile {
  id: string
  email: string
  full_name: string | null
  role: string
  created_at: string
}

export default function AdminUsers() {
  const [profiles, setProfiles] = useState<AdminProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const loadProfiles = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, created_at')
      .order('created_at', { ascending: false })

    if (error) {
      toast.error('Impossible de charger les utilisateurs')
      setProfiles([])
    } else {
      setProfiles((data || []) as AdminProfile[])
    }
    setLoading(false)
  }

  useEffect(() => {
    void loadProfiles()
  }, [])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return profiles.filter((profile) =>
      [profile.email, profile.full_name, profile.role]
        .some((value) => value?.toLowerCase().includes(query))
    )
  }, [profiles, search])

  const updateRole = async (profile: AdminProfile, role: 'user' | 'owner' | 'Admin') => {
    const { error } = await supabase
      .from('profiles')
      .update({ role, updated_at: new Date().toISOString() })
      .eq('id', profile.id)

    if (error) {
      toast.error('Modification du rôle impossible')
      return
    }

    toast.success('Rôle mis à jour')
    await loadProfiles()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a04e32]">Administration</p>
          <h1 className="mt-1 text-2xl font-bold text-[#17233c]">Gestion des utilisateurs</h1>
        </div>
        <Button variant="outline" onClick={() => void loadProfiles()} disabled={loading}>Actualiser</Button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom, email ou rôle" className="pl-9" />
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-[#17233c]" /></div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-gray-500"><Users className="mx-auto mb-3 h-8 w-8" />Aucun utilisateur trouvé.</div>
      ) : (
        <div className="overflow-auto rounded-md border">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left"><tr><th className="p-3">Utilisateur</th><th className="p-3">Email</th><th className="p-3">Rôle</th><th className="p-3">Inscription</th><th className="p-3 text-right">Action</th></tr></thead>
            <tbody>{filtered.map((profile) => (
              <tr key={profile.id} className="border-t">
                <td className="p-3 font-medium">{profile.full_name || 'Utilisateur'}</td>
                <td className="p-3">{profile.email || '-'}</td>
                <td className="p-3"><Badge variant="outline">{profile.role || 'user'}</Badge></td>
                <td className="p-3">{profile.created_at ? new Date(profile.created_at).toLocaleDateString() : '-'}</td>
                <td className="p-3 text-right">
                  <select
                    value={profile.role}
                    onChange={(event) => void updateRole(profile, event.target.value as 'user' | 'owner' | 'Admin')}
                    className="h-9 rounded-md border border-input bg-transparent px-3"
                  >
                    <option value="user">Utilisateur</option>
                    <option value="owner">Partenaire</option>
                    <option value="Admin">Administrateur</option>
                  </select>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}
