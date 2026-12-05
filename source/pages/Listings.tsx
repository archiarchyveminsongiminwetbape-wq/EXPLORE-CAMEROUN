import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, BedDouble, Car, GitCompareArrows, MapPin, Search, Star, Utensils, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/interface utilisateur/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/interface utilisateur/card';
import { Badge } from '@/components/interface utilisateur/badge';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useListingAvailability, useListings } from '@/hooks/useListings';

type ListingCategory = 'accommodation' | 'restaurant' | 'activity' | 'transport' | 'agency' | 'other';
type SortOrder = 'rating' | 'price-asc' | 'price-desc';

const categoryLabels: Record<ListingCategory, string> = {
  accommodation: 'Hébergements',
  restaurant: 'Restaurants',
  activity: 'Activités',
  transport: 'Transports',
  agency: 'Agences',
  other: 'Autres services',
};

const categoryIcons: Record<ListingCategory, LucideIcon> = {
  accommodation: BedDouble,
  restaurant: Utensils,
  activity: Activity,
  transport: Car,
  agency: MapPin,
  other: MapPin,
};

function getListingCategory(type: string): ListingCategory {
  const normalizedType = type.toLowerCase();
  if (['hotel', 'accommodation', 'lodge', 'guesthouse', 'resort'].includes(normalizedType)) {
    return 'accommodation';
  }
  if (normalizedType.includes('restaurant') || normalizedType.includes('food')) return 'restaurant';
  if (normalizedType.includes('activ') || normalizedType.includes('tour')) return 'activity';
  if (normalizedType.includes('transport') || normalizedType.includes('vehicle')) return 'transport';
  if (normalizedType.includes('agency')) return 'agency';
  return 'other';
}

function getStayDates(checkIn: string, checkOut: string): string[] {
  const dates: string[] = [];
  const current = new Date(`${checkIn}T00:00:00.000Z`);
  const end = new Date(`${checkOut}T00:00:00.000Z`);

  while (current < end) {
    dates.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
}

function getListingDetailHref(listingId: string, checkIn: string, checkOut: string): string {
  const params = new URLSearchParams();
  if (checkIn) params.set('start', checkIn);
  if (checkOut) params.set('end', checkOut);
  const query = params.toString();
  return `/listings/${listingId}${query ? `?${query}` : ''}`;
}

export default function Listings() {
  const { data: listings = [], isLoading, error } = useListings();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ListingCategory>('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [priceCurrency, setPriceCurrency] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minimumRating, setMinimumRating] = useState('0');
  const [serviceFilter, setServiceFilter] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('rating');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [filterByAvailability, setFilterByAvailability] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareMessage, setCompareMessage] = useState('');
  const validDateRange = Boolean(checkIn && checkOut && checkIn < checkOut);
  const availabilityFilterActive = filterByAvailability && validDateRange;
  const {
    data: availabilityEntries,
    isFetching: isFetchingAvailability,
    error: availabilityError,
  } = useListingAvailability(checkIn, checkOut, availabilityFilterActive);

  const locations = useMemo(() => {
    const destinations = new Map<string, string>();
    listings.forEach((listing) => {
      if (listing.destination_id && listing.destinations?.name) {
        destinations.set(listing.destination_id, listing.destinations.name);
      }
    });
    return Array.from(destinations.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }, [listings]);

  const currencies = useMemo(
    () => Array.from(new Set(listings.map((listing) => listing.currency).filter(Boolean))).sort(),
    [listings],
  );

  const availableListingIds = useMemo(() => {
    if (!availabilityEntries) return new Set<string>();

    const requiredDates = getStayDates(checkIn, checkOut);
    const entriesByListing = new Map<string, Map<string, { is_available: boolean; stock: number }>>();
    availabilityEntries.forEach((entry) => {
      const date = String(entry.date).slice(0, 10);
      const listingEntries = entriesByListing.get(entry.listing_id) || new Map();
      listingEntries.set(date, entry);
      entriesByListing.set(entry.listing_id, listingEntries);
    });

    return new Set(
      listings
        .filter((listing) => {
          const entries = entriesByListing.get(listing.id);
          return requiredDates.length > 0 && requiredDates.every((date) => {
            const entry = entries?.get(date);
            return Boolean(entry?.is_available && entry.stock > 0);
          });
        })
        .map((listing) => listing.id),
    );
  }, [availabilityEntries, checkIn, checkOut, listings]);

  const filteredListings = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase('fr');
    const serviceQuery = serviceFilter.trim().toLocaleLowerCase('fr');
    const min = minPrice === '' ? undefined : Number(minPrice);
    const max = maxPrice === '' ? undefined : Number(maxPrice);
    const rating = Number(minimumRating);

    return listings
      .filter((listing) => {
        const category = getListingCategory(listing.type);
        const searchableText = [
          listing.title,
          listing.description,
          listing.address,
          listing.type,
          listing.destinations?.name,
          listing.destinations?.region,
          listing.amenities,
        ]
          .filter(Boolean)
          .join(' ')
          .toLocaleLowerCase('fr');

        if (query && !searchableText.includes(query)) return false;
        if (categoryFilter !== 'all' && category !== categoryFilter) return false;
        if (locationFilter !== 'all' && listing.destination_id !== locationFilter) return false;
        if (priceCurrency !== 'all' && listing.currency !== priceCurrency) return false;
        if (min !== undefined && Number.isFinite(min) && listing.price_per_unit < min) return false;
        if (max !== undefined && Number.isFinite(max) && listing.price_per_unit > max) return false;
        if (listing.rating_avg < rating) return false;
        if (serviceQuery && !listing.amenities?.toLocaleLowerCase('fr').includes(serviceQuery)) return false;
        if (availabilityFilterActive && availabilityEntries && !availableListingIds.has(listing.id)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortOrder === 'price-asc') return a.price_per_unit - b.price_per_unit;
        if (sortOrder === 'price-desc') return b.price_per_unit - a.price_per_unit;
        return b.rating_avg - a.rating_avg;
      });
  }, [
    listings,
    searchTerm,
    categoryFilter,
    locationFilter,
    priceCurrency,
    minPrice,
    maxPrice,
    minimumRating,
    serviceFilter,
    sortOrder,
    availabilityFilterActive,
    availabilityEntries,
    availableListingIds,
  ]);

  const selectedListings = useMemo(
    () => listings.filter((listing) => compareIds.includes(listing.id)),
    [listings, compareIds],
  );

  const toggleComparison = (listingId: string) => {
    setCompareMessage('');
    const alreadySelected = compareIds.includes(listingId);

    if (!alreadySelected && compareIds.length >= 3) {
      setCompareMessage('Vous pouvez comparer jusqu’à 3 offres à la fois.');
      return;
    }

    if (alreadySelected && compareIds.length <= 2) {
      setCompareOpen(false);
    }

    setCompareIds((currentIds) => {
      if (currentIds.includes(listingId)) return currentIds.filter((id) => id !== listingId);
      return currentIds.length < 3 ? [...currentIds, listingId] : currentIds;
    });
  };

  const resetFilters = () => {
    setSearchTerm('');
    setCategoryFilter('all');
    setLocationFilter('all');
    setPriceCurrency('all');
    setMinPrice('');
    setMaxPrice('');
    setMinimumRating('0');
    setServiceFilter('');
    setSortOrder('rating');
    setCheckIn('');
    setCheckOut('');
    setFilterByAvailability(false);
  };

  const clearComparison = () => {
    setCompareIds([]);
    setCompareOpen(false);
    setCompareMessage('');
  };

  if (isLoading) {
    return (
      <>
        <Header />
        <div className="container mx-auto px-4 py-16 text-center" role="status">
          Chargement des offres...
        </div>
        <Footer />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <div className="container mx-auto px-4 py-16 text-center text-red-600" role="alert">
          Impossible de charger les offres pour le moment. Veuillez réessayer.
        </div>
        <Footer />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <section className="bg-linear-to-r from-green-800 to-green-600 text-white">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-green-100">
            Explore Cameroun
          </p>
          <h1 className="mb-3 text-3xl font-bold md:text-4xl">Trouvez votre prochaine expérience</h1>
          <p className="max-w-2xl text-green-50">
            Recherchez des hébergements, restaurants, activités et transports proposés par nos partenaires.
          </p>
          <div className="mt-6 flex max-w-2xl items-center gap-3 rounded-lg bg-white p-2 text-gray-700 shadow-lg">
            <Search className="ml-2 h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Que recherchez-vous ? (lieu, service, offre...)"
              aria-label="Rechercher une offre, un lieu ou un service"
              className="min-w-0 flex-1 border-0 bg-transparent py-2 outline-none"
            />
          </div>
        </div>
      </section>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Offres partenaires</h2>
            <p className="mt-1 text-sm text-gray-600">
              {filteredListings.length} offre{filteredListings.length !== 1 ? 's' : ''} correspondante
              {filteredListings.length !== 1 ? 's' : ''}
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-600">
            Trier par
            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as SortOrder)}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900"
            >
              <option value="rating">Meilleures notes</option>
              <option value="price-asc" disabled={priceCurrency === 'all'}>Prix croissant</option>
              <option value="price-desc" disabled={priceCurrency === 'all'}>Prix décroissant</option>
            </select>
          </label>
        </div>

        <section className="mb-8 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-gray-900">Affiner votre recherche</h3>
            <button type="button" onClick={resetFilters} className="text-sm font-medium text-green-700 hover:underline">
              Effacer les filtres
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm font-medium text-gray-700">
              Catégorie
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value as 'all' | ListingCategory)}
                className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 font-normal"
              >
                <option value="all">Toutes les catégories</option>
                {Object.entries(categoryLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-gray-700">
              Destination
              <select
                value={locationFilter}
                onChange={(event) => setLocationFilter(event.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 font-normal"
              >
                <option value="all">Toutes les destinations</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>{location.name}</option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-gray-700">
              Note minimale
              <select
                value={minimumRating}
                onChange={(event) => setMinimumRating(event.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 font-normal"
              >
                <option value="0">Toutes les notes</option>
                <option value="3">3 étoiles et plus</option>
                <option value="4">4 étoiles et plus</option>
                <option value="4.5">4,5 étoiles et plus</option>
              </select>
            </label>

            <label className="text-sm font-medium text-gray-700">
              Service ou équipement
              <input
                type="search"
                value={serviceFilter}
                onChange={(event) => setServiceFilter(event.target.value)}
                placeholder="Ex. Wi-Fi, piscine"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 font-normal"
              />
            </label>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm font-medium text-gray-700">
              Devise du prix
              <select
                value={priceCurrency}
                onChange={(event) => {
                  setPriceCurrency(event.target.value);
                  if (event.target.value === 'all') setSortOrder('rating');
                }}
                className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 font-normal"
              >
                <option value="all">Toutes les devises</option>
                {currencies.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-gray-700">
              Prix minimum {priceCurrency !== 'all' ? `(${priceCurrency})` : ''}
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(event) => setMinPrice(event.target.value)}
                disabled={priceCurrency === 'all'}
                placeholder={priceCurrency === 'all' ? 'Choisissez une devise' : 'Sans minimum'}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 font-normal disabled:bg-gray-100"
              />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Prix maximum {priceCurrency !== 'all' ? `(${priceCurrency})` : ''}
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
                disabled={priceCurrency === 'all'}
                placeholder={priceCurrency === 'all' ? 'Choisissez une devise' : 'Sans maximum'}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 font-normal disabled:bg-gray-100"
              />
            </label>
          </div>

          <div className="mt-4 rounded-lg bg-green-50 p-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
              <label className="text-sm font-medium text-gray-700">
                Arrivée
                <input
                  type="date"
                  value={checkIn}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(event) => {
                    setCheckIn(event.target.value);
                    setFilterByAvailability(false);
                  }}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2"
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                Départ
                <input
                  type="date"
                  value={checkOut}
                  min={checkIn || new Date().toISOString().slice(0, 10)}
                  onChange={(event) => {
                    setCheckOut(event.target.value);
                    setFilterByAvailability(false);
                  }}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2"
                />
              </label>
              <label className="flex items-center gap-2 pb-2 text-sm font-medium text-gray-800">
                <input
                  type="checkbox"
                  checked={filterByAvailability}
                  disabled={!validDateRange}
                  onChange={(event) => setFilterByAvailability(event.target.checked)}
                  className="h-4 w-4 accent-green-700"
                />
                Disponibilité indiquée au calendrier
              </label>
            </div>
            <p className="mt-2 text-xs text-gray-600">
              Seules les offres avec une disponibilité renseignée pour chaque nuit seront retenues. La confirmation finale reste faite par le partenaire.
            </p>
            {!validDateRange && (checkIn || checkOut) && (
              <p className="mt-1 text-xs text-amber-700">Choisissez une date de départ après la date d’arrivée.</p>
            )}
          </div>
          <p className="mt-4 text-xs text-gray-500">
            Les disponibilités et tarifs définitifs restent à confirmer par le partenaire avant toute réservation.
          </p>
        </section>

        {compareIds.length > 0 && (
          <div className="sticky bottom-4 z-20 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-900 px-4 py-3 text-white shadow-xl">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-5 w-5" aria-hidden="true" />
              <span className="font-medium">{compareIds.length} offre{compareIds.length > 1 ? 's' : ''} sélectionnée{compareIds.length > 1 ? 's' : ''}</span>
              {compareMessage && <span className="text-sm text-amber-200" role="status">{compareMessage}</span>}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                disabled={compareIds.length < 2}
                onClick={() => setCompareOpen((open) => !open)}
                className="bg-white text-gray-900 hover:bg-gray-100 disabled:bg-gray-300"
              >
                {compareOpen ? 'Masquer la comparaison' : 'Comparer'}
              </Button>
              <Button type="button" variant="outline" onClick={clearComparison} className="border-gray-500 text-white hover:bg-gray-800">
                Effacer
              </Button>
            </div>
          </div>
        )}

        {compareOpen && selectedListings.length >= 2 && (
          <section className="mt-5 rounded-xl border border-green-200 bg-white p-4 shadow-sm md:p-6" aria-label="Comparaison des offres">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Comparaison des offres</h3>
                <p className="text-sm text-gray-600">Comparez les informations disponibles avant de contacter le partenaire.</p>
              </div>
              <Button type="button" variant="ghost" size="icon" onClick={() => setCompareOpen(false)} aria-label="Fermer la comparaison">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th scope="col" className="w-36 p-3 font-semibold text-gray-600">Critère</th>
                    {selectedListings.map((listing) => (
                      <th key={listing.id} scope="col" className="min-w-52 p-3 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-gray-900">{listing.title}</span>
                          <button
                            type="button"
                            onClick={() => toggleComparison(listing.id)}
                            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-red-600"
                            aria-label={`Retirer ${listing.title} de la comparaison`}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-100">
                    <th scope="row" className="p-3 font-medium text-gray-600">Catégorie</th>
                    {selectedListings.map((listing) => (
                      <td key={listing.id} className="p-3">{categoryLabels[getListingCategory(listing.type)]}</td>
                    ))}
                  </tr>
                  <tr className="border-b border-gray-100">
                    <th scope="row" className="p-3 font-medium text-gray-600">Destination</th>
                    {selectedListings.map((listing) => (
                      <td key={listing.id} className="p-3">{listing.destinations?.name || listing.address || 'Cameroun'}</td>
                    ))}
                  </tr>
                  <tr className="border-b border-gray-100">
                    <th scope="row" className="p-3 font-medium text-gray-600">Prix indicatif</th>
                    {selectedListings.map((listing) => (
                      <td key={listing.id} className="p-3 font-semibold text-green-700">
                        {listing.price_per_unit.toLocaleString()} {listing.currency}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-gray-100">
                    <th scope="row" className="p-3 font-medium text-gray-600">Note / avis</th>
                    {selectedListings.map((listing) => (
                      <td key={listing.id} className="p-3">{listing.rating_avg.toFixed(1)} / 5 ({listing.review_count})</td>
                    ))}
                  </tr>
                  <tr className="border-b border-gray-100">
                    <th scope="row" className="p-3 font-medium text-gray-600">Capacité</th>
                    {selectedListings.map((listing) => (
                      <td key={listing.id} className="p-3">{listing.capacity} personne{listing.capacity > 1 ? 's' : ''}</td>
                    ))}
                  </tr>
                  <tr className="border-b border-gray-100">
                    <th scope="row" className="p-3 font-medium text-gray-600">Services</th>
                    {selectedListings.map((listing) => (
                      <td key={listing.id} className="p-3">{listing.amenities || 'Non renseignés'}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="p-3 font-medium text-gray-600">Détails</th>
                    {selectedListings.map((listing) => (
                      <td key={listing.id} className="p-3">
                        <Link to={getListingDetailHref(listing.id, checkIn, checkOut)} className="font-medium text-green-700 hover:underline">
                          Voir l’offre
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-xs text-gray-500">
              Le prix, les dates et la disponibilité doivent être confirmés par le partenaire avant toute réservation.
            </p>
          </section>
        )}

        {availabilityFilterActive && isFetchingAvailability ? (
          <div className="rounded-xl bg-white px-6 py-12 text-center text-gray-600" role="status">
            Vérification du calendrier de disponibilité...
          </div>
        ) : availabilityFilterActive && availabilityError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center text-red-800" role="alert">
            Impossible de vérifier les disponibilités pour ces dates. Réessayez ou désactivez ce filtre.
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
            <Search className="mx-auto mb-3 h-8 w-8 text-gray-400" aria-hidden="true" />
            <h3 className="font-semibold text-gray-900">Aucune offre ne correspond à ces critères</h3>
            <p className="mt-1 text-sm text-gray-600">Essayez de modifier ou d’effacer certains filtres.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Button variant="outline" onClick={resetFilters}>Effacer les filtres</Button>
              {searchTerm.trim() && (
                <Link
                  to={`/destinations?search=${encodeURIComponent(searchTerm.trim())}`}
                  className="inline-flex items-center rounded-md bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800"
                >
                  Rechercher dans les destinations
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredListings.map((listing) => {
              const category = getListingCategory(listing.type);
              const CategoryIcon = categoryIcons[category];
              const isSelectedForComparison = compareIds.includes(listing.id);
              return (
                <Card key={listing.id} className="overflow-hidden transition-shadow hover:shadow-lg">
                  <CardHeader className="p-0">
                    <div className="relative">
                      <img
                        src={listing.listing_images?.[0]?.file_url || '/placeholder.svg'}
                        alt={listing.title}
                        className="h-52 w-full object-cover"
                      />
                      <Badge className="absolute left-3 top-3 bg-white text-gray-800 shadow-sm">
                        <CategoryIcon className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        {categoryLabels[category]}
                      </Badge>
                      <label className="absolute right-3 top-3 flex cursor-pointer items-center gap-1.5 rounded-md bg-white/95 px-2 py-1.5 text-xs font-medium text-gray-800 shadow-sm">
                        <input
                          type="checkbox"
                          checked={isSelectedForComparison}
                          onChange={() => toggleComparison(listing.id)}
                          className="h-4 w-4 accent-green-700"
                          aria-label={`Comparer ${listing.title}`}
                        />
                        Comparer
                      </label>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <h3 className="font-semibold text-gray-900">{listing.title}</h3>
                      <span className="flex shrink-0 items-center gap-1 text-sm text-gray-700">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                        {listing.rating_avg.toFixed(1)}
                      </span>
                    </div>
                    <p className="mb-3 flex items-center gap-1 text-sm text-gray-600">
                      <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {listing.destinations?.name || listing.address || 'Cameroun'}
                    </p>
                    <p className="line-clamp-2 min-h-10 text-sm text-gray-600">{listing.description}</p>
                    {listing.amenities && (
                      <p className="mt-3 line-clamp-1 text-xs text-gray-500">{listing.amenities}</p>
                    )}
                    <p className="mt-4 text-lg font-bold text-green-700">
                      {listing.price_per_unit.toLocaleString()} {listing.currency}
                      <span className="ml-1 text-xs font-normal text-gray-500">à partir de / unité</span>
                    </p>
                  </CardContent>
                  <CardFooter className="p-4 pt-0">
                    <Link
                      to={getListingDetailHref(listing.id, checkIn, checkOut)}
                      className="inline-flex h-9 w-full items-center justify-center rounded-md bg-green-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-800"
                    >
                      Voir l’offre
                    </Link>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}

        {searchTerm.trim() && filteredListings.length > 0 && (
          <div className="mt-8 text-center">
            <Link
              to={`/destinations?search=${encodeURIComponent(searchTerm.trim())}`}
              className="text-sm font-medium text-green-700 hover:underline"
            >
              Explorer aussi les destinations correspondant à « {searchTerm.trim()} »
            </Link>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
