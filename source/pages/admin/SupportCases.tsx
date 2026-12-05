import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { supportService, type SupportCase, type SupportStatus } from '@/services/supportService'

const statusLabels: Record<SupportStatus, string> = {
  open: 'Nouvelle demande',
  in_review: 'En étude',
  awaiting_partner: 'Réponse partenaire attendue',
  refunded: 'Remboursée',
  closed: 'Clôturée',
  rejected: 'Rejetée'
}

export default function SupportCases() {
  const [cases, setCases] = useState<SupportCase[]>([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState('')
  const [values, setValues] = useState<Record<string, { status: SupportStatus; resolution: string; refundAmount: string; refundReference: string }>>({})

  const loadCases = async () => {
    setLoading(true)
    try {
      const rows = await supportService.getCases()
      setCases(rows)
      setValues(Object.fromEntries(rows.map((item) => [item.id, {
        status: item.status,
        resolution: item.resolution || '',
        refundAmount: item.refund_amount?.toString() || '',
        refundReference: item.refund_reference || ''
      }])))
    } catch {
      toast.error('Impossible de charger les réclamations.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadCases() }, [])

  const saveCase = async (item: SupportCase) => {
    const current = values[item.id]
    if (!current?.resolution.trim()) {
      toast.error('Ajoutez une résolution ou une réponse avant de clôturer la demande.')
      return
    }

    if (current.status === 'refunded') {
      if (!Number(current.refundAmount) || Number(current.refundAmount) <= 0 || !current.refundReference.trim()) {
        toast.error('Un remboursement exige un montant et une référence.')
        return
      }
    }

    setSavingId(item.id)
    try {
      await supportService.updateCase(item.id, {
        status: current.status,
        resolution: current.resolution,
        refundAmount: current.status === 'refunded' ? Number(current.refundAmount) : null,
        refundReference: current.status === 'refunded' ? current.refundReference : null
      })
      toast.success('Demande après-vente mise à jour.')
      await loadCases()
    } catch {
      toast.error('La mise à jour a échoué.')
    } finally {
      setSavingId('')
    }
  }

  return (
    <main className="mx-auto max-w-6xl">
      <header className="border-b border-gray-200 pb-6">
        <p className="text-sm font-semibold uppercase text-red-700">Après-vente</p>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Réclamations, annulations et remboursements</h1>
      </header>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-green-700" /></div>
      ) : cases.length === 0 ? (
        <p className="py-16 text-center text-gray-600">Aucune demande après-vente.</p>
      ) : (
        <div className="divide-y divide-gray-200">
          {cases.map((item) => {
            const current = values[item.id] || { status: item.status, resolution: item.resolution || '', refundAmount: '', refundReference: '' }
            return (
              <section key={item.id} className="grid gap-5 py-6 lg:grid-cols-[1fr_1.2fr]">
                <div>
                  <p className="text-xs text-gray-500">#{item.id.slice(0, 8)} · {new Date(item.created_at).toLocaleString('fr-FR')}</p>
                  <h2 className="mt-2 font-semibold text-gray-900">{item.subject}</h2>
                  <p className="mt-1 text-sm text-gray-600">{item.description}</p>
                  <p className="mt-3 text-xs text-gray-500">Catégorie : {item.category}{item.booking_id ? ` · Réservation ${item.booking_id}` : ''}</p>
                </div>
                <div className="space-y-3">
                  <label className="grid gap-1 text-sm font-medium text-gray-700">
                    Statut
                    <select
                      value={current.status}
                      onChange={(event) => setValues((previous) => ({ ...previous, [item.id]: { ...current, status: event.target.value as SupportStatus } }))}
                      className="rounded-md border border-gray-300 bg-white px-3 py-2"
                    >
                      {(Object.keys(statusLabels) as SupportStatus[]).map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
                    </select>
                  </label>
                  {current.status === 'refunded' && (
                    <div className="grid grid-cols-2 gap-3">
                      <label className="grid gap-1 text-sm font-medium text-gray-700">Montant
                        <input type="number" min="1" value={current.refundAmount} onChange={(event) => setValues((previous) => ({ ...previous, [item.id]: { ...current, refundAmount: event.target.value } }))} className="rounded-md border border-gray-300 px-3 py-2" />
                      </label>
                      <label className="grid gap-1 text-sm font-medium text-gray-700">Référence
                        <input value={current.refundReference} onChange={(event) => setValues((previous) => ({ ...previous, [item.id]: { ...current, refundReference: event.target.value } }))} className="rounded-md border border-gray-300 px-3 py-2" />
                      </label>
                    </div>
                  )}
                  <label className="grid gap-1 text-sm font-medium text-gray-700">
                    Résolution / réponse
                    <textarea value={current.resolution} onChange={(event) => setValues((previous) => ({ ...previous, [item.id]: { ...current, resolution: event.target.value } }))} rows={3} className="rounded-md border border-gray-300 px-3 py-2" />
                  </label>
                  <Button type="button" disabled={savingId === item.id} onClick={() => void saveCase(item)}>
                    {savingId === item.id ? 'Enregistrement…' : 'Enregistrer'}
                  </Button>
                </div>
              </section>
            )
          })}
        </div>
      )}
    </main>
  )
}
