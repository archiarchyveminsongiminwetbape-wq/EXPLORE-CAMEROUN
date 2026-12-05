import { useNavigate, useLocation } from 'react-router-dom';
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
  Image as ImageIcon,
  Bed,
  Utensils,
  Car,
  Mountain,
  Heart,
  Share2,
  Camera,
  Compass,
  Sun,
  Moon,
  Thermometer,
  Droplets,
  Wind,
  Trees,
  Landmark,
  Sparkles,
  Zap,
  ChevronRight,
  Play,
  CreditCard as CreditCardIcon
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import { FadeIn, SlideIn, StaggerContainer, StaggerItem } from '@/components/animations/AnimatedComponents';
import { destinations } from '@/data/destinations';

export default function DestinationDetail() {
  const navigate = useNavigate();
  const location = useLocation();
  const destinationId = location.state?.destinationId;
  const [selectedImage, setSelectedImage] = useState(0);
  const [activeSection, setActiveSection] = useState<'overview' | 'activities' | 'accommodations' | 'practical'>('overview');

  // Get destination from static data
  const destination = destinations.find(d => d.id === destinationId);

  if (!destinationId || !destination) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center">
          <h2 className="text-2xl font-bold mb-4">Destination non trouvée</h2>
          <Button onClick={() => navigate('/destinations')}>
            Retour aux destinations
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  const images = [destination.image, ...Array(3).fill(destination.image)]; // Simulate gallery

  const getTheme = (region: string) => {
    if (region.includes('Sud') || region.includes('Littoral')) return 'ocean';
    if (region.includes('Ouest') || region.includes('Nord')) return 'mountain';
    if (region.includes('Centre') || region.includes('Est')) return 'forest';
    return 'safari';
  };

  const theme = getTheme(destination.region);
  const themeColors = {
    ocean: { from: 'from-blue-500', to: 'to-cyan-500', accent: 'text-blue-600', bg: 'bg-blue-50' },
    mountain: { from: 'from-emerald-500', to: 'to-green-500', accent: 'text-emerald-600', bg: 'bg-emerald-50' },
    forest: { from: 'from-green-600', to: 'to-lime-500', accent: 'text-green-600', bg: 'bg-green-50' },
    safari: { from: 'from-orange-500', to: 'to-yellow-500', accent: 'text-orange-600', bg: 'bg-orange-50' },
  };

  const colors = themeColors[theme];

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      {/* Hero Section with Gallery */}
      <section className="relative">
        {/* Main Image */}
        <div className="relative h-[60vh] md:h-[70vh]">
          <AnimatePresence mode='wait'>
            <motion.img
              key={selectedImage}
              src={images[selectedImage]}
              alt={destination.name}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="w-full h-full object-cover"
            />
          </AnimatePresence>
          
          {/* Gradient Overlay */}
          <div className={`absolute inset-0 bg-gradient-to-t ${colors.from} to-transparent opacity-60`} />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />
          
          {/* Content Overlay */}
          <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-12">
            <div className="container mx-auto">
              {/* Navigation */}
              <div className="flex items-center gap-4 mb-8">
                <Button
                  variant="outline"
                  className="bg-white/20 text-white border-white/30 hover:bg-white/30 backdrop-blur-sm"
                  onClick={() => navigate('/destinations')}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Retour
                </Button>
                <div className="flex gap-2">
                  <Button
                    size="icon"
                    variant="outline"
                    className="bg-white/20 text-white border-white/30 hover:bg-white/30 backdrop-blur-sm"
                  >
                    <Share2 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    className="bg-white/20 text-white border-white/30 hover:bg-white/30 backdrop-blur-sm"
                  >
                    <Heart className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Title */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              >
                <div className="flex items-center gap-3 mb-4">
                  <Badge className={`${colors.bg} ${colors.accent} border-0 px-4 py-1`}>
                    {destination.region}
                  </Badge>
                  <div className="flex items-center gap-1 text-white/90">
                    <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                    <span className="font-semibold">{destination.rating}</span>
                    <span className="text-white/70">({Math.floor(Math.random() * 50) + 20} avis)</span>
                  </div>
                </div>
                
                <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">
                  {destination.name}
                </h1>
                
                <p className="text-xl text-white/90 max-w-3xl mb-6">
                  {destination.description}
                </p>

                <div className="flex flex-wrap gap-4 mb-8">
                  <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
                    <MapPin className="h-4 w-4 text-white" />
                    <span className="text-white font-medium">{destination.region}, Cameroun</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
                    <Mountain className="h-4 w-4 text-white" />
                    <span className="text-white font-medium">{destination.activities.length} activités</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
                    <Calendar className="h-4 w-4 text-white" />
                    <span className="text-white font-medium">Meilleure période: toute l'année</span>
                  </div>
                </div>

                <div className="flex gap-4">
                  <Button 
                    size="lg" 
                    className={`bg-gradient-to-r ${colors.from} ${colors.to} hover:opacity-90 text-white px-8`}
                    onClick={() => navigate('/organize-trip', { state: { selectedDestination: destination } })}
                  >
                    <Compass className="mr-2 h-5 w-5" />
                    Organiser mon voyage
                  </Button>
                  <Button 
                    size="lg" 
                    variant="outline" 
                    className="bg-white/20 text-white border-white/30 hover:bg-white/30 backdrop-blur-sm"
                  >
                    <Play className="mr-2 h-5 w-5" />
                    Voir la vidéo
                  </Button>
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Image Gallery */}
        <div className="absolute bottom-0 right-0 p-4 md:p-8">
          <div className="flex gap-2">
            {images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedImage(idx)}
                className={`w-16 h-16 md:w-20 md:h-20 rounded-lg overflow-hidden border-2 transition-all ${
                  selectedImage === idx ? 'border-white scale-110' : 'border-white/30 opacity-70'
                }`}
              >
                <img src={img} alt={`${destination.name} ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Info Cards */}
      <section className="py-8 -mt-8 relative z-10">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: Sun, label: 'Climat', value: 'Tropical', color: 'bg-yellow-100 text-yellow-700' },
              { icon: Thermometer, label: 'Température', value: '25-30°C', color: 'bg-red-100 text-red-700' },
              { icon: Droplets, label: 'Humidité', value: 'Modérée', color: 'bg-blue-100 text-blue-700' },
              { icon: Wind, label: 'Vent', value: 'Léger', color: 'bg-green-100 text-green-700' },
            ].map((info, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
              >
                <Card className="border-0 shadow-lg">
                  <CardContent className="p-4 text-center">
                    <div className={`inline-flex p-3 rounded-full ${info.color} mb-2`}>
                      <info.icon className="h-5 w-5" />
                    </div>
                    <div className="text-xs text-gray-500">{info.label}</div>
                    <div className="font-semibold text-gray-900">{info.value}</div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <section className="py-8 bg-gray-50 sticky top-16 z-40 border-b">
        <div className="container mx-auto px-4">
          <div className="flex gap-2 overflow-x-auto pb-2">
            {[
              { id: 'overview', label: 'Aperçu', icon: Sparkles },
              { id: 'activities', label: 'Activités', icon: Mountain },
              { id: 'accommodations', label: 'Hébergements', icon: Bed },
              { id: 'practical', label: 'Pratique', icon: Navigation },
            ].map((tab) => (
              <Button
                key={tab.id}
                variant={activeSection === tab.id ? 'default' : 'ghost'}
                className={`flex items-center gap-2 whitespace-nowrap ${
                  activeSection === tab.id ? `bg-gradient-to-r ${colors.from} ${colors.to}` : ''
                }`}
                onClick={() => setActiveSection(tab.id as any)}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* Content Sections */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          {activeSection === 'overview' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              {/* Description */}
              <Card className="mb-8 border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl">À propos de {destination.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 leading-relaxed text-lg">
                    {destination.description}
                  </p>
                </CardContent>
              </Card>

              {/* Highlights */}
              <Card className="mb-8 border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl">Points forts</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {destination.activities.slice(0, 4).map((activity, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: idx * 0.1 }}
                        className="flex items-start gap-3"
                      >
                        <div className={`inline-flex p-2 rounded-lg ${colors.bg} ${colors.accent}`}>
                          <Sparkles className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900">{activity}</h4>
                          <p className="text-sm text-gray-600">Expérience unique à vivre</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Why Visit */}
              <Card className={`${colors.bg} border-0`}>
                <CardHeader>
                  <CardTitle className="text-2xl">Pourquoi visiter ?</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                      { icon: Landmark, title: 'Patrimoine', desc: 'Sites historiques uniques' },
                      { icon: Trees, title: 'Nature', desc: 'Paysages à couper le souffle' },
                      { icon: Users, title: 'Culture', desc: 'Expériences authentiques' },
                    ].map((item, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: idx * 0.1 }}
                        className="text-center"
                      >
                        <div className={`inline-flex p-4 rounded-full ${colors.bg} ${colors.accent} mb-4`}>
                          <item.icon className="h-8 w-8" />
                        </div>
                        <h4 className="font-semibold text-gray-900 mb-2">{item.title}</h4>
                        <p className="text-sm text-gray-600">{item.desc}</p>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {activeSection === 'activities' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl">Activités disponibles</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {destination.activities.map((activity, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3, delay: idx * 0.05 }}
                      >
                        <Card className={`hover:shadow-lg transition-shadow ${colors.bg} border-0`}>
                          <CardContent className="p-6">
                            <div className="flex items-start gap-4">
                              <div className={`inline-flex p-3 rounded-lg ${colors.accent} bg-white`}>
                                <Mountain className="h-6 w-6" />
                              </div>
                              <div>
                                <h4 className="font-semibold text-gray-900 mb-2">{activity}</h4>
                                <p className="text-sm text-gray-600 mb-3">Activité populaire à {destination.name}</p>
                                <div className="flex items-center gap-2 text-sm text-gray-500">
                                  <Clock className="h-4 w-4" />
                                  <span>2-4 heures</span>
                                  <span className="mx-2">•</span>
                                  <span>Difficulté: Moyenne</span>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {activeSection === 'accommodations' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl">Hébergements</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {destination.accommodations.map((acc, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: idx * 0.1 }}
                      >
                        <Card className="hover:shadow-xl transition-shadow overflow-hidden">
                          <div className={`h-32 ${colors.bg} flex items-center justify-center`}>
                            <Bed className={`h-12 w-12 ${colors.accent}`} />
                          </div>
                          <CardContent className="p-4">
                            <Badge className={`mb-2 ${colors.bg} ${colors.accent} border-0`}>
                              {acc.type}
                            </Badge>
                            <h4 className="font-semibold text-gray-900 mb-2">{acc.name}</h4>
                            <div className="flex items-center justify-between">
                              <span className={`text-lg font-bold ${colors.accent}`}>
                                {acc.price.toLocaleString()} FCFA
                              </span>
                              <span className="text-sm text-gray-500">/nuit</span>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {activeSection === 'practical' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl">Informations pratiques</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Car className="h-5 w-5 text-green-600" />
                        Transports
                      </h4>
                      <div className="space-y-3">
                        {destination.transports.map((transport, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-gray-700">{transport.type}</span>
                            <span className="font-semibold text-gray-900">{transport.price.toLocaleString()} FCFA</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Utensils className="h-5 w-5 text-green-600" />
                        Restaurants
                      </h4>
                      <div className="space-y-3">
                        {destination.restaurants.map((restaurant, idx) => (
                          <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                            <div className="font-semibold text-gray-900">{restaurant.name}</div>
                            <div className="text-sm text-gray-600">{restaurant.cuisine}</div>
                            <Badge variant="secondary" className="mt-2">{restaurant.priceRange}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <CreditCardIcon className="h-5 w-5 text-green-600" />
                        Moyens de paiement
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {destination.paymentMethods.map((method, idx) => (
                          <Badge key={idx} variant="outline" className="px-4 py-2">
                            {method}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className={`py-16 bg-gradient-to-r ${colors.from} ${colors.to}`}>
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Prêt à explorer {destination.name} ?
            </h2>
            <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
              Laissez-nous organiser votre voyage sur mesure pour une expérience inoubliable.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <Button 
                size="lg" 
                className="bg-white text-gray-900 hover:bg-gray-100"
                onClick={() => navigate('/organize-trip', { state: { selectedDestination: destination } })}
              >
                <Compass className="mr-2 h-5 w-5" />
                Organiser mon voyage
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="border-white text-white hover:bg-white/10"
              >
                <Users className="mr-2 h-5 w-5" />
                Contacter un expert
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
