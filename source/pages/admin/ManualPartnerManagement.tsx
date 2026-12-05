import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, MessageCircle, Phone, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { manualListingService, type ManualListing } from '@/services/manualListingService'
import { partnerService, type PriceConfirmationRequest } from '@/services/partnerService'

function todayValue() {
  return new Date().toISOString().slice(0, 10)
}

function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('237')) return digits
  if (digits.startsWith('0')) return `237${digits.slice(1)}`
  return digits.length === 9 ? `237${digits}` : digits
}

export default function ManualPartnerManagement() {
  const [listings, setListings] = useState<ManualListing[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [price, setPrice] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [date, setDate] = useState(todayValue)
  const [available, setAvailable] = useState(true)
  const [stock, setStock] = useState('1')
  const [dailyPrice, setDailyPrice] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [confirmations, setConfirmations] = useState<PriceConfirmationRequest[]>([])
  const [confirmationValues, setConfirmationValues] = useState<Record<string, { unit: string; total: string; minutes: string }>>({})

  const loadListings = async () => {
    setLoading(true)
    setErrorMessage('')
    try {
      const [rows, requests] = await Promise.all([
        manualListingService.getAllListings(),
        partnerService.getAllPriceConfirmations()
      ])
      setListings(rows)
      setConfirmations(requests)
      setSelectedId((current) => rows.some((listing) => listing.id === current) ? current : rows[0]?.id || '')
    } catch {
      setErrorMessage('Impossible de charger les annonces. Vérifiez la connexion à la base et les droits administrateur.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadListings()
  }, [])

  const selectedListing = listings.find((listing) => listing.id === selectedId) || null

  useEffect(() => {
    if (!selectedListing) return
    setPrice(String(selectedListing.price_per_unit))
    setIsActive(selectedListing.is_active)
  }, [selectedListing?.id, selectedListing?.price_per_unit, selectedListing?.is_active])

  useEffect(() => {
    const day = selectedListing?.availability_calendar.find((entry) => entry.date.slice(0, 10) === date)
    setAvailable(day?.is_available ?? true)
    setStock(String(day?.stock ?? 1))
    setDailyPrice(day?.price == null ? '' : String(day.price))
  }, [selectedListing?.id, selectedListing?.availability_calendar, date])

  const verifyCentralPrice = async (confirmation: PriceConfirmationRequest) => {
    const values = confirmationValues[confirmation.id] || { unit: '', total: '', minutes: '30' }
    const unit = Number(values.unit)
    const total = Number(values.total)
    const minutes = Number(values.minutes)
    if (!Number.isFinite(unit) || unit <= 0 || !Number.isFinite(total) || total <= 0 || !Number.isInteger(minutes) || minutes < 5) {
      toast.error('Indiquez un prix unitaire, un total et une durée de validité correcte.')
      return
    }

    setSaving(true)
    try {
      await partnerService.verifyPriceConfirmationByAdmin(confirmation.id, {
        unitPrice: unit,
        totalPrice: total,
        validityMinutes: minutes
      })
      toast.success('Prix confirmé par l’équipe centrale.')
      await loadListings()
    } catch {
      toast.error('La confirmation a échoué.')
    } finally {
      setSaving(false)
    }
  }

  const rejectCentralPrice = async (confirmation: PriceConfirmationRequest) => {
    const reason = window.prompt('Motif du refus ou proposition alternative :')
    if (!reason?.trim()) return

    setSaving(true)
    try {
      await partnerService.rejectPriceConfirmation(confirmation.id, reason)
      toast.success('Demande tarifaire rejetée.')
      await loadListings()
    } catch {
      toast.error('Le rejet n’a pas pu être enregistré.')
    } finally {
      setSaving(false)
    }
  }

  const saveBasePrice = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedListing) return
    const value = Number(price)
    if (!Number.isFinite(value) || value <= 0) {
      toast.error('Saisissez un tarif supérieur à zéro.')
      return
    }

    setSaving(true)
    try {
      await manualListingService.updateListing(selectedListing.id, {
        price_per_unit: value,
        is_active: isActive
      })
      toast.success('Tarif de référence et publication mis à jour.')
      await loadListings()
    } catch {
      toast.error('La mise à jour a échoué.')
    } finally {
      setSaving(false)
    }
  }

  const saveDateAvailability = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedListing) return
    const stockValue = Number(stock)
    const priceValue = dailyPrice === '' ? null : Number(dailyPrice)
    if (!date || !Number.isInteger(stockValue) || stockValue < 0 || (priceValue !== null && (!Number.isFinite(priceValue) || priceValue <= 0))) {
      toast.error('Vérifiez la date, le stock et le tarif de cette journée.')
      return
    }

    setSaving(true)
    try {
      await manualListingService.saveAvailability(selectedListing.id, {
        date,
        is_available: available,
        stock: stockValue,
        price: priceValue
      })
      toast.success('Disponibilité et tarif daté enregistrés.')
      await loadListings()
    } catch {
      toast.error('La mise à jour de la disponibilité a échoué.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <p className="text-sm font-semibold uppercase text-green-700">Niveau 3 · Gestion assistée</p>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">Mise à jour des offres partenaires</h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-600">
            Actualisez les informations reçues par téléphone ou WhatsApp. Le partenaire reste la source de confirmation des tarifs et disponibilités.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={() => void loadListings()} disabled={loading}>
          Actualiser
        </Button>
      </header>

      {confirmations.length > 0 && (
        <section className="border-b border-gray-200 py-6">
          <h2 className="font-semibold text-gray-900">Demandes de prix à vérifier</h2>
          <p className="mt-1 text-sm text-gray-600">N’acceptez que le tarif confirmé avec le partenaire pour les dates demandées.</p>
          <div className="mt-4 divide-y divide-gray-200">
            {confirmations.map((confirmation) => {
              const values = confirmationValues[confirmation.id] || { unit: '', total: '', minutes: '30' }
              return (
                <div key={confirmation.id} className="grid gap-3 py-4 lg:grid-cols-[1fr_130px_130px_110px_auto] lg:items-end">
                  <div>
                    <p className="font-medium">{confirmation.listings?.title || 'Annonce'}</p>
                    <p className="text-sm text-gray-600">Du {confirmation.start_date} au {confirmation.end_date} · {confirmation.quantity} unité(s)</p>
                    <p className="text-xs text-gray-500">Demandée le {new Date(confirmation.requested_at).toLocaleString('fr-FR')}</p>
                  </div>
                  <label className="grid gap-1 text-sm text-gray-700">Prix unitaire
                    <input type="number" min="1" value={values.unit} onChange={(event) => setConfirmationValues((current) => ({ ...current, [confirmation.id]: { ...values, unit: event.target.value } }))} className="rounded-md border border-gray-300 px-2 py-2" />
                  </label>
                  <label className="grid gap-1 text-sm text-gray-700">Prix total
                    <input type="number" min="1" value={values.total} onChange={(event) => setConfirmationValues((current) => ({ ...current, [confirmation.id]: { ...values, total: event.target.value } }))} className="rounded-md border border-gray-300 px-2 py-2" />
                  </label>
                  <label className="grid gap-1 text-sm text-gray-700">Validité (min)
                    <input type="number" min="5" value={values.minutes} onChange={(event) => setConfirmationValues((current) => ({ ...current, [confirmation.id]: { ...values, minutes: event.target.value } }))} className="rounded-md border border-gray-300 px-2 py-2" />
                  </label>
                  <div className="flex gap-2">
                    <Button type="button" disabled={saving} onClick={() => void verifyCentralPrice(confirmation)}>Confirmer</Button>
                    <Button type="button" variant="outline" disabled={saving} onClick={() => void rejectCentralPrice(confirmation)}>Rejeter</Button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-green-700" /></div>
      ) : errorMessage ? (
        <p role="alert" className="my-6 border-l-4 border-red-500 bg-red-50 p-4 text-red-800">{errorMessage}</p>
      ) : listings.length === 0 ? (
        <p className="py-16 text-center text-gray-600">Aucune annonce à gérer.</p>
      ) : selectedListing ? (
        <div>
          <section className="flex flex-wrap items-end justify-between gap-5 border-b border-gray-200 py-6">
            <label className="grid min-w-64 gap-1 text-sm font-medium text-gray-700">
              Établissement ou offre
              <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="rounded-md border border-gray-300 bg-white px-3 py-2">
                {listings.map((listing) => (
                  <option key={listing.id} value={listing.id}>
                    {listing.partner_profiles?.company_name || 'Partenaire'} · {listing.title}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              {selectedListing.partner_profiles?.phone && (
                <>
                  <a href={`tel:${selectedListing.partner_profiles.phone}`} className="inline-flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    <Phone className="h-4 w-4" /> Appeler le partenaire
                  </a>
                  <a
                    href={`https://wa.me/${normalizePhone(selectedListing.partner_profiles.phone)}?text=${encodeURIComponent(`Bonjour, nous mettons à jour l'offre ${selectedListing.title}. Pouvez-vous confirmer vos tarifs et disponibilités ?`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-md bg-green-700 px-3 py-2 text-sm font-medium text-white hover:bg-green-800"
                  >
                    <MessageCircle className="h-4 w-4" /> WhatsApp
                  </a>
                </>
              )}
            </div>
          </section>

          <section className="border-b border-gray-200 py-7">
            <h2 className="font-semibold text-gray-900">Tarif de référence</h2>
            <form onSubmit={saveBasePrice} className="mt-4 grid gap-4 sm:grid-cols-[minmax(12rem,1fr)_auto_auto] sm:items-end">
              <label className="grid gap-1 text-sm font-medium text-gray-700">
                Prix par {['hotel', 'accommodation', 'lodge'].includes(selectedListing.type.toLowerCase()) ? 'nuit' : 'unité'} ({selectedListing.currency})
                <input type="number" min="1" step="1" required value={price} onChange={(event) => setPrice(event.target.value)} className="rounded-md border border-gray-300 px-3 py-2" />
              </label>
              <label className="flex items-center gap-2 pb-2 text-sm text-gray-700">
                <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
                Offre publiée
              </label>
              <Button type="submit" disabled={saving}>
                <Save className="mr-2 h-4 w-4" /> Enregistrer
              </Button>
            </form>
          </section>

          <section className="border-b border-gray-200 py-7">
            <h2 className="font-semibold text-gray-900">Tarif et disponibilités pour une date</h2>
            <p className="mt-1 text-sm text-gray-500">Laissez le tarif vide pour appliquer le tarif de référence.</p>
            <form onSubmit={saveDateAvailability} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
              <label className="grid gap-1 text-sm font-medium text-gray-700">
                Date
                <input type="date" min={todayValue()} required value={date} onChange={(event) => setDate(event.target.value)} className="rounded-md border border-gray-300 px-3 py-2" />
              </label>
              <label className="grid gap-1 text-sm font-medium text-gray-700">
                Tarif spécifique ({selectedListing.currency})
                <input type="number" min="1" step="1" value={dailyPrice} onChange={(event) => setDailyPrice(event.target.value)} placeholder={`Référence : ${selectedListing.price_per_unit}`} className="rounded-md border border-gray-300 px-3 py-2" />
              </label>
              <label className="grid gap-1 text-sm font-medium text-gray-700">
                Unités disponibles
                <input type="number" min="0" step="1" required value={stock} onChange={(event) => setStock(event.target.value)} className="rounded-md border border-gray-300 px-3 py-2" />
              </label>
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={available} onChange={(event) => setAvailable(event.target.checked)} />
                  Disponible
                </label>
                <Button type="submit" disabled={saving}>Enregistrer</Button>
              </div>
            </form>
          </section>

          <section className="py-7">
            <h2 className="font-semibold text-gray-900">Prochaines disponibilités enregistrées</h2>
            {selectedListing.availability_calendar.length ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-y border-gray-200 text-gray-600">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Date</th>
                      <th className="py-2 pr-4 font-medium">État</th>
                      <th className="py-2 pr-4 font-medium">Stock</th>
                      <th className="py-2 font-medium">Tarif</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {selectedListing.availability_calendar.slice(0, 14).map((day) => (
                      <tr key={day.id}>
                        <td className="py-2 pr-4">{day.date.slice(0, 10)}</td>
                        <td className="py-2 pr-4">{day.is_available ? 'Disponible' : 'Indisponible'}</td>
                        <td className="py-2 pr-4">{day.stock}</td>
                        <td className="py-2">{day.price == null ? `${selectedListing.price_per_unit.toLocaleString()} ${selectedListing.currency} · référence` : `${day.price.toLocaleString()} ${selectedListing.currency}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-2 text-sm text-gray-500">Aucune date spécifique enregistrée. Le tarif de référence reste indicatif.</p>
            )}
          </section>
        </div>
      ) : null}
    </main>
  )
}