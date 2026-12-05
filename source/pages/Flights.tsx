import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarDays, CheckCircle2, ExternalLink, Plane, ShieldCheck } from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import FlightSearchOptions, { type FlightCabinClass, type FlightTripType } from '@/components/flight/FlightSearchOptions'

function localDateValue() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function validDateParam(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return ''
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    value < localDateValue()
  ) {
    return ''
  }
  return value
}

function validTravelerCount(value: string | null) {
  const count = Number(value)
  return Number.isInteger(count) && count >= 1 && count <= 9 ? count : 1
}

function validCabinClass(value: string | null): FlightCabinClass {
  if (value === 'premium-economy' || value === 'business' || value === 'first') return value
  return 'economy'
}

export default function Flights() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [origin, setOrigin] = useState(() => searchParams.get('from') || '')
  const [destination, setDestination] = useState(() => searchParams.get('to') || '')
  const [departureDate, setDepartureDate] = useState(() => validDateParam(searchParams.get('depart')))
  const [tripType, setTripType] = useState<FlightTripType>(() => searchParams.get('trip') === 'one-way' ? 'one-way' : 'round-trip')
  const [cabinClass, setCabinClass] = useState<FlightCabinClass>(() => validCabinClass(searchParams.get('cabin')))
  const [returnDate, setReturnDate] = useState(() => {
    const departure = validDateParam(searchParams.get('depart'))
    const returning = validDateParam(searchParams.get('return'))
    return searchParams.get('trip') !== 'one-way' && returning && (!departure || returning >= departure) ? returning : ''
  })
  const [travelers, setTravelers] = useState(() => validTravelerCount(searchParams.get('travelers')))

  useEffect(() => {
    const nextParams = new URLSearchParams(searchParams)
    const values: Record<string, string> = {
      from: origin.trim(),
      to: destination.trim(),
      depart: departureDate,
      return: tripType === 'round-trip' ? returnDate : '',
      travelers: travelers > 1 ? String(travelers) : '',
      trip: tripType === 'one-way' ? 'one-way' : '',
      cabin: cabinClass === 'economy' ? '' : cabinClass
    }

    Object.entries(values).forEach(([key, value]) => {
      if (value) nextParams.set(key, value)
      else nextParams.delete(key)
    })

    if (nextParams.toString() !== searchParams.toString()) {
      setSearchParams(nextParams, { replace: true })
    }
  }, [origin, destination, departureDate, returnDate, travelers, tripType, cabinClass, searchParams, setSearchParams])

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main>
        <section className="relative overflow-hidden bg-linear-to-br from-slate-950 via-blue-950 to-sky-900 text-white">
          <div aria-hidden="true" className="absolute -right-20 -top-32 h-96 w-96 rounded-full border-48 border-white/5" />
          <div className="container relative mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.4fr_0.8fr] lg:items-end lg:px-8">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-sm font-medium text-sky-100">
                <Plane className="h-4 w-4" />
                Billets d’avion
              </span>
              <h1 className="mt-5 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
                Préparez votre vol en toute transparence
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-sky-100 sm:text-lg">
                Explore Cameroun vous aide à préparer votre recherche et vous redirige vers les compagnies aériennes. Le tarif et la disponibilité sont vérifiés directement auprès du vendeur avant tout achat.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                <div>
                  <p className="font-semibold">Pas de prix inventé</p>
                  <p className="mt-1 text-sm leading-6 text-sky-100">
                    Aucun billet n’est réservé, confirmé ou facturé sur Explore Cameroun dans cette première phase.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="container mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <section aria-labelledby="flight-trip-details" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-sky-800">Votre recherche</p>
              <h2 id="flight-trip-details" className="mt-1 text-xl font-semibold text-slate-900">Dates et voyageurs</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="grid content-start gap-1.5 text-sm font-medium text-slate-700">
                <span>Type de trajet</span>
                <div role="group" aria-label="Type de trajet" className="grid h-11 grid-cols-2 rounded-xl border border-slate-300 p-1">
                  {([
                    ['round-trip', 'Aller-retour'],
                    ['one-way', 'Aller simple']
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={tripType === value}
                      onClick={() => {
                        setTripType(value)
                        if (value === 'one-way') setReturnDate('')
                      }}
                      className={`rounded-lg px-2 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${tripType === value ? 'bg-sky-700 font-semibold text-white' : 'text-slate-700 hover:bg-slate-100'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                <span className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4 text-sky-700" />Départ</span>
                <input
                  type="date"
                  min={localDateValue()}
                  value={departureDate}
                  onChange={(event) => {
                    setDepartureDate(event.target.value)
                    if (returnDate && event.target.value > returnDate) setReturnDate('')
                  }}
                  className="h-11 rounded-xl border border-slate-300 px-3 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                <span className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4 text-sky-700" />Retour (facultatif)</span>
                <input
                  type="date"
                  min={departureDate || localDateValue()}
                  value={returnDate}
                  onChange={(event) => setReturnDate(event.target.value)}
                  disabled={tripType === 'one-way'}
                  className="h-11 rounded-xl border border-slate-300 px-3 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                Voyageurs
                <input
                  type="number"
                  min="1"
                  max="9"
                  value={travelers}
                  onChange={(event) => setTravelers(Math.min(9, Math.max(1, Number(event.target.value) || 1)))}
                  className="h-11 rounded-xl border border-slate-300 px-3 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                Classe de cabine
                <select
                  value={cabinClass}
                  onChange={(event) => setCabinClass(validCabinClass(event.target.value))}
                  className="h-11 rounded-xl border border-slate-300 bg-white px-3 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
                >
                  <option value="economy">Économique</option>
                  <option value="premium-economy">Économique premium</option>
                  <option value="business">Affaires</option>
                  <option value="first">Première classe</option>
                </select>
              </label>
            </div>
            <p className="mt-3 text-xs text-slate-500">Les disponibilités et prix finaux sont affichés par le comparateur ou la compagnie, pas par Explore Cameroun.</p>
          </section>

          <FlightSearchOptions
            departureDate={departureDate}
            returnDate={returnDate}
            travelers={travelers}
            tripType={tripType}
            cabinClass={cabinClass}
            origin={origin}
            destination={destination}
            onOriginChange={setOrigin}
            onDestinationChange={setDestination}
          />

          <section aria-labelledby="flight-process-title">
            <div className="mb-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-green-800">Notre méthode</p>
              <h2 id="flight-process-title" className="mt-1 text-2xl font-bold text-slate-900">Une réservation confirmée par le vendeur</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  number: '01',
                  title: 'Préparez l’itinéraire',
                  description: 'Choisissez les villes, dates et voyageurs à rechercher.',
                },
                {
                  number: '02',
                  title: 'Comparez à l’extérieur',
                  description: 'Consultez les tarifs et les disponibilités sur les sites des compagnies ou du comparateur.',
                },
                {
                  number: '03',
                  title: 'Confirmez auprès du vendeur',
                  description: 'Le billet n’est acquis qu’après validation réelle du tarif, des places et du paiement par le vendeur.',
                },
              ].map((step) => (
                <article key={step.number} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <span className="text-sm font-bold tracking-widest text-green-700">{step.number}</span>
                  <h3 className="mt-3 font-semibold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{step.description}</p>
                </article>
              ))}
            </div>
            <p className="mt-5 flex items-start gap-2 rounded-2xl bg-slate-100 p-4 text-sm leading-6 text-slate-700">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-700" />
              Une intégration GDS ou API d’agrégateur pourra être étudiée ultérieurement, uniquement si elle permet de vérifier en temps réel les prix et les places.
            </p>
            <a href="https://www.google.com/travel/flights" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-sky-800 hover:underline">
              Ouvrir le comparateur externe <ExternalLink className="h-4 w-4" />
            </a>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  )
}
