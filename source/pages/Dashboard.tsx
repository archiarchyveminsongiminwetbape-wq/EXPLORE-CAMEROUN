import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, CheckCircle2, Clock3, RefreshCw, Users, XCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { useAuth } from '@/contexts/AuthContext'
import { reservationRequestService, type ReservationRequest } from '@/services/reservationRequestService'

const roomTypeLabels = {
  standard: 'Standard',
  deluxe: 'Deluxe',
  suite: 'Suite',
  family: 'Familiale'
} as const

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('fr-FR')
}

export default function Dashboard() {
  const { user, profile } = useAuth()
  const [reservationRequests, setReservationRequests] = useState<ReservationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    if (!user?.id) {
      setLoading(false)
      return
    }

    setLoading(true)
    setLoadError('')
    void reservationRequestService.getCustomerReservationRequests(user.id)
      .then((requests) => {
        if (active) setReservationRequests(requests)
      })
      .catch((error) => {
        console.error('Erreur de chargement des demandes de réservation:', error)
        if (active) setLoadError('Impossible de charger vos demandes. Vérifiez votre connexion puis réessayez.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [user?.id, refreshKey])

  const pendingCount = reservationRequests.filter((request) => request.status === 'pending').length
  const confirmedCount = reservationRequests.filter((request) => request.status === 'confirmed').length
  const rejectedCount = reservationRequests.filter((request) => request.status === 'rejected').length

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">Mes séjours</h1>
            <p className="text-gray-600">Bienvenue {profile?.full_name || user?.email || ''}</p>
            <p className="mt-1 text-sm text-gray-500">Suivez la vérification et la réponse du partenaire pour vos demandes d’hébergement.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={loading}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-amber-600" />En attente</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-amber-600">{pendingCount}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600" />Confirmées</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-green-600">{confirmedCount}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><XCircle className="h-4 w-4 text-red-600" />Refusées</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-red-600">{rejectedCount}</p>
            </CardContent>
          </Card>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Demandes de réservation d’hébergement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {loadError && (
              <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">
                <p>{loadError}</p>
                <button type="button" className="mt-2 font-semibold underline" onClick={() => setRefreshKey((key) => key + 1)}>
                  Réessayer
                </button>
              </div>
            )}
            {loading ? (
              <p role="status" className="text-sm text-gray-600">Chargement de vos demandes…</p>
            ) : reservationRequests.length === 0 && !loadError ? (
              <div className="rounded-xl bg-slate-50 p-6 text-center">
                <CalendarDays className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                <p className="font-medium text-slate-800">Aucune demande d’hébergement pour le moment.</p>
                <Link to="/listings" className="mt-3 inline-block font-semibold text-green-700 hover:underline">
                  Découvrir les hébergements
                </Link>
              </div>
            ) : (
              reservationRequests.map((request) => {
                const search = new URLSearchParams({
                  start: request.start_date,
                  end: request.end_date,
                  rooms: String(request.room_count),
                  guests: String(request.guest_count),
                  roomType: request.room_type
                })
                const status = {
                  pending: { label: 'En attente de validation du partenaire', className: 'bg-amber-100 text-amber-900' },
                  confirmed: { label: 'Confirmée par le partenaire', className: 'bg-green-100 text-green-900' },
                  rejected: { label: 'Refusée par le partenaire', className: 'bg-red-100 text-red-900' }
                }[request.status]

                return (
                  <article key={request.id} className="rounded-xl border border-slate-200 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="font-semibold text-slate-900">{request.listings?.title || 'Hébergement'}</h2>
                        <p className="mt-1 text-sm text-slate-600">
                          {formatDate(request.start_date)} – {formatDate(request.end_date)} · {request.room_count} chambre(s) · {request.guest_count} personne(s)
                        </p>
                        <p className="text-sm text-slate-600">
                          Chambre {roomTypeLabels[request.room_type]}
                          <span className="ml-2 inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" />{request.guest_name}</span>
                        </p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}>
                        {status.label}
                      </span>
                    </div>
                    <p className="mt-3 font-semibold text-slate-900">
                      {request.status === 'rejected' ? 'Tarif proposé' : 'Prix confirmé'} : {Number(request.confirmed_total_price).toLocaleString('fr-FR')} {request.currency}
                    </p>
                    {request.rejection_reason && (
                      <p className="mt-2 text-sm text-red-800">Motif du refus : {request.rejection_reason}</p>
                    )}
                    <Link
                      to={`/listings/${request.listing_id}?${search.toString()}`}
                      className="mt-3 inline-block text-sm font-semibold text-green-700 hover:underline"
                    >
                      Voir le détail de la demande
                    </Link>
                  </article>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>
      </main>
      <Footer />
    </div>
  )
}
