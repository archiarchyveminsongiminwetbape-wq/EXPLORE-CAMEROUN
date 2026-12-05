import { useEffect, useState } from 'react'
import { CreditCard, Loader2, Search } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Input } from '@/components/ui/input'

interface PaymentRow {
  id: string
  amount?: number
  currency?: string
  status?: string
  method?: string
  reference?: string
  created_at?: string
  tx_ref?: string
  customer_email?: string
}

export default function AdminPayments() {
  const [rows, setRows] = useState<PaymentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setErrorMessage('')

      const payments = await supabase
        .from('payments')
        .select('id, amount, currency, status, method, reference, created_at')
        .order('created_at', { ascending: false })
        .limit(200)

      if (!payments.error) {
        if (active) setRows((payments.data || []) as PaymentRow[])
      } else {
        const transactions = await supabase
          .from('transactions')
          .select('id, tx_ref, amount, currency, status, customer_email, created_at')
          .order('created_at', { ascending: false })
          .limit(200)

        if (transactions.error) {
          if (active) setErrorMessage('Aucune table de paiements n’est disponible dans cette base.')
        } else if (active) {
          setRows((transactions.data || []) as PaymentRow[])
        }
      }

      if (active) setLoading(false)
    }

    void load()
    return () => { active = false }
  }, [])

  const query = search.trim().toLowerCase()
  const filtered = rows.filter((row) =>
    [row.id, row.reference, row.tx_ref, row.customer_email, row.status, row.method]
      .some((value) => String(value ?? '').toLowerCase().includes(query))
  )

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a04e32]">Administration</p>
        <h1 className="mt-1 text-2xl font-bold text-[#17233c]">Gestion des paiements</h1>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Référence, email ou statut" className="pl-9" />
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-[#17233c]" /></div>
      ) : errorMessage ? (
        <div className="border-l-4 border-amber-500 bg-amber-50 p-4 text-amber-900">{errorMessage}</div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-gray-500"><CreditCard className="mx-auto mb-3 h-8 w-8" />Aucun paiement trouvé.</div>
      ) : (
        <div className="overflow-auto rounded-md border">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left"><tr><th className="p-3">Référence</th><th className="p-3">Montant</th><th className="p-3">Email</th><th className="p-3">Statut</th><th className="p-3">Date</th></tr></thead>
            <tbody>{filtered.map((row) => (
              <tr key={row.id} className="border-t">
                <td className="p-3 font-mono text-xs">{row.reference || row.tx_ref || row.id}</td>
                <td className="p-3">{row.amount?.toLocaleString() || '0'} {row.currency || 'XAF'}</td>
                <td className="p-3">{row.customer_email || '-'}</td>
                <td className="p-3">{row.status || '-'}</td>
                <td className="p-3">{row.created_at ? new Date(row.created_at).toLocaleString() : '-'}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}
