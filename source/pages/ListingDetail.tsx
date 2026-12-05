import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  MapPin, 
  Star, 
  Users, 
  Calendar, 
  Clock, 
  Navigation, 
  ArrowLeft,
  Loader2,
  Image as ImageIcon,
  Bed,
  Utensils,
  Car,
  Mountain,
  Heart,
} from 'lucide-react';
import { useListing } from '@/hooks/useListings';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import FavoriteButton from '@/components/FavoriteButton';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { priceConfirmationService, type PriceConfirmation } from '@/services/priceConfirmationService';
import type { RoomType } from '@/services/priceConfirmationService';
import { reservationRequestService, type ReservationRequest } from '@/services/reservationRequestService';
import { toast } from 'sonner';

export default function ListingDetail() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const listingId = id || location.state?.selectedListingId;
  const searchParams = new URLSearchParams(location.search);

  const { data: listing, isLoading } = useListing(listingId);
  const [quantity, setQuantity] = useState(() => Math.max(1, Number(searchParams.get('rooms')) || 1));
  const [guestCount, setGuestCount] = useState(() => Math.max(1, Number(searchParams.get('guests')) || 1));
  const [roomType, setRoomType] = useState<RoomType>(() => {
    const savedType = searchParams.get('roomType');
    const roomTypes: RoomType[] = ['standard', 'deluxe', 'suite', 'family'];
    return roomTypes.find((type) => type === savedType) || 'standard';
  });
  const [selectedDate, setSelectedDate] = useState({
    start: searchParams.get('start') || '',
    end: searchParams.get('end') || ''
  });
  const [pendingConfirmation, setPendingConfirmation] = useState<PriceConfirmation | null>(null);
  const [requestingPrice, setRequestingPrice] = useState(false);
  const [priceCheckError, setPriceCheckError] = useState('');
  const [reservationRequest, setReservationRequest] = useState<ReservationRequest | null>(null);
  const [loadingReservation, setLoadingReservation] = useState(false);
  const [requestingReservation, setRequestingReservation] = useState(false);
  const [reservationError, setReservationError] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const { user, profile } = useAuth();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    let active = true
    if (!user?.id || !listingId || !selectedDate.start || !selectedDate.end || selectedDate.end <= selectedDate.start) {
      setPendingConfirmation(null)
      setPriceCheckError('')
      return
    }

    setPendingConfirmation(null)
    setPriceCheckError('')
    void priceConfirmationService.getCurrentConfirmation(
      user.id,
      listingId,
      selectedDate.start,
      selectedDate.end,
      quantity,
      guestCount,
      roomType
    ).then((confirmation) => {
      if (active) {
        setPendingConfirmation(confirmation)
        if (confirmation) {
          sessionStorage.setItem('explore_confirmed_price', JSON.stringify({
            listingId: confirmation.listing_id,
            startDate: confirmation.start_date,
            endDate: confirmation.end_date,
            quantity: confirmation.quantity,
            guestCount: confirmation.guest_count,
            roomType: confirmation.room_type,
            totalPrice: confirmation.confirmed_total_price,
            expiresAt: confirmation.expires_at
          }))
        } else {
          try {
            const stored = JSON.parse(sessionStorage.getItem('explore_confirmed_price') || 'null')
            if (stored?.listingId === listingId) sessionStorage.removeItem('explore_confirmed_price')
          } catch {}
        }
      }
    }).catch(() => {
      if (active) setPriceCheckError('Impossible de récupérer la vérification tarifaire. Réessayez.')
    })

    return () => { active = false }
  }, [user?.id, listingId, selectedDate.start, selectedDate.end, quantity, guestCount, roomType]);

  useEffect(() => {
    let active = true
    setReservationRequest(null)
    setReservationError('')
    if (
      !user?.id
      || !listingId
      || !selectedDate.start
      || !selectedDate.end
      || selectedDate.end <= selectedDate.start
    ) {
      setLoadingReservation(false)
      return
    }

    setLoadingReservation(true)
    const refreshRequest = () => reservationRequestService.getLatestForSearch({
      customerId: user.id,
      listingId,
      startDate: selectedDate.start,
      endDate: selectedDate.end,
      roomCount: quantity,
      guestCount,
      roomType
    })
      .then((request) => {
        if (!active) return
        setReservationRequest(request)
        if (request?.status === 'confirmed') {
          sessionStorage.setItem('explore_confirmed_reservation', JSON.stringify({
            status: request.status,
            requestId: request.id,
            listingId: request.listing_id,
            startDate: request.start_date,
            endDate: request.end_date,
            roomCount: request.room_count,
            guestCount: request.guest_count,
            roomType: request.room_type,
            totalPrice: request.confirmed_total_price,
            currency: request.currency
          }))
        }
      })
      .catch(() => {
        if (active) setReservationError('Impossible de charger le statut de la réservation.')
      })
      .finally(() => { if (active) setLoadingReservation(false) })

    void refreshRequest()
    const intervalId = window.setInterval(() => { void refreshRequest() }, 15000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [user?.id, listingId, selectedDate.start, selectedDate.end, quantity, guestCount, roomType])

  useEffect(() => {
    if (!user) return
    setGuestName(profile?.full_name || String(user.user_metadata?.full_name || ''))
    setGuestEmail(user.email || '')
  }, [user, profile?.full_name]);

  const today = new Date().toISOString().slice(0, 10);
  const isHotel = ['accommodation', 'hotel', 'lodge'].includes(listing?.type?.toLowerCase() || '');
  const nightCount = selectedDate.start && selectedDate.end && selectedDate.end > selectedDate.start
    ? Math.round((Date.parse(`${selectedDate.end}T00:00:00Z`) - Date.parse(`${selectedDate.start}T00:00:00Z`)) / 86400000)
    : 0;
  const selectedNights = Array.from({ length: nightCount }, (_, index) => {
    const date = new Date(Date.parse(`${selectedDate.start}T00:00:00Z`) + index * 86400000)
      .toISOString()
      .slice(0, 10);
    const availability = listing?.availability_calendar?.find((day) =>
      new Date(day.date).toISOString().slice(0, 10) === date
    );
    return { date, availability, price: availability?.price ?? listing?.price_per_unit ?? 0 };
  });
  const selectedStartDay = listing?.availability_calendar?.find((day) =>
    new Date(day.date).toISOString().slice(0, 10) === selectedDate.start
  );
  const selectedPromotion = listing?.listing_promotions?.find((promotion) =>
    promotion.is_active
    && selectedDate.start >= promotion.starts_on.slice(0, 10)
    && selectedNights.every((night) => night.date <= promotion.ends_on.slice(0, 10))
  );
  const indicativeTotal = isHotel && selectedNights.length
    ? selectedNights.reduce((total, night) => total + night.price, 0) * quantity
    : (selectedStartDay?.price ?? listing?.price_per_unit ?? 0) * quantity;
  const indicativeDisplayedTotal = selectedPromotion
    ? Math.round(indicativeTotal * (100 - selectedPromotion.discount_percent) / 100)
    : indicativeTotal;
  const confirmationMatchesSelection = Boolean(
    pendingConfirmation
    && pendingConfirmation.listing_id === listingId
    && pendingConfirmation.start_date === selectedDate.start
    && pendingConfirmation.end_date === selectedDate.end
    && pendingConfirmation.quantity === quantity
    && pendingConfirmation.guest_count === guestCount
    && pendingConfirmation.room_type === roomType
  );
  const currentReservation = reservationRequest
    && reservationRequest.listing_id === listingId
    && reservationRequest.start_date === selectedDate.start
    && reservationRequest.end_date === selectedDate.end
    && reservationRequest.room_count === quantity
    && reservationRequest.guest_count === guestCount
    && reservationRequest.room_type === roomType
      ? reservationRequest
      : null;
  const confirmedAndValid = confirmationMatchesSelection
    && pendingConfirmation?.status === 'verified'
    && pendingConfirmation.expires_at
    && new Date(pendingConfirmation.expires_at).getTime() > Date.now()
  const reservationHasConfirmedPrice = currentReservation?.status === 'pending'
    || currentReservation?.status === 'confirmed'
  const displayedTotal = reservationHasConfirmedPrice
    ? Number(currentReservation.confirmed_total_price)
    : confirmedAndValid
      ? Number(pendingConfirmation.confirmed_total_price)
    : indicativeDisplayedTotal;
  const unavailableDate = isHotel
    ? selectedNights.find(({ availability }) => availability && (!availability.is_available || availability.stock < quantity))
    : selectedStartDay && (!selectedStartDay.is_available || selectedStartDay.stock < quantity)
      ? { date: selectedDate.start }
      : undefined;
  const minCheckoutDate = selectedDate.start
    ? new Date(Date.parse(`${selectedDate.start}T00:00:00Z`) + 86400000).toISOString().slice(0, 10)
    : today;
  const roomTypeLabel: Record<RoomType, string> = {
    standard: 'Standard',
    deluxe: 'Deluxe',
    suite: 'Suite',
    family: 'Familiale'
  };
  const currentStep = currentReservation?.status === 'confirmed'
    ? 4
    : currentReservation?.status === 'pending'
      ? 3
      : confirmedAndValid
        ? 3
        : pendingConfirmation?.status === 'pending'
          ? 2
          : 1;

  const handleRequestPriceConfirmation = async () => {
    if (!listing || !selectedDate.start || !selectedDate.end || selectedDate.end <= selectedDate.start) return
    if (!user) {
      const returnParams = new URLSearchParams({
        start: selectedDate.start,
        end: selectedDate.end,
        rooms: String(quantity),
        guests: String(guestCount),
        roomType
      });
      navigate('/login', { state: { from: `/listings/${listing.id}?${returnParams.toString()}` } })
      return
    }

    setRequestingPrice(true)
    try {
      const confirmation = await priceConfirmationService.requestConfirmation({
        customerId: user.id,
        listingId: listing.id,
        partnerId: listing.partner_id,
        startDate: selectedDate.start,
        endDate: selectedDate.end,
        quantity,
        guestCount,
        roomType,
        currency: listing.currency
      })
      setPendingConfirmation(confirmation)
    } catch {
      toast.error('La demande de vérification du prix a échoué. Réessayez.')
    } finally {
      setRequestingPrice(false)
    }
  }

  const handleRequestReservation = async () => {
    if (!listing || !user || !pendingConfirmation || !confirmedAndValid) return
    if (
      !guestName.trim()
      || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())
    ) {
      toast.error('Renseignez le nom et une adresse email valide du voyageur.')
      return
    }

    setRequestingReservation(true)
    setReservationError('')
    try {
      const request = await reservationRequestService.requestReservation({
        priceConfirmationId: pendingConfirmation.id,
        customerId: user.id,
        partnerId: listing.partner_id,
        listingId: listing.id,
        guestName,
        guestEmail,
        startDate: selectedDate.start,
        endDate: selectedDate.end,
        roomCount: quantity,
        guestCount,
        roomType,
        totalPrice: Number(pendingConfirmation.confirmed_total_price),
        currency: pendingConfirmation.currency,
        notes: specialRequests
      })
      setReservationRequest(request)
      toast.success('Demande de réservation transmise au partenaire.')
    } catch {
      setReservationError('La demande n’a pas pu être envoyée. Vérifiez le tarif confirmé et réessayez.')
      toast.error('La demande de réservation a échoué.')
    } finally {
      setRequestingReservation(false)
    }
  }

  const getListingIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'accommodation':
      case 'hotel':
      case 'lodge':
        return Bed;
      case 'restaurant':
        return Utensils;
      case 'transport':
        return Car;
      case 'activity':
      case 'tour':
        return Mountain;
      default:
        return MapPin;
    }
  };

  const getListingTypeLabel = (type: string) => {
    switch (type.toLowerCase()) {
      case 'accommodation':
      case 'hotel':
        return 'Hébergement';
      case 'restaurant':
        return 'Restaurant';
      case 'transport':
        return 'Transport';
      case 'activity':
      case 'tour':
        return 'Activité';
      default:
        return type;
    }
  };

  if (!listingId) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center">
          <h2 className="text-2xl font-bold mb-4">Logement non trouvé</h2>
          <Button onClick={() => navigate('/destinations')}>
            Retour aux destinations
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="flex justify-center items-center py-20">
          <Loader2 className="h-12 w-12 animate-spin text-green-600" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center">
          <h2 className="text-2xl font-bold mb-4">Logement non trouvé</h2>
          <Button onClick={() => navigate('/destinations')}>
            Retour aux destinations
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  const Icon = getListingIcon(listing.type);

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      {/* Hero Section */}
      <section className="relative h-96">
        {listing.listing_images && listing.listing_images.length > 0 ? (
          <img
            src={listing.listing_images.find(img => img.is_cover)?.file_url || listing.listing_images[0].file_url}
            alt={listing.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gray-200 flex items-center justify-center">
            <ImageIcon className="h-16 w-16 text-gray-400" />
          </div>
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/70 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-8">
          <div className="container mx-auto">
            <Button
              variant="outline"
              className="mb-4 bg-white/20 text-white border-white/30 hover:bg-white/30"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour
            </Button>
            <div className="flex items-center justify-between">
              <div>
                <Badge variant="secondary" className="mb-2 flex items-center gap-1">
                  <Icon className="h-3 w-3" />
                  {getListingTypeLabel(listing.type)}
                </Badge>
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">
                  {listing.title}
                </h1>
                <div className="flex items-center gap-4 text-white/90">
                  {listing.destination && (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {listing.destination.name}
                    </span>
                  )}
                  {listing.rating_avg > 0 && (
                    <span className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      {listing.rating_avg.toFixed(1)} ({listing.review_count} avis)
                    </span>
                  )}
                </div>
              </div>
              <FavoriteButton
                id={listing.id}
                type="listing"
                title={listing.title}
                image={listing.listing_images?.[0]?.file_url}
                price={listing.price_per_unit}
                className="bg-white/20 text-white border-white/30 hover:bg-white/30"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Content Section */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <Card className="mb-8">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Navigation className="h-5 w-5 text-green-600" />
                    Description
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 leading-relaxed">
                    {listing.description}
                  </p>
                  {listing.amenities && (
                    <div className="mt-4">
                      <h4 className="font-semibold mb-2">Équipements et services</h4>
                      <p className="text-gray-600">{listing.amenities}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Images Gallery */}
              {listing.listing_images && listing.listing_images.length > 1 && (
                <Card className="mb-8">
                  <CardHeader>
                    <CardTitle>Photos</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4">
                      {listing.listing_images.map((image, index) => (
                        <div key={index} className="relative aspect-video">
                          <img
                            src={image.file_url}
                            alt={`${listing.title} - Photo ${index + 1}`}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Reviews */}
              {listing.reviews && listing.reviews.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Star className="h-5 w-5 text-green-600" />
                      Avis clients
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {listing.reviews.map((review) => (
                        <div key={review.id} className="border-b pb-4 last:border-0">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              {review.users?.profile_picture ? (
                                <img
                                  src={review.users.profile_picture}
                                  alt={review.users.first_name}
                                  className="w-8 h-8 rounded-full"
                                />
                              ) : (
                                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                                  <span className="text-xs font-semibold">
                                    {review.users?.first_name?.charAt(0) || 'U'}
                                  </span>
                                </div>
                              )}
                              <span className="font-semibold">
                                {review.users?.first_name} {review.users?.last_name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              {[...Array(review.rating)].map((_, i) => (
                                <Star key={i} className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                              ))}
                            </div>
                          </div>
                          <p className="text-gray-600 text-sm">{review.comment}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div>
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-green-600" />
                    Réservation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ol className="grid grid-cols-4 gap-1 text-center text-xs">
                    {['Séjour', 'Tarif', 'Prix confirmé', 'Validation'].map((step, index) => (
                      <li
                        key={step}
                        className={`rounded px-1 py-2 ${currentStep >= index + 1 ? 'bg-green-100 font-semibold text-green-900' : 'bg-gray-100 text-gray-500'}`}
                      >
                        {index + 1}. {step}
                      </li>
                    ))}
                  </ol>
                  <div className="text-3xl font-bold text-green-600">
                    {displayedTotal.toLocaleString()} {listing.currency}
                    <span className="block text-sm font-normal text-gray-500">
                      {reservationHasConfirmedPrice || confirmedAndValid
                        ? `prix confirmé · ${nightCount} nuit(s) · ${quantity} chambre(s)`
                        : isHotel && nightCount > 0
                          ? `estimation · ${nightCount} nuit(s) · ${quantity} chambre(s)`
                          : `estimation · ${quantity} unité(s)`}
                    </span>
                  </div>
                  {(isHotel ? selectedNights.some((night) => night.availability?.price != null) : selectedStartDay?.price != null) && (
                    <p className="text-sm text-gray-600">L’estimation tient compte des tarifs saisonniers enregistrés pour les dates choisies.</p>
                  )}
                  {selectedPromotion && (
                    <p className="bg-green-50 p-3 text-sm text-green-900">
                      {selectedPromotion.title} : remise de {selectedPromotion.discount_percent}% sur la période choisie.
                    </p>
                  )}
                  {unavailableDate && (
                    <p className="bg-red-50 p-3 text-sm text-red-800">
                      Le {unavailableDate.date} est indiqué comme indisponible ou le stock est insuffisant. La demande permettra de vérifier une alternative.
                    </p>
                  )}
                  {listing.updated_at && (
                    <p className="text-xs text-gray-500">
                      Dernière mise à jour tarifaire : {new Date(listing.updated_at).toLocaleString('fr-FR')}.
                      {' '}Les estimations ne deviennent garanties qu’après une confirmation explicite avec une expiration.
                    </p>
                  )}
                  {currentReservation?.status === 'confirmed' ? (
                    <p className="bg-green-50 p-3 text-sm text-green-900">
                      Réservation confirmée par le partenaire le {new Date(currentReservation.confirmed_at || currentReservation.created_at).toLocaleString('fr-FR')}.
                      {' '}Le montant convenu est de {Number(currentReservation.confirmed_total_price).toLocaleString('fr-FR')} {currentReservation.currency}.
                    </p>
                  ) : currentReservation?.status === 'pending' ? (
                    <p className="bg-amber-50 p-3 text-sm text-amber-900">
                      Demande envoyée au partenaire. Votre réservation n’est pas encore validée ; aucun paiement ne sera demandé avant sa réponse.
                    </p>
                  ) : currentReservation?.status === 'rejected' ? (
                    <p className="bg-red-50 p-3 text-sm text-red-800">
                      La demande a été refusée par le partenaire.
                      {currentReservation.rejection_reason && ` Motif : ${currentReservation.rejection_reason}`}
                    </p>
                  ) : confirmedAndValid ? (
                    <p className="bg-green-50 p-3 text-sm text-green-900">
                      Prix confirmé jusqu’au {new Date(pendingConfirmation.expires_at || '').toLocaleString('fr-FR')}.
                      {' '}Vous pouvez maintenant demander la validation de la réservation.
                    </p>
                  ) : pendingConfirmation?.status === 'pending' ? (
                    <p className="bg-amber-50 p-3 text-sm text-amber-900">
                      Vérification du tarif et de la disponibilité en attente de réponse du partenaire. Aucun paiement à cette étape.
                    </p>
                  ) : (
                    <p className="text-sm text-amber-800 bg-amber-50 p-3">
                      Tarif indicatif : le partenaire doit confirmer le prix et la disponibilité pour vos dates. Aucun paiement à cette étape.
                    </p>
                  )}
                  {priceCheckError && <p role="alert" className="text-sm text-red-700">{priceCheckError}</p>}
                  {reservationError && <p role="alert" className="text-sm text-red-700">{reservationError}</p>}

                  <div className="space-y-2">
                    <Label htmlFor="start-date">Date d'arrivée ou de début</Label>
                    <input
                      id="start-date"
                      type="date"
                      min={today}
                      value={selectedDate.start}
                      onChange={(event) => setSelectedDate({ start: event.target.value, end: '' })}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      required
                    />
                    <Label htmlFor="end-date">Date de départ ou de fin</Label>
                    <input
                      id="end-date"
                      type="date"
                      min={minCheckoutDate}
                      value={selectedDate.end}
                      onChange={(event) => setSelectedDate((current) => ({ ...current, end: event.target.value }))}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="quantity">{isHotel ? 'Nombre de chambres' : 'Quantité'}</Label>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                        aria-label="Diminuer la quantité"
                      >
                        -
                      </Button>
                      <span id="quantity" className="w-8 text-center font-semibold">{quantity}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setQuantity((current) => current + 1)}
                        aria-label="Augmenter la quantité"
                      >
                        +
                      </Button>
                    </div>
                  </div>

                  {isHotel && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="guest-count">Nombre de personnes</Label>
                        <input
                          id="guest-count"
                          type="number"
                          min="1"
                          max={Math.max(1, listing.capacity * quantity)}
                          value={guestCount}
                          onChange={(event) => setGuestCount(Math.max(1, Math.min(Number(event.target.value) || 1, listing.capacity * quantity)))}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        />
                        <p className="text-xs text-gray-500">Capacité indicative : {listing.capacity} personne(s) par chambre.</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="room-type">Type de chambre</Label>
                        <select
                          id="room-type"
                          value={roomType}
                          onChange={(event) => setRoomType(event.target.value as RoomType)}
                          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                        >
                          {(['standard', 'deluxe', 'suite', 'family'] as RoomType[]).map((type) => (
                            <option key={type} value={type}>{roomTypeLabel[type]}</option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}

                  <div className="space-y-2">
                    <Label>Capacité</Label>
                    <p className="text-sm text-gray-600">{listing.capacity} personnes par chambre</p>
                  </div>

                  <Separator />

                  {currentReservation?.status === 'confirmed' ? (
                    <Button className="w-full" disabled>
                      Réservation validée par le partenaire
                    </Button>
                  ) : currentReservation?.status === 'pending' || loadingReservation ? (
                    <Button className="w-full" disabled>
                      {loadingReservation ? 'Chargement du statut…' : 'En attente de validation du partenaire'}
                    </Button>
                  ) : confirmedAndValid ? (
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label htmlFor="guest-name">Nom du voyageur</Label>
                        <input
                          id="guest-name"
                          value={guestName}
                          onChange={(event) => setGuestName(event.target.value)}
                          required
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        />
                        <Label htmlFor="guest-email">Email de contact</Label>
                        <input
                          id="guest-email"
                          type="email"
                          value={guestEmail}
                          onChange={(event) => setGuestEmail(event.target.value)}
                          required
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        />
                        <Label htmlFor="special-requests">Demandes particulières (facultatif)</Label>
                        <textarea
                          id="special-requests"
                          value={specialRequests}
                          onChange={(event) => setSpecialRequests(event.target.value)}
                          rows={2}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <Button
                        className="w-full bg-green-700 hover:bg-green-800"
                        disabled={requestingReservation || !guestName.trim() || !guestEmail.trim()}
                        onClick={() => void handleRequestReservation()}
                      >
                        {requestingReservation ? 'Envoi en cours…' : 'Demander la validation de la réservation'}
                      </Button>
                    </div>
                  ) : selectedDate.start && selectedDate.end && selectedDate.end > selectedDate.start ? (
                    <Button
                      className="w-full bg-green-700 hover:bg-green-800"
                      disabled={requestingPrice || pendingConfirmation?.status === 'pending'}
                      onClick={() => void handleRequestPriceConfirmation()}
                    >
                      {requestingPrice
                        ? 'Vérification en cours…'
                        : pendingConfirmation?.status === 'pending'
                          ? 'En attente du tarif confirmé'
                          : 'Vérifier le prix auprès du partenaire'}
                    </Button>
                  ) : (
                    <Button className="w-full" disabled>
                      Choisissez vos dates
                    </Button>
                  )}
                  <p className="text-xs text-gray-500">
                    Le prix réel est affiché avant toute réservation. Aucun paiement n’est demandé avant la validation du partenaire.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Confirmation du séjour</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">
                  Le partenaire confirme d’abord le tarif, puis valide la demande de réservation. Vous êtes informé du prix réel avant tout paiement.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-green-600" />
                    Informations pratiques
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {listing.check_in_time && (
                    <div className="flex justify-between text-sm">
                      <span>Check-in</span>
                      <span className="font-semibold">{listing.check_in_time}</span>
                    </div>
                  )}
                  {listing.check_out_time && (
                    <div className="flex justify-between text-sm">
                      <span>Check-out</span>
                      <span className="font-semibold">{listing.check_out_time}</span>
                    </div>
                  )}
                  {listing.cancellation_policy && (
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Politique d'annulation</p>
                      <p className="text-sm font-medium">{listing.cancellation_policy}</p>
                    </div>
                  )}
                  {listing.min_booking_duration && (
                    <div className="flex justify-between text-sm">
                      <span>Durée minimum</span>
                      <span className="font-semibold">{listing.min_booking_duration} nuits</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}