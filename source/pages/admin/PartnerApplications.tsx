import { useEffect, useState } from 'react'
import { BadgeCheck, Building2, Clock3, Loader2, MapPin, Phone, RefreshCw, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { partnerService, type PartnerApplication } from '@/services/partnerService'

const businessTypeLabels: Record<PartnerApplication['business_type'], string> = {
  hotel: 'Hébergement',
  restaurant: 'Restaurant',
  activity: 'Activité touristique',
  transport: 'Transport',
  agency: 'Agence de voyage',
  other: 'Autre activité touristique',
}

export default function PartnerApplications() {
  const [applications, setApplications] = useState<PartnerApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState('')

  const loadApplications = async () => {
    setLoading(true)
    try {
      setApplications(await partnerService.getApplications())
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible de charger les demandes partenaires.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadApplications()
  }, [])

  const reviewApplication = async (application: PartnerApplication, decision: 'approve' | 'reject') => {
    let rejectionNote: string | undefined
    if (decision === 'approve') {
      if (!window.confirm(`Approuver ${application.company_name} et associer l’établissement à son compte ?`)) return
    } else {
      const response = window.prompt('Motif du refus à communiquer au demandeur :')
      if (!response?.trim()) return
      rejectionNote = response.trim()
    }

    setSavingId(application.id)
    try {
      await partnerService.reviewApplication(application.id, decision, rejectionNote)
      toast.success(decision === 'approve'
        ? 'Établissement approuvé et associé au compte partenaire.'
        : 'Demande refusée.')
      await loadApplications()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Le traitement de la demande a échoué.')
    } finally {
      setSavingId('')
    }
  }

  const pendingCount = applications.filter((application) => application.status === 'pending').length

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a04e32]">Administration</p>
          <h1 className="mt-1 text-2xl font-bold text-[#17233c]">Demandes partenaires</h1>
          <p className="mt-2 text-sm text-gray-600">Vérifiez les établissements avant de leur ouvrir l’espace de gestion.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => void loadApplications()} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Actualiser
        </Button>
      </header>

      <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <Clock3 className="h-5 w-5 shrink-0 text-amber-700" />
        <p className="text-sm text-amber-950">
          <strong>{pendingCount}</strong> demande(s) en attente de vérification.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-[#17233c]" /></div>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center text-gray-500">
          <Building2 className="mx-auto mb-3 h-8 w-8" />
          Aucune demande partenaire pour le moment.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((application) => {
            const isPending = application.status === 'pending'
            const statusLabel = application.status === 'pending'
              ? 'À vérifier'
              : application.status === 'approved' ? 'Approuvée' : 'Refusée'

            return (
              <article key={application.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-gray-900">{application.company_name}</h2>
                        <Badge variant={application.status === 'approved' ? 'default' : 'outline'}>
                          {statusLabel}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-gray-600">
                        {businessTypeLabels[application.business_type]} · dossier du {new Date(application.created_at).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  </div>

                  {isPending && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        disabled={savingId === application.id}
                        onClick={() => void reviewApplication(application, 'approve')}
                      >
                        {savingId === application.id
                          ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          : <BadgeCheck className="mr-2 h-4 w-4" />}
                        Approuver
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={savingId === application.id}
                        onClick={() => void reviewApplication(application, 'reject')}
                      >
                        <XCircle className="mr-2 h-4 w-4" />
                        Refuser
                      </Button>
                    </div>
                  )}
                </div>

                <div className="mt-5 grid gap-3 rounded-xl bg-gray-50 p-4 text-sm text-gray-700 sm:grid-cols-2">
                  <p><strong>Demandeur :</strong> {application.applicant_name}</p>
                  <p><strong>Email :</strong> <a className="text-green-800 hover:underline" href={`mailto:${application.contact_email}`}>{application.contact_email}</a></p>
                  <p className="inline-flex items-center gap-2"><Phone className="h-4 w-4 text-gray-500" />{application.contact_phone}</p>
                  <p className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-gray-500" />{application.city}</p>
                  {application.website && (
                    <p className="sm:col-span-2">
                      <strong>Site web :</strong>{' '}
                      <a className="break-all text-green-800 hover:underline" href={application.website} target="_blank" rel="noopener noreferrer">
                        {application.website}
                      </a>
                    </p>
                  )}
                  {application.description && (
                    <p className="whitespace-pre-wrap sm:col-span-2"><strong>Présentation :</strong> {application.description}</p>
                  )}
                  {application.rejection_reason && (
                    <p className="text-rose-800 sm:col-span-2"><strong>Motif du refus :</strong> {application.rejection_reason}</p>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
