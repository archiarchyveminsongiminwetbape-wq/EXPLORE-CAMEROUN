import { useEffect, useState, type FormEvent } from 'react'
import {
  BadgeCheck,
  Building2,
  CalendarCheck,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  Eye,
  Loader2,
  Percent,
  RefreshCw,
  Save,
  TrendingUp,
} from 'lucide-react'
import { toast } from 'sonner'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import {
  partnerService,
  type PartnerApplication,
  type PartnerApplicationInput,
  type PartnerIntegration,
  type PartnerListing,
  type PartnerProfile,
  type PartnerPromotion,
  type PriceConfirmationRequest,
} from '@/services/partnerService'
import type { ReservationRequest } from '@/services/reservationRequestService'

function localDateValue() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function getRatePeriodDates(startDate: string, endDate: string, weekendsOnly: boolean): string[] {
  const start = Date.parse(`${startDate}T00:00:00.000Z`)
  const end = Date.parse(`${endDate}T00:00:00.000Z`)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return []

  const dayCount = Math.floor((end - start) / 86400000) + 1
  if (dayCount > 366) return []

  const dates: string[] = []
  for (let offset = 0; offset < dayCount; offset += 1) {
    const date = new Date(start + offset * 86400000)
    const dayOfWeek = date.getUTCDay()
    if (!weekendsOnly || dayOfWeek === 0 || dayOfWeek === 6) {
      dates.push(date.toISOString().slice(0, 10))
    }
  }
  return dates
}

export default function PartnerDashboard() {
  const { user } = useAuth()
  const [partner, setPartner] = useState<PartnerProfile | null>(null)
  const [partnerApplication, setPartnerApplication] = useState<PartnerApplication | null>(null)
  const [applicationForm, setApplicationForm] = useState<PartnerApplicationInput>({
    company_name: '',
    business_type: 'hotel',
    contact_phone: '',
    city: '',
    website: '',
    description: '',
  })
  const [listings, setListings] = useState<PartnerListing[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [saving, setSaving] = useState(false)
  const [accuracyConfirmed, setAccuracyConfirmed] = useState(false)
  const [priceConfirmations, setPriceConfirmations] = useState<PriceConfirmationRequest[]>([])
  const [reservationRequests, setReservationRequests] = useState<ReservationRequest[]>([])
  const [confirmationValues, setConfirmationValues] = useState<Record<string, { unit: string; total: string; minutes: string }>>({})
  const [integration, setIntegration] = useState<PartnerIntegration | null>(null)
  const [providerName, setProviderName] = useState('')
  const [integrationCapabilities, setIntegrationCapabilities] = useState<string[]>(['rates', 'availability'])

  const [basePrice, setBasePrice] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [calendarDate, setCalendarDate] = useState(localDateValue)
  const [dayAvailable, setDayAvailable] = useState(true)
  const [dayStock, setDayStock] = useState('1')
  const [dayPrice, setDayPrice] = useState('')
  const [ratePeriodStart, setRatePeriodStart] = useState(localDateValue)
  const [ratePeriodEnd, setRatePeriodEnd] = useState(localDateValue)
  const [ratePeriodPrice, setRatePeriodPrice] = useState('')
  const [ratePeriodMode, setRatePeriodMode] = useState<'all-days' | 'weekends'>('all-days')
  const [promotionId, setPromotionId] = useState('')
  const [promotionTitle, setPromotionTitle] = useState('')
  const [promotionPercent, setPromotionPercent] = useState('10')
  const [promotionStart, setPromotionStart] = useState(localDateValue)
  const [promotionEnd, setPromotionEnd] = useState(localDateValue)
  const [promotionActive, setPromotionActive] = useState(true)

  useEffect(() => {
    let active = true

    async function loadPartnerData() {
      if (!user?.id) {
        setLoading(false)
        return
      }

      setLoading(true)
      setLoadError('')
      try {
        const profile = await partnerService.getProfile(user.id)
        if (!active) return
        setPartner(profile)
        if (!profile) {
          const application = await partnerService.getMyApplication(user.id)
          if (!active) return
          setPartnerApplication(application)
          if (application) {
            setApplicationForm((current) => ({
              company_name: current.company_name || application.company_name,
              business_type: application.business_type,
              contact_phone: current.contact_phone || application.contact_phone,
              city: current.city || application.city,
              website: current.website || application.website || '',
              description: current.description || application.description || '',
            }))
          }
          setListings([])
          return
        }

        setPartnerApplication(null)
        const [partnerListings, partnerIntegration, confirmations, requests] = await Promise.all([
          partnerService.getListings(profile.id),
          partnerService.getIntegration(profile.id),
          partnerService.getPriceConfirmations(profile.id),
          partnerService.getReservationRequests(profile.id)
        ])
        if (!active) return
        setListings(partnerListings)
        setPriceConfirmations(confirmations)
        setReservationRequests(requests)
        setIntegration(partnerIntegration)
        setProviderName(partnerIntegration?.provider_name || '')
        setIntegrationCapabilities(partnerIntegration?.capabilities || ['rates', 'availability'])
        setSelectedId((current) => partnerListings.some((listing) => listing.id === current)
          ? current
          : partnerListings[0]?.id || '')
      } catch (error) {
        if (active) {
          const message = error instanceof Error ? error.message : ''
          const applicationMigrationMissing = message.includes('PGRST205')
            || (message.includes('partner_applications')
              && (message.includes('schema cache') || message.includes('does not exist')))
          setLoadError(applicationMigrationMissing
            ? 'Le parcours de candidature partenaire n’est pas encore activé dans cette base Supabase. Appliquez la migration 20261201090000_partner_applications.sql, puis actualisez cette page.'
            : `Impossible de charger votre espace partenaire. ${message || 'Vérifiez la connexion et les droits de votre compte.'}`)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadPartnerData()
    return () => { active = false }
  }, [user?.id, refreshKey])

  useEffect(() => {
    if (!user?.id) return
    const intervalId = window.setInterval(() => {
      setRefreshKey((key) => key + 1)
    }, 30000)
    return () => window.clearInterval(intervalId)
  }, [user?.id])

  const selectedListing = listings.find((listing) => listing.id === selectedId) || null
  const priceUnitLabel = selectedListing
    && ['hotel', 'accommodation', 'lodge'].includes(selectedListing.type.toLowerCase())
    ? 'nuit'
    : 'unité'
  const upcomingCalendarEntries = selectedListing
    ? [...selectedListing.availability_calendar]
      .filter((entry) => entry.date.slice(0, 10) >= localDateValue())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 30)
    : []
  const activeListingCount = listings.filter((listing) => listing.is_active).length
  const activePromotionCount = listings.reduce(
    (count, listing) => count + listing.listing_promotions.filter((promotion) => promotion.is_active).length,
    0
  )
  const pendingActionCount = reservationRequests.length + priceConfirmations.length

  useEffect(() => {
    if (!selectedListing) return
    setBasePrice(String(selectedListing.price_per_unit))
    setIsActive(selectedListing.is_active)
    setPromotionId('')
    setPromotionTitle('')
    setPromotionPercent('10')
    setPromotionStart(localDateValue())
    setPromotionEnd(localDateValue())
    setPromotionActive(true)
    setRatePeriodStart(localDateValue())
    setRatePeriodEnd(localDateValue())
    setRatePeriodPrice('')
    setRatePeriodMode('all-days')
    setAccuracyConfirmed(false)
  }, [selectedListing?.id, selectedListing?.price_per_unit, selectedListing?.is_active])

  useEffect(() => {
    const day = selectedListing?.availability_calendar.find((entry) => entry.date.slice(0, 10) === calendarDate)
    setDayAvailable(day?.is_available ?? true)
    setDayStock(String(day?.stock ?? 1))
    setDayPrice(day?.price == null ? '' : String(day.price))
  }, [selectedListing?.id, selectedListing?.availability_calendar, calendarDate])

  const refresh = () => setRefreshKey((key) => key + 1)
  const ratePeriodDates = getRatePeriodDates(
    ratePeriodStart,
    ratePeriodEnd,
    ratePeriodMode === 'weekends'
  )

  const submitApplication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user?.id) return

    setSaving(true)
    try {
      const values: PartnerApplicationInput = {
        ...applicationForm,
        company_name: applicationForm.company_name.trim(),
        contact_phone: applicationForm.contact_phone.trim(),
        city: applicationForm.city.trim(),
        website: applicationForm.website?.trim() || null,
        description: applicationForm.description?.trim() || null,
      }
      const applicationId = await partnerService.submitApplication(values)
      setPartnerApplication({
        id: applicationId,
        user_id: user.id,
        applicant_name: String(user.user_metadata?.full_name || user.email || 'Partenaire'),
        contact_email: user.email || '',
        ...values,
        status: 'pending',
        rejection_reason: null,
        created_at: new Date().toISOString(),
        reviewed_at: null,
      })
      toast.success('Votre demande a été envoyée à l’équipe Explore Cameroun.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La demande partenaire n’a pas pu être envoyée.')
    } finally {
      setSaving(false)
    }
  }

  const requireAccuracyConfirmation = () => {
    if (!accuracyConfirmed) {
      toast.error('Confirmez d’abord que les informations sont exactes.')
      return false
    }
    return true
  }

  const saveListing = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedListing || !partner || !requireAccuracyConfirmation()) return
    const price = Number(basePrice)
    if (!Number.isFinite(price) || price <= 0) {
      toast.error('Saisissez un tarif supérieur à zéro.')
      return
    }

    setSaving(true)
    try {
      await partnerService.updateListing(selectedListing.id, partner.id, {
        price_per_unit: price,
        is_active: isActive
      })
      toast.success('Tarif et publication mis à jour.')
      setAccuracyConfirmed(false)
      refresh()
    } catch {
      toast.error('La mise à jour a échoué. Vérifiez vos droits ou réessayez.')
    } finally {
      setSaving(false)
    }
  }

  const saveAvailability = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedListing || !requireAccuracyConfirmation()) return
    const stock = Number(dayStock)
    const price = dayPrice === '' ? null : Number(dayPrice)
    if (!calendarDate || !Number.isInteger(stock) || stock < 0 || (price !== null && (!Number.isFinite(price) || price <= 0))) {
      toast.error('Vérifiez la date, le stock et le tarif de cette journée.')
      return
    }

    setSaving(true)
    try {
      await partnerService.saveAvailability(selectedListing.id, {
        date: calendarDate,
        is_available: dayAvailable,
        stock: dayAvailable ? stock : 0,
        price
      })
      toast.success('Disponibilité enregistrée.')
      setAccuracyConfirmed(false)
      refresh()
    } catch {
      toast.error('La disponibilité n’a pas pu être enregistrée.')
    } finally {
      setSaving(false)
    }
  }

  const saveRatePeriod = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedListing || !partner || !requireAccuracyConfirmation()) return

    const price = Number(ratePeriodPrice)
    if (!Number.isFinite(price) || price <= 0) {
      toast.error('Saisissez un tarif de période supérieur à zéro.')
      return
    }
    if (ratePeriodStart < localDateValue() || ratePeriodDates.length === 0) {
      toast.error('Choisissez une période future valide de 366 jours maximum, avec au moins une date concernée.')
      return
    }

    setSaving(true)
    try {
      const affectedRows = await partnerService.applyRatePeriod(
        selectedListing.id,
        ratePeriodDates,
        price
      )
      toast.success(`Tarif appliqué à ${affectedRows} date(s) du calendrier.`)
      setRatePeriodPrice('')
      setAccuracyConfirmed(false)
      refresh()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.'
      const migrationMissing = message.includes('partner_apply_listing_rate_period')
        && (message.includes('PGRST202') || message.includes('schema cache') || message.includes('does not exist'))
      toast.error(migrationMissing
        ? `Le calendrier tarifaire par période n’est pas activé dans cette base. Appliquez la migration 20261202084400_partner_rate_periods.sql. ${message}`
        : `Le tarif de période n’a pas pu être enregistré. ${message}`)
    } finally {
      setSaving(false)
    }
  }

  const savePromotion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedListing || !requireAccuracyConfirmation()) return
    const discount = Number(promotionPercent)
    if (!promotionTitle.trim() || !Number.isInteger(discount) || discount < 1 || discount > 90 || promotionEnd < promotionStart) {
      toast.error('Vérifiez le nom, la remise et les dates de la promotion.')
      return
    }

    setSaving(true)
    try {
      await partnerService.savePromotion(selectedListing.id, {
        title: promotionTitle.trim(),
        discount_percent: discount,
        starts_on: promotionStart,
        ends_on: promotionEnd,
        is_active: promotionActive
      }, promotionId || undefined)
      toast.success(promotionId ? 'Promotion modifiée.' : 'Promotion créée.')
      setPromotionId('')
      setPromotionTitle('')
      setPromotionPercent('10')
      setPromotionActive(true)
      setAccuracyConfirmed(false)
      refresh()
    } catch {
      toast.error('La promotion n’a pas pu être enregistrée.')
    } finally {
      setSaving(false)
    }
  }

  const editPromotion = (promotion: PartnerPromotion) => {
    setAccuracyConfirmed(false)
    setPromotionId(promotion.id)
    setPromotionTitle(promotion.title)
    setPromotionPercent(String(promotion.discount_percent))
    setPromotionStart(promotion.starts_on.slice(0, 10))
    setPromotionEnd(promotion.ends_on.slice(0, 10))
    setPromotionActive(promotion.is_active)
  }

  const verifyPrice = async (confirmation: PriceConfirmationRequest) => {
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
      await partnerService.verifyPriceConfirmation(confirmation.id, {
        unitPrice: unit,
        totalPrice: total,
        validityMinutes: minutes,
        source: 'partner_portal'
      })
      toast.success('Tarif confirmé pour les dates demandées.')
      setRefreshKey((key) => key + 1)
    } catch {
      toast.error('La confirmation tarifaire a échoué.')
    } finally {
      setSaving(false)
    }
  }

  const rejectPrice = async (confirmation: PriceConfirmationRequest) => {
    const reason = window.prompt('Motif du refus ou alternative proposée :')
    if (!reason?.trim()) return

    setSaving(true)
    try {
      await partnerService.rejectPriceConfirmation(confirmation.id, reason)
      toast.success('Demande tarifaire rejetée.')
      setRefreshKey((key) => key + 1)
    } catch {
      toast.error('Le rejet n’a pas pu être enregistré.')
    } finally {
      setSaving(false)
    }
  }

  const respondToReservation = async (request: ReservationRequest, approve: boolean) => {
    const reason = approve ? undefined : window.prompt('Motif du refus ou alternative proposée :')
    if (!approve && (!reason || !reason.trim())) return

    setSaving(true)
    try {
      await partnerService.respondToReservationRequest(request.id, approve, reason || undefined)
      toast.success(approve ? 'Réservation confirmée.' : 'Demande de réservation refusée.')
      refresh()
    } catch {
      toast.error('La réponse à la demande de réservation a échoué.')
    } finally {
      setSaving(false)
    }
  }

  const removePromotion = async (promotion: PartnerPromotion) => {
    if (!selectedListing || !window.confirm(`Supprimer la promotion « ${promotion.title} » ?`)) return
    setSaving(true)
    try {
      await partnerService.deletePromotion(selectedListing.id, promotion.id)
      toast.success('Promotion supprimée.')
      if (promotion.id === promotionId) setPromotionId('')
      refresh()
    } catch {
      toast.error('La promotion n’a pas pu être supprimée.')
    } finally {
      setSaving(false)
    }
  }

  const requestIntegration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!partner) return
    if (providerName.trim().length < 2 || integrationCapabilities.length === 0) {
      toast.error('Indiquez le nom du logiciel et au moins une donnée à synchroniser.')
      return
    }

    setSaving(true)
    try {
      const request = await partnerService.requestIntegration(partner.id, {
        provider_name: providerName,
        capabilities: integrationCapabilities
      })
      setIntegration(request)
      toast.success('Demande de connexion transmise à Explore Cameroun.')
    } catch {
      toast.error('La demande n’a pas pu être enregistrée. Vérifiez la connexion et vos droits.')
    } finally {
      setSaving(false)
    }
  }

  const toggleIntegrationCapability = (capability: string) => {
    setIntegrationCapabilities((current) => current.includes(capability)
      ? current.filter((value) => value !== capability)
      : [...current, capability])
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="container mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:py-10">
        <header className="relative overflow-hidden rounded-3xl bg-linear-to-br from-green-950 via-green-800 to-emerald-700 px-5 py-7 text-white shadow-xl sm:px-8 sm:py-9">
          <div aria-hidden="true" className="absolute -right-12 -top-20 h-64 w-64 rounded-full border-32 border-white/5" />
          <div aria-hidden="true" className="absolute -bottom-28 right-40 h-56 w-56 rounded-full bg-lime-300/10 blur-2xl" />
          <div className="relative flex flex-col gap-7 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-green-50">
                <Building2 className="h-4 w-4" />
                Espace partenaire
              </div>
              <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                {partner?.company_name ? `Bonjour, ${partner.company_name}` : 'Gérez votre activité'}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-green-50 sm:text-base">
                Pilotez vos annonces, confirmez les tarifs réels et répondez aux voyageurs depuis un seul espace.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5">
                  <BadgeCheck className="h-4 w-4 text-lime-300" />
                  Portail sécurisé
                </span>
                <span className="inline-flex items-center gap-2 text-green-100">
                  <RefreshCw className="h-3.5 w-3.5" />
                  Actualisation automatique
                </span>
              </div>
            </div>
            <div className="flex w-full flex-col gap-3 sm:flex-row xl:w-auto">
              {listings.length > 0 && (
                <label className="grid min-w-0 flex-1 gap-1.5 text-xs font-semibold uppercase tracking-wide text-green-100 sm:min-w-64 xl:flex-none">
                  Annonce sélectionnée
                  <select
                    value={selectedId}
                    onChange={(event) => setSelectedId(event.target.value)}
                    className="h-11 w-full rounded-xl border border-white/20 bg-white px-3 text-sm font-medium normal-case tracking-normal text-gray-900 outline-none focus:ring-2 focus:ring-lime-300"
                  >
                    {listings.map((listing) => <option key={listing.id} value={listing.id}>{listing.title}</option>)}
                  </select>
                </label>
              )}
              <div className="flex gap-2 sm:items-end">
                {selectedListing && (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                    onClick={() => window.open(`/listings/${selectedListing.id}`, '_blank', 'noopener,noreferrer')}
                  >
                    <Eye className="h-4 w-4" />
                    Voir l’annonce
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  aria-label="Actualiser les données"
                  title="Actualiser les données"
                  className="h-11 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                  onClick={refresh}
                  disabled={loading}
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  <span className="sm:hidden">Actualiser</span>
                </Button>
              </div>
            </div>
          </div>
        </header>

        {!loading && !loadError && partner && (
          <>
            <section aria-label="Résumé de l’activité" className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: 'Annonces publiées',
                  value: `${activeListingCount}/${listings.length}`,
                  detail: 'visibles aux voyageurs',
                  icon: Building2,
                  color: 'bg-emerald-50 text-emerald-700',
                },
                {
                  label: 'À traiter',
                  value: String(pendingActionCount),
                  detail: 'demandes et tarifs',
                  icon: Clock3,
                  color: 'bg-amber-50 text-amber-700',
                },
                {
                  label: 'Réservations',
                  value: String(reservationRequests.length),
                  detail: 'en attente de réponse',
                  icon: CalendarCheck,
                  color: 'bg-blue-50 text-blue-700',
                },
                {
                  label: 'Promotions actives',
                  value: String(activePromotionCount),
                  detail: 'sur vos annonces',
                  icon: TrendingUp,
                  color: 'bg-violet-50 text-violet-700',
                },
              ].map((stat) => {
                const Icon = stat.icon
                return (
                  <article key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                        <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{stat.value}</p>
                        <p className="mt-1 text-xs text-slate-500">{stat.detail}</p>
                      </div>
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.color}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                    </div>
                  </article>
                )
              })}
            </section>

            <nav aria-label="Raccourcis de l’espace partenaire" className="mt-5 flex flex-wrap gap-2">
              {[
                { href: '#reservation-requests', label: 'Réservations', count: reservationRequests.length },
                { href: '#price-confirmations', label: 'Tarifs à confirmer', count: priceConfirmations.length },
                { href: '#offer-settings', label: 'Gérer mes offres' },
                { href: '#partner-integration', label: 'Synchronisation' },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:border-green-300 hover:bg-green-50 hover:text-green-800"
                >
                  {item.label}
                  {item.count !== undefined && (
                    <span className={`rounded-full px-2 py-0.5 text-xs ${item.count > 0 ? 'bg-amber-100 font-semibold text-amber-800' : 'bg-slate-100 text-slate-500'}`}>
                      {item.count}
                    </span>
                  )}
                </a>
              ))}
            </nav>
          </>
        )}

        {!loading && !loadError && partner && (
          <section id="partner-integration" className="mt-8 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-700">
                <Building2 className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Synchronisation avec votre logiciel</h2>
                <p className="text-sm text-gray-500">Connectez votre logiciel hôtelier si ses API permettent de partager ces données.</p>
              </div>
            </div>

            {integration?.status === 'connected' ? (
              <div className="max-w-3xl rounded-2xl border border-green-200 bg-green-50 p-5">
                <p className="font-medium text-green-900">Connecté à {integration.provider_name}</p>
                <p className="mt-1 text-sm text-green-800">
                  Données synchronisées : {integration.capabilities.map((capability) => capability === 'rates' ? 'tarifs' : 'disponibilités').join(', ')}.
                </p>
                <p className="mt-1 text-sm text-green-800">
                  {integration.last_sync_at
                    ? `Dernière synchronisation : ${new Date(integration.last_sync_at).toLocaleString('fr-FR')}`
                    : 'En attente de la première synchronisation.'}
                  {integration.last_sync_status && ` · ${integration.last_sync_status === 'success' ? 'Réussie' : 'À vérifier'}`}
                </p>
                {integration.status_message && <p className="mt-2 text-sm text-green-900">{integration.status_message}</p>}
              </div>
            ) : (
              <div className="max-w-3xl">
                <p className="mb-4 text-sm text-gray-600">
                  Nous vérifierons la compatibilité et le format des données avec votre fournisseur avant d’activer la connexion. Ne saisissez pas de mot de passe ni de clé API ici.
                </p>
                {integration && (
                  <p className="mb-4 border-l-4 border-amber-500 bg-amber-50 p-3 text-sm text-amber-900">
                    État : {integration.status === 'requested' ? 'Demande reçue' : integration.status === 'reviewing' ? 'Compatibilité en cours de vérification' : integration.status === 'needs_info' ? 'Informations complémentaires requises' : integration.status === 'rejected' ? 'Connexion non retenue' : 'Synchronisation à vérifier'}.
                    {integration.status_message && ` ${integration.status_message}`}
                  </p>
                )}
                <form onSubmit={requestIntegration} className="space-y-4">
                  <label className="grid max-w-xl gap-1 text-sm font-medium text-gray-700">
                    Nom du logiciel (PMS, channel manager ou autre)
                    <input
                      required
                      minLength={2}
                      maxLength={120}
                      value={providerName}
                      onChange={(event) => setProviderName(event.target.value)}
                      placeholder="Ex. nom de votre logiciel hôtelier"
                      className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </label>
                  <fieldset>
                    <legend className="mb-2 text-sm font-medium text-gray-700">Données disponibles dans votre logiciel</legend>
                    <div className="flex flex-wrap gap-3">
                      {[
                        { id: 'rates', label: 'Tarifs' },
                        { id: 'availability', label: 'Disponibilités et stock' }
                      ].map((capability) => (
                        <label key={capability.id} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-gray-700">
                          <input
                            type="checkbox"
                            checked={integrationCapabilities.includes(capability.id)}
                            onChange={() => toggleIntegrationCapability(capability.id)}
                          />
                          {capability.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <Button type="submit" disabled={saving || integration?.status === 'reviewing'}>
                    {saving ? 'Envoi en cours…' : integration ? 'Mettre à jour la demande' : 'Demander une connexion'}
                  </Button>
                </form>
              </div>
            )}
          </section>
        )}

        {partner && (
          <section id="reservation-requests" className="mt-5 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <CalendarCheck className="h-5 w-5 text-green-700" />
                  <h2 className="font-semibold text-slate-900">Réservations à valider</h2>
                </div>
            <p className="mt-1 text-sm text-gray-600">Confirmez la réservation uniquement si vous pouvez accueillir le client au prix affiché.</p>
              </div>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800">
                {reservationRequests.length} en attente
              </span>
            </div>
            {reservationRequests.length > 0 ? (
            <div className="mt-5 space-y-3">
              {reservationRequests.map((request) => (
                <article key={request.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                  <div>
                    <p className="font-semibold text-slate-900">{request.listings?.title || 'Annonce'} · {request.room_type}</p>
                    <p className="text-sm text-gray-600">
                      {request.guest_name} ({request.guest_email}) · {request.guest_count} personne(s), {request.room_count} chambre(s)
                    </p>
                    <p className="text-sm text-gray-600">Du {request.start_date} au {request.end_date}</p>
                    <p className="font-semibold">
                      {Number(request.confirmed_total_price).toLocaleString('fr-FR')} {request.currency}
                    </p>
                    {request.notes && <p className="mt-1 text-sm text-gray-600">Demandes : {request.notes}</p>}
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" disabled={saving} onClick={() => void respondToReservation(request, true)}>
                      Confirmer la réservation
                    </Button>
                    <Button type="button" variant="outline" disabled={saving} onClick={() => void respondToReservation(request, false)}>
                      Refuser
                    </Button>
                  </div>
                </article>
              ))}
            </div>
            ) : (
              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
                <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-700" />
                <p>Aucune réservation en attente. Vos prochaines demandes apparaîtront ici.</p>
              </div>
            )}
          </section>
        )}

        {partner && (
          <section id="price-confirmations" className="mt-5 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <CircleDollarSign className="h-5 w-5 text-green-700" />
                  <h2 className="font-semibold text-slate-900">Tarifs à confirmer</h2>
                </div>
                <p className="mt-1 text-sm text-gray-600">Le prix confirmé est valable uniquement pour les dates, la quantité et la durée indiquées.</p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-800">
                {priceConfirmations.length} à vérifier
              </span>
            </div>
            {priceConfirmations.length > 0 ? (
              <div className="mt-5 space-y-3">
                {priceConfirmations.map((confirmation) => {
                  const values = confirmationValues[confirmation.id] || { unit: '', total: '', minutes: '30' }
                  return (
                    <article key={confirmation.id} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 lg:grid-cols-[1fr_130px_130px_110px_auto] lg:items-end">
                      <div>
                        <p className="font-semibold text-slate-900">{confirmation.listings?.title || 'Annonce'}</p>
                        <p className="text-sm text-gray-600">
                          Du {confirmation.start_date} au {confirmation.end_date} · {confirmation.quantity} chambre(s) · {confirmation.guest_count} personne(s) · {confirmation.room_type}
                        </p>
                        <p className="text-xs text-gray-500">Demandée le {new Date(confirmation.requested_at).toLocaleString('fr-FR')}</p>
                      </div>
                      <label className="grid gap-1 text-sm text-gray-700">Prix unitaire
                        <input type="number" min="1" value={values.unit} onChange={(event) => setConfirmationValues((current) => ({ ...current, [confirmation.id]: { ...values, unit: event.target.value } }))} className="h-11 rounded-xl border border-slate-300 px-2 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                      </label>
                      <label className="grid gap-1 text-sm text-gray-700">Prix total
                        <input type="number" min="1" value={values.total} onChange={(event) => setConfirmationValues((current) => ({ ...current, [confirmation.id]: { ...values, total: event.target.value } }))} className="h-11 rounded-xl border border-slate-300 px-2 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                      </label>
                      <label className="grid gap-1 text-sm text-gray-700">Validité (min)
                        <input type="number" min="5" value={values.minutes} onChange={(event) => setConfirmationValues((current) => ({ ...current, [confirmation.id]: { ...values, minutes: event.target.value } }))} className="h-11 rounded-xl border border-slate-300 px-2 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                      </label>
                      <div className="flex gap-2">
                        <Button type="button" disabled={saving} onClick={() => void verifyPrice(confirmation)}>Confirmer</Button>
                        <Button type="button" variant="outline" disabled={saving} onClick={() => void rejectPrice(confirmation)}>Rejeter</Button>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
                <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-700" />
                <p>Aucun tarif à confirmer. Les clients verront le prix confirmé avant de réserver.</p>
              </div>
            )}
          </section>
        )}

        {selectedListing && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
            <label className="flex cursor-pointer items-start gap-3 text-sm text-amber-950">
              <input
                type="checkbox"
                checked={accuracyConfirmed}
                onChange={(event) => setAccuracyConfirmed(event.target.checked)}
                className="mt-1 h-4 w-4 accent-amber-600"
              />
              <span>
                <strong className="block font-semibold">Validation des informations</strong>
                Je confirme que les tarifs, disponibilités, offres et périodes de promotion publiés sont exacts.
                En tant que partenaire, je reste responsable de ces informations et m’engage à les actualiser en cas de changement.
              </span>
            </label>
          </div>
        )}

        {loading ? (
          <div className="mt-8 flex min-h-48 items-center justify-center rounded-3xl border border-slate-200 bg-white">
            <Loader2 className="h-8 w-8 animate-spin text-green-700" />
          </div>
        ) : loadError ? (
          <p role="alert" className="my-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">{loadError}</p>
        ) : !partner ? (
          <section className="my-8 max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            {partnerApplication?.status === 'pending' ? (
              <div className="max-w-2xl">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <Clock3 className="h-6 w-6" />
                </span>
                <span className="mt-5 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-amber-800">
                  Demande en cours d’examen
                </span>
                <h2 className="mt-3 text-2xl font-semibold text-slate-900">{partnerApplication.company_name}</h2>
                <p className="mt-2 leading-6 text-slate-600">
                  Votre dossier a été transmis le {new Date(partnerApplication.created_at).toLocaleDateString('fr-FR')}.
                  L’équipe Explore Cameroun vérifie les informations avant d’associer l’établissement à votre compte.
                </p>
                <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                  <p><strong className="text-slate-800">Activité :</strong> {partnerApplication.business_type}</p>
                  <p className="mt-1"><strong className="text-slate-800">Ville :</strong> {partnerApplication.city}</p>
                  <p className="mt-1"><strong className="text-slate-800">Contact :</strong> {partnerApplication.contact_phone}</p>
                  <p className="mt-1"><strong className="text-slate-800">Email :</strong> {partnerApplication.contact_email}</p>
                </div>
                <p className="mt-4 text-sm text-slate-500">
                  Vous pourrez gérer vos annonces ici dès que la demande sera approuvée. Cette page vérifie automatiquement son état.
                </p>
              </div>
            ) : partnerApplication?.status === 'approved' ? (
              <div className="max-w-2xl">
                <BadgeCheck className="h-10 w-10 text-green-700" />
                <h2 className="mt-4 text-2xl font-semibold text-slate-900">Demande approuvée</h2>
                <p className="mt-2 text-slate-600">Actualisez la page pour ouvrir votre espace de gestion partenaire.</p>
                <Button type="button" className="mt-5" onClick={refresh}>Actualiser mon espace</Button>
              </div>
            ) : (
              <div>
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-green-700">
                    <Building2 className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-wide text-green-700">Rejoindre Explore Cameroun</p>
                    <h2 className="mt-1 text-2xl font-semibold text-slate-900">Présentez votre établissement</h2>
                    <p className="mt-2 max-w-2xl leading-6 text-slate-600">
                      Envoyez votre dossier à notre équipe. Après vérification, votre établissement sera associé à ce compte et vous pourrez gérer ses annonces, tarifs et disponibilités.
                    </p>
                  </div>
                </div>

                {partnerApplication?.status === 'rejected' && (
                  <div role="status" className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
                    <p className="font-semibold">La précédente demande n’a pas été approuvée.</p>
                    {partnerApplication.rejection_reason && <p className="mt-1">{partnerApplication.rejection_reason}</p>}
                    <p className="mt-1">Vous pouvez corriger les informations et soumettre un nouveau dossier.</p>
                  </div>
                )}

                <form onSubmit={submitApplication} className="mt-7 grid gap-5 md:grid-cols-2">
                  <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                    Nom de l’établissement
                    <input
                      required
                      minLength={2}
                      maxLength={160}
                      value={applicationForm.company_name}
                      onChange={(event) => setApplicationForm((current) => ({ ...current, company_name: event.target.value }))}
                      placeholder="Ex. Hôtel du Littoral"
                      className="h-11 rounded-xl border border-slate-300 px-3 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                    Type d’activité
                    <select
                      required
                      value={applicationForm.business_type}
                      onChange={(event) => setApplicationForm((current) => ({ ...current, business_type: event.target.value as PartnerApplicationInput['business_type'] }))}
                      className="h-11 rounded-xl border border-slate-300 bg-white px-3 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    >
                      <option value="hotel">Hébergement</option>
                      <option value="restaurant">Restaurant</option>
                      <option value="activity">Activité touristique</option>
                      <option value="transport">Transport</option>
                      <option value="agency">Agence de voyage</option>
                      <option value="other">Autre activité touristique</option>
                    </select>
                  </label>
                  <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                    Téléphone de contact
                    <input
                      required
                      type="tel"
                      minLength={6}
                      maxLength={30}
                      autoComplete="tel"
                      value={applicationForm.contact_phone}
                      onChange={(event) => setApplicationForm((current) => ({ ...current, contact_phone: event.target.value }))}
                      placeholder="+237 6XX XXX XXX"
                      className="h-11 rounded-xl border border-slate-300 px-3 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                    Ville
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={applicationForm.city}
                      onChange={(event) => setApplicationForm((current) => ({ ...current, city: event.target.value }))}
                      placeholder="Ex. Kribi"
                      className="h-11 rounded-xl border border-slate-300 px-3 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm font-medium text-slate-700 md:col-span-2">
                    Site web <span className="font-normal text-slate-400">(facultatif)</span>
                    <input
                      type="url"
                      maxLength={255}
                      value={applicationForm.website || ''}
                      onChange={(event) => setApplicationForm((current) => ({ ...current, website: event.target.value }))}
                      placeholder="https://"
                      className="h-11 rounded-xl border border-slate-300 px-3 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm font-medium text-slate-700 md:col-span-2">
                    Présentez votre activité <span className="font-normal text-slate-400">(facultatif)</span>
                    <textarea
                      maxLength={1000}
                      rows={4}
                      value={applicationForm.description || ''}
                      onChange={(event) => setApplicationForm((current) => ({ ...current, description: event.target.value }))}
                      placeholder="Décrivez brièvement votre établissement, vos services et votre expérience dans le tourisme."
                      className="resize-y rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </label>
                  <div className="flex flex-col gap-3 md:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="max-w-xl text-xs leading-5 text-slate-500">
                      La demande n’active pas automatiquement votre établissement. L’équipe vérifie les informations avant de vous accorder l’accès.
                    </p>
                    <Button type="submit" disabled={saving} className="h-11 rounded-xl px-5">
                      {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Envoi en cours…</> : 'Envoyer ma demande'}
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </section>
        ) : listings.length === 0 ? (
          <section className="my-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <Building2 className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-xl font-semibold text-slate-900">Aucune annonce associée pour le moment</h2>
            <p className="mt-2 max-w-2xl leading-6 text-slate-600">
              Votre profil partenaire est activé. L’équipe Explore Cameroun doit rattacher vos hébergements, activités ou services à cet espace avant leur gestion.
            </p>
          </section>
        ) : selectedListing ? (
          <div id="offer-settings" className="mt-5 scroll-mt-24 space-y-5">
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-700">
                  <CircleDollarSign className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-semibold text-slate-900">Tarif de référence</h2>
                  <p className="text-sm text-gray-500">Le tarif public reste indicatif et doit être reconfirmé à la demande.</p>
                </div>
              </div>
              <form onSubmit={saveListing} className="grid gap-4 md:grid-cols-[1fr_auto_auto] md:items-end">
                <label className="grid gap-1 text-sm font-medium text-gray-700">
                  Tarif par {priceUnitLabel} ({selectedListing.currency})
                  <input type="number" min="1" step="1" required value={basePrice} onChange={(event) => setBasePrice(event.target.value)} className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                </label>
                <label className="flex items-center gap-2 pb-2 text-sm text-gray-700">
                  <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
                  Offre publiée
                </label>
                <Button type="submit" disabled={saving || !accuracyConfirmed}>
                  <Save className="mr-2 h-4 w-4" /> Enregistrer
                </Button>
              </form>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <CalendarDays className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-semibold text-slate-900">Tarifs et disponibilités par date</h2>
                  <p className="text-sm text-gray-500">Une ligne par jour ; laissez le tarif vide pour appliquer le tarif de référence.</p>
                </div>
              </div>
              <form onSubmit={saveAvailability} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                <label className="grid gap-1 text-sm font-medium text-gray-700">
                  Date
                  <input type="date" min={localDateValue()} required value={calendarDate} onChange={(event) => setCalendarDate(event.target.value)} className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                </label>
                <label className="grid gap-1 text-sm font-medium text-gray-700">
                  Tarif spécial ({selectedListing.currency})
                  <input type="number" min="1" step="1" value={dayPrice} onChange={(event) => setDayPrice(event.target.value)} placeholder={`Tarif de base : ${selectedListing.price_per_unit}`} className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                </label>
                <label className="grid gap-1 text-sm font-medium text-gray-700">
                  Unités disponibles
                  <input type="number" min="0" step="1" required value={dayStock} onChange={(event) => setDayStock(event.target.value)} className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                </label>
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input type="checkbox" checked={dayAvailable} onChange={(event) => setDayAvailable(event.target.checked)} />
                    Disponible
                  </label>
                  <Button type="submit" disabled={saving || !accuracyConfirmed}>Enregistrer</Button>
                </div>
              </form>
              <div className="mt-7 border-t border-slate-200 pt-6">
                <h3 className="font-semibold text-slate-900">Appliquer un tarif à une période</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Définissez un prix spécial pour une saison, un événement, une période de forte demande ou les week-ends.
                </p>
                <form onSubmit={saveRatePeriod} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
                  <label className="grid gap-1 text-sm font-medium text-gray-700">
                    Du
                    <input
                      type="date"
                      min={localDateValue()}
                      required
                      value={ratePeriodStart}
                      onChange={(event) => setRatePeriodStart(event.target.value)}
                      className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-gray-700">
                    Au (inclus)
                    <input
                      type="date"
                      min={ratePeriodStart || localDateValue()}
                      required
                      value={ratePeriodEnd}
                      onChange={(event) => setRatePeriodEnd(event.target.value)}
                      className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-gray-700">
                    Jours concernés
                    <select
                      value={ratePeriodMode}
                      onChange={(event) => setRatePeriodMode(event.target.value as 'all-days' | 'weekends')}
                      className="h-11 rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    >
                      <option value="all-days">Tous les jours de la période</option>
                      <option value="weekends">Week-ends uniquement</option>
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-gray-700">
                    Tarif par {priceUnitLabel} ({selectedListing.currency})
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={ratePeriodPrice}
                      onChange={(event) => setRatePeriodPrice(event.target.value)}
                      placeholder={`Tarif de base : ${selectedListing.price_per_unit}`}
                      className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </label>
                  <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 lg:col-span-4">
                    <p className="text-sm text-gray-600">
                      {ratePeriodDates.length
                        ? `Ce tarif sera appliqué à ${ratePeriodDates.length} date(s).`
                        : ratePeriodMode === 'weekends'
                          ? 'Choisissez une période valide incluant au moins un samedi ou un dimanche (366 jours maximum).'
                          : 'Choisissez une période valide de 366 jours maximum.'}
                    </p>
                    <Button
                      type="submit"
                      disabled={saving || !accuracyConfirmed || ratePeriodDates.length === 0 || !ratePeriodPrice}
                    >
                      <Save className="mr-2 h-4 w-4" /> Appliquer le tarif
                    </Button>
                  </div>
                </form>
                <p className="mt-3 text-xs leading-5 text-gray-500">
                  Le tarif ne modifie pas le stock déjà défini. Les dates sans disponibilité renseignée restent fermées jusqu’à l’enregistrement de leur stock.
                </p>
                <div className="mt-6 border-t border-slate-200 pt-5">
                  <h3 className="font-semibold text-slate-900">Calendrier tarifaire enregistré</h3>
                  {upcomingCalendarEntries.length ? (
                    <>
                      <p className="mt-1 text-xs text-gray-500">Les 30 prochaines dates renseignées.</p>
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[560px] text-left text-sm">
                          <thead>
                            <tr className="border-b border-slate-200 text-gray-500">
                              <th scope="col" className="px-3 py-2 font-medium">Date</th>
                              <th scope="col" className="px-3 py-2 font-medium">Tarif par {priceUnitLabel}</th>
                              <th scope="col" className="px-3 py-2 font-medium">Stock</th>
                              <th scope="col" className="px-3 py-2 font-medium">État</th>
                            </tr>
                          </thead>
                          <tbody>
                            {upcomingCalendarEntries.map((entry) => (
                              <tr key={entry.id} className="border-b border-slate-100 last:border-0">
                                <td className="px-3 py-2">
                                  {new Date(`${entry.date.slice(0, 10)}T12:00:00`).toLocaleDateString('fr-FR', {
                                    weekday: 'short',
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric'
                                  })}
                                </td>
                                <td className="px-3 py-2 font-medium text-slate-900">
                                  {(entry.price ?? selectedListing.price_per_unit).toLocaleString()} {selectedListing.currency}
                                </td>
                                <td className="px-3 py-2">{entry.stock}</td>
                                <td className="px-3 py-2">
                                  <span className={entry.is_available && entry.stock > 0 ? 'text-emerald-700' : 'text-gray-500'}>
                                    {entry.is_available && entry.stock > 0 ? 'Disponible' : 'Fermé'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-gray-500">
                      Aucune date future renseignée. Les prix de référence restent affichés jusqu’à la création d’un calendrier.
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                  <Percent className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-semibold text-slate-900">Promotions</h2>
                  <p className="text-sm text-gray-500">Définissez une remise et ses dates de validité.</p>
                </div>
              </div>
              <form onSubmit={savePromotion} className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 lg:items-end">
                <label className="grid gap-1 text-sm font-medium text-gray-700 lg:col-span-2">
                  Nom de l’offre
                  <input required maxLength={100} value={promotionTitle} onChange={(event) => setPromotionTitle(event.target.value)} className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" placeholder="Ex. Séjour basse saison" />
                </label>
                <label className="grid gap-1 text-sm font-medium text-gray-700">
                  Remise (%)
                  <input type="number" min="1" max="90" required value={promotionPercent} onChange={(event) => setPromotionPercent(event.target.value)} className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                </label>
                <label className="grid gap-1 text-sm font-medium text-gray-700">
                  Du
                  <input type="date" min={localDateValue()} required value={promotionStart} onChange={(event) => setPromotionStart(event.target.value)} className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                </label>
                <label className="grid gap-1 text-sm font-medium text-gray-700">
                  Au
                  <input type="date" min={promotionStart} required value={promotionEnd} onChange={(event) => setPromotionEnd(event.target.value)} className="h-11 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100" />
                </label>
                <label className="flex items-center gap-2 pb-2 text-sm text-gray-700">
                  <input type="checkbox" checked={promotionActive} onChange={(event) => setPromotionActive(event.target.checked)} />
                  Promotion active
                </label>
                <div className="flex gap-2 md:col-span-2 lg:col-span-5">
                  <Button type="submit" disabled={saving || !accuracyConfirmed}>
                    {promotionId ? 'Modifier la promotion' : 'Ajouter la promotion'}
                  </Button>
                  {promotionId && <Button type="button" variant="outline" onClick={() => { setPromotionId(''); setPromotionTitle(''); setPromotionActive(true) }}>Annuler</Button>}
                </div>
              </form>

              <ul className="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4">
                {selectedListing.listing_promotions.length ? selectedListing.listing_promotions.map((promotion) => (
                  <li key={promotion.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div>
                      <p className="font-medium">{promotion.title} <span className="text-green-800">−{promotion.discount_percent}%</span></p>
                      <p className="text-sm text-gray-500">Du {promotion.starts_on.slice(0, 10)} au {promotion.ends_on.slice(0, 10)} · {promotion.is_active ? 'Active' : 'Désactivée'}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => editPromotion(promotion)}>Modifier</Button>
                      <Button type="button" size="sm" variant="outline" disabled={saving} onClick={() => void removePromotion(promotion)}>Supprimer</Button>
                    </div>
                  </li>
                )) : <li className="py-4 text-sm text-gray-500">Aucune promotion pour cette annonce.</li>}
              </ul>
            </section>

          </div>
        ) : null}
      </main>
      <Footer />
    </div>
  )
}