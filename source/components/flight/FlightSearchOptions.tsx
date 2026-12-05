import { useEffect, useState } from 'react'
import { Copy, ExternalLink, Plane } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface FlightSearchOptionsProps {
  suggestedDestination?: string
  departureDate: string
  returnDate: string
  travelers: number
  tripType?: FlightTripType
  cabinClass?: FlightCabinClass
  origin?: string
  destination?: string
  onOriginChange?: (value: string) => void
  onDestinationChange?: (value: string) => void
}

export type FlightTripType = 'round-trip' | 'one-way'
export type FlightCabinClass = 'economy' | 'premium-economy' | 'business' | 'first'

const cabinLabels: Record<FlightCabinClass, string> = {
  economy: 'Économique',
  'premium-economy': 'Économique premium',
  business: 'Affaires',
  first: 'Première classe'
}

const cabinSearchLabels: Record<FlightCabinClass, string> = {
  economy: 'economy',
  'premium-economy': 'premium economy',
  business: 'business class',
  first: 'first class'
}

const flightPartners = [
  {
    name: 'Camair-Co',
    description: 'Compagnie aérienne camerounaise',
    url: 'https://www.camair-co.cm/',
    offersUrl: 'https://www.camair-co.cm/CM/fr/meilleurs-offres'
  },
  {
    name: 'Ethiopian Airlines',
    description: 'Site officiel de la compagnie',
    url: 'https://www.ethiopianairlines.com/'
  },
  {
    name: 'Air France',
    description: 'Site officiel de la compagnie',
    url: 'https://www.airfrance.com/'
  },
  {
    name: 'Brussels Airlines',
    description: 'Site officiel de la compagnie',
    url: 'https://www.brusselsairlines.com/'
  }
]

const suggestedOrigins = ['Douala (DLA)', 'Yaoundé (NSI)']
const suggestedDestinations = ['Paris (CDG)', 'Bruxelles (BRU)', 'Addis-Abeba (ADD)', 'Dakar (DSS)']

export default function FlightSearchOptions({
  suggestedDestination,
  departureDate,
  returnDate,
  travelers,
  tripType = returnDate ? 'round-trip' : 'one-way',
  cabinClass = 'economy',
  origin: originValue,
  destination: destinationValue,
  onOriginChange,
  onDestinationChange
}: FlightSearchOptionsProps) {
  const [localOrigin, setLocalOrigin] = useState('')
  const [localDestination, setLocalDestination] = useState(suggestedDestination || '')
  const [copyMessage, setCopyMessage] = useState('')
  const origin = originValue ?? localOrigin
  const destination = destinationValue ?? localDestination
  const setOrigin = onOriginChange ?? setLocalOrigin
  const setDestination = onDestinationChange ?? setLocalDestination

  useEffect(() => {
    if (suggestedDestination && destinationValue === undefined) setLocalDestination(suggestedDestination)
  }, [suggestedDestination, destinationValue])

  const copySearchDetails = async () => {
    if (!origin.trim() || !destination.trim()) {
      setCopyMessage('Indiquez le départ et la destination avant de copier.')
      return
    }

    const details = [
      `Trajet : ${origin.trim()} → ${destination.trim()}`,
      `Départ : ${departureDate || 'à choisir'}`,
      ...(tripType === 'round-trip' ? [`Retour : ${returnDate || 'à choisir'}`] : []),
      `Type : ${tripType === 'round-trip' ? 'aller-retour' : 'aller simple'}`,
      `Cabine : ${cabinLabels[cabinClass]}`,
      `Voyageurs : ${travelers}`
    ].join('\n')

    try {
      await navigator.clipboard.writeText(details)
      setCopyMessage('Itinéraire copié. Collez-le sur le site de la compagnie.')
    } catch {
      setCopyMessage('Copie indisponible dans ce navigateur ; saisissez l’itinéraire sur le site de la compagnie.')
    }
  }

  const compareFlights = () => {
    if (!origin.trim() || !destination.trim()) {
      setCopyMessage('Indiquez le départ et la destination pour comparer les offres.')
      return
    }

    const searchTerms = [
      `${tripType === 'round-trip' ? 'round trip' : 'one way'} ${cabinSearchLabels[cabinClass]} flights from ${origin.trim()} to ${destination.trim()}`,
      departureDate ? `on ${departureDate}` : '',
      tripType === 'round-trip' && returnDate ? `return ${returnDate}` : '',
      `${travelers} traveler${travelers > 1 ? 's' : ''}`,
    ].filter(Boolean)
    const searchUrl = new URL('https://www.google.com/travel/flights')
    searchUrl.searchParams.set('q', searchTerms.join(' '))
    window.open(searchUrl.toString(), '_blank', 'noopener,noreferrer')
  }

  const copySearchLink = async () => {
    if (!origin.trim() || !destination.trim()) {
      setCopyMessage('Indiquez le départ et la destination avant de copier le lien.')
      return
    }

    const searchUrl = new URL('/flights', window.location.origin)
    searchUrl.searchParams.set('from', origin.trim())
    searchUrl.searchParams.set('to', destination.trim())
    if (departureDate) searchUrl.searchParams.set('depart', departureDate)
    if (tripType === 'round-trip' && returnDate) searchUrl.searchParams.set('return', returnDate)
    if (tripType === 'one-way') searchUrl.searchParams.set('trip', 'one-way')
    if (cabinClass !== 'economy') searchUrl.searchParams.set('cabin', cabinClass)
    if (travelers > 1) searchUrl.searchParams.set('travelers', String(travelers))

    try {
      await navigator.clipboard.writeText(searchUrl.toString())
      setCopyMessage('Lien de recherche copié. Vous pouvez le partager.')
    } catch {
      setCopyMessage('Copie indisponible dans ce navigateur ; vous pouvez partager l’adresse de cette page.')
    }
  }

  return (
    <section aria-labelledby="flight-search-title" className="space-y-5 rounded-2xl border border-sky-200 bg-linear-to-br from-sky-50 to-white p-4 sm:p-5">
      <div>
        <h3 id="flight-search-title" className="flex items-center gap-2 font-semibold text-blue-950">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
            <Plane className="h-4 w-4" />
          </span>
          Préparer votre recherche de vol
        </h3>
        <p className="mt-1 text-sm text-blue-900">
          Comparez les options à l’extérieur d’Explore Cameroun, puis confirmez le tarif directement auprès du vendeur.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium text-gray-800">
          Ville ou aéroport de départ
          <input
            type="search"
            value={origin}
            onChange={(event) => setOrigin(event.target.value)}
            placeholder="Ex. Douala ou DLA"
            list="flight-origin-suggestions"
            autoComplete="off"
            className="h-11 rounded-xl border border-gray-300 bg-white px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          />
          <datalist id="flight-origin-suggestions">
            {suggestedOrigins.map((airport) => <option key={airport} value={airport} />)}
          </datalist>
        </label>
        <label className="grid gap-1 text-sm font-medium text-gray-800">
          Destination ou aéroport d’arrivée
          <input
            type="search"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            placeholder="Ex. Paris ou CDG"
            list="flight-destination-suggestions"
            autoComplete="off"
            className="h-11 rounded-xl border border-gray-300 bg-white px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          />
          <datalist id="flight-destination-suggestions">
            {suggestedDestinations.map((airport) => <option key={airport} value={airport} />)}
          </datalist>
        </label>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">Destinations à rechercher</p>
        <div className="flex flex-wrap gap-2">
          {suggestedDestinations.map((airport) => (
            <button
              key={airport}
              type="button"
              onClick={() => setDestination(airport)}
              className="rounded-full border border-sky-200 bg-white px-3 py-1.5 text-xs font-medium text-sky-900 transition hover:border-sky-400 hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            >
              {airport}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Suggestions uniquement : les routes et correspondances dépendent des dates et des compagnies.</p>
      </div>

      <p className="text-sm text-blue-900">
        {departureDate ? `Départ : ${departureDate}` : 'Date de départ à choisir auprès de la compagnie'}
        {tripType === 'round-trip' && returnDate ? ` · Retour : ${returnDate}` : ''}
        {` · ${tripType === 'round-trip' ? 'Aller-retour' : 'Aller simple'}`}
        {` · ${cabinLabels[cabinClass]}`}
        {` · ${travelers} voyageur(s)`}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={compareFlights}>
          <ExternalLink className="h-4 w-4" />
          Comparer sur Google Flights
        </Button>
        <Button type="button" variant="outline" onClick={() => void copySearchLink()}>
          <Copy className="h-4 w-4" />
          Copier le lien de recherche
        </Button>
        <Button type="button" variant="outline" onClick={() => void copySearchDetails()}>
          Copier l’itinéraire
        </Button>
      </div>
      {copyMessage && <p role="status" className="text-sm text-blue-900">{copyMessage}</p>}

      <div className="grid gap-2 sm:grid-cols-2">
        {flightPartners.map((partner) => (
          <div key={partner.name} className="rounded-xl border border-blue-200 bg-white p-4">
            <p className="font-medium text-blue-950">{partner.name}</p>
            <p className="mt-1 text-xs text-gray-600">{partner.description}</p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium">
              <a href={partner.url} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline">
                Site officiel ↗
              </a>
              {partner.offersUrl && (
                <a href={partner.offersUrl} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline">
                  Offres en cours ↗
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="text-sm text-blue-900">
        Les tarifs, disponibilités et la confirmation du billet relèvent de la compagnie ou de l’agence choisie et peuvent changer.
        Aucun vol n’est réservé, confirmé ou facturé par Explore Cameroun. Une intégration GDS/API pourra être étudiée dans une phase ultérieure.
      </p>
    </section>
  )
}
