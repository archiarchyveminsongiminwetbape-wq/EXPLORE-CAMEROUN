import { useEffect, useState } from 'react'
import { Loader2, PlugZap } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { partnerService, type IntegrationStatus, type PartnerIntegration } from '@/services/partnerService'

const statusLabels: Record<IntegrationStatus, string> = {
  requested: 'Demande reçue',
  reviewing: 'En cours d’étude',
  needs_info: 'Informations requises',
  connected: 'Connecté',
  rejected: 'Non retenu',
  error: 'À vérifier'
}

const statusOptions: IntegrationStatus[] = ['requested', 'reviewing', 'needs_info', 'rejected', 'error', 'connected']

export default function PartnerIntegrations() {
  const [requests, setRequests] = useState<PartnerIntegration[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [savingId, setSavingId] = useState('')
  const [adapterReady, setAdapterReady] = useState<Record<string, boolean>>({})
  const [messages, setMessages] = useState<Record<string, string>>({})

  const loadRequests = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const rows = await partnerService.getIntegrationRequests()
      setRequests(rows)
      setMessages(Object.fromEntries(rows.map((row) => [row.id, row.status_message || ''])))
    } catch {
      setLoadError('Impossible de charger les demandes. Vérifiez la connexion et les droits administrateur.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRequests()
  }, [])

  const updateRequest = async (request: PartnerIntegration, nextStatus: IntegrationStatus) => {
    if (nextStatus === 'connected' && !adapterReady[request.id]) {
      toast.error('Confirmez que le connecteur serveur a été installé et testé.')
      return
    }

    setSavingId(request.id)
    try {
      await partnerService.updateIntegrationRequest(request.id, {
        status: nextStatus,
        status_message: messages[request.id]?.trim() || null
      })
      toast.success('Demande mise à jour.')
      await loadRequests()
    } catch {
      toast.error('La mise à jour a échoué.')
    } finally {
      setSavingId('')
    }
  }

  return (
    <main className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <p className="text-sm font-semibold uppercase text-green-700">Partenaires</p>
          <h1 className="mt-2 text-2xl font-bold">Demandes de connexion API</h1>
          <p className="mt-2 text-sm text-gray-600">Vérifiez les capacités et le connecteur serveur avant d’activer une synchronisation.</p>
        </div>
        <Button type="button" variant="outline" onClick={() => void loadRequests()} disabled={loading}>
          Actualiser
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-green-700" /></div>
      ) : loadError ? (
        <p role="alert" className="my-6 border-l-4 border-red-500 bg-red-50 p-4 text-red-800">{loadError}</p>
      ) : requests.length === 0 ? (
        <div className="py-16 text-center text-gray-600">Aucune demande de connexion pour le moment.</div>
      ) : (
        <div className="divide-y divide-gray-200">
          {requests.map((request) => (
            <section key={request.id} className="grid gap-5 py-6 lg:grid-cols-[1fr_1.2fr]">
              <div>
                <div className="flex items-center gap-2">
                  <PlugZap className="h-5 w-5 text-green-700" />
                  <h2 className="font-semibold">{request.partner_profiles?.company_name || 'Partenaire'}</h2>
                </div>
                <p className="mt-2 text-sm text-gray-800">Logiciel : <strong>{request.provider_name}</strong></p>
                <p className="mt-1 text-sm text-gray-600">
                  Capacités demandées : {request.capabilities.map((capability) => capability === 'rates' ? 'tarifs' : capability === 'availability' ? 'disponibilités' : capability).join(', ')}
                </p>
                <p className="mt-2 text-xs text-gray-500">Demandé le {new Date(request.updated_at).toLocaleDateString('fr-FR')}</p>
                {request.last_sync_at && (
                  <p className="mt-1 text-xs text-gray-500">
                    Dernière sync : {new Date(request.last_sync_at).toLocaleString('fr-FR')} · {request.last_sync_status === 'success' ? 'Réussie' : 'Erreur'}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <label className="grid gap-1 text-sm font-medium text-gray-700">
                  Message au partenaire
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={messages[request.id] || ''}
                    onChange={(event) => setMessages((current) => ({ ...current, [request.id]: event.target.value }))}
                    className="resize-y rounded-md border border-gray-300 px-3 py-2"
                    placeholder="Précisez la compatibilité ou les informations nécessaires."
                  />
                </label>
                <div className="flex flex-wrap items-end gap-3">
                  <label className="grid gap-1 text-sm font-medium text-gray-700">
                    État · {statusLabels[request.status]}
                    <select
                      value={request.status}
                      onChange={(event) => void updateRequest(request, event.target.value as IntegrationStatus)}
                      disabled={savingId === request.id}
                      className="min-w-52 rounded-md border border-gray-300 bg-white px-3 py-2"
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status} disabled={status === 'connected' && !adapterReady[request.id]}>
                          {statusLabels[status]}
                        </option>
                      ))}
                    </select>
                  </label>
                  {request.status !== 'connected' && (
                    <label className="flex max-w-sm items-start gap-2 pb-2 text-xs text-gray-600">
                      <input
                        type="checkbox"
                        checked={Boolean(adapterReady[request.id])}
                        onChange={(event) => setAdapterReady((current) => ({ ...current, [request.id]: event.target.checked }))}
                        className="mt-0.5"
                      />
                      Connecteur serveur installé et testé
                    </label>
                  )}
                  {savingId === request.id && <Loader2 className="h-4 w-4 animate-spin text-green-700" />}
                </div>
                <p className="text-xs text-gray-500">Ne marquez « Connecté » qu’après avoir testé la synchronisation avec les identifiants du partenaire côté serveur.</p>
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  )
}
