import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Heart, 
  Trash2, 
  MapPin, 
  ArrowLeft,
  Loader2,
  Star
} from 'lucide-react';
import { useFavorites } from '@/hooks/useFavorites';
import { motion, AnimatePresence } from 'framer-motion';
import { StaggerContainer, StaggerItem } from '@/components/animations/AnimatedComponents';

export default function Favorites() {
  const navigate = useNavigate();
  const { favorites, removeFavorite, clearFavorites } = useFavorites();

  const handleRemove = (id: string) => {
    removeFavorite(id);
  };

  const handleNavigate = (item: any) => {
    if (item.type === 'destination') {
      navigate('/destinations/' + item.id, { state: { destinationId: item.id } });
    } else {
      navigate('/organize-trip', { state: { selectedListingId: item.id } });
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour
            </Button>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Heart className="h-8 w-8 text-red-500" />
              Mes Favoris
            </h1>
          </div>
          
          {favorites.length > 0 && (
            <Button
              variant="destructive"
              onClick={clearFavorites}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Vider tout
            </Button>
          )}
        </div>

        {favorites.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Heart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Aucun favori</h2>
              <p className="text-gray-600 mb-4">
                Vous n'avez pas encore ajouté de destinations ou logements à vos favoris.
              </p>
              <Button onClick={() => navigate('/destinations')}>
                Explorer les destinations
              </Button>
            </CardContent>
          </Card>
        ) : (
          <StaggerContainer>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {favorites.map((favorite) => (
                <StaggerItem key={favorite.id}>
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                      <div className="relative">
                        {favorite.image ? (
                          <img
                            src={favorite.image}
                            alt={favorite.title}
                            className="w-full h-48 object-cover"
                          />
                        ) : (
                          <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
                            <MapPin className="h-12 w-12 text-gray-400" />
                          </div>
                        )}
                        <Button
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2 bg-white/90 hover:bg-white text-red-500"
                          onClick={() => handleRemove(favorite.id)}
                        >
                          <Heart className="h-4 w-4 fill-current" />
                        </Button>
                        <div className="absolute bottom-2 left-2">
                          <span className="bg-green-600 text-white text-xs px-2 py-1 rounded">
                            {favorite.type === 'destination' ? 'Destination' : 'Logement'}
                          </span>
                        </div>
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-semibold mb-2 line-clamp-1">{favorite.title}</h3>
                        <div className="flex items-center justify-between">
                          {favorite.price && (
                            <span className="text-green-600 font-bold">
                              {favorite.price.toLocaleString()} XAF
                            </span>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleNavigate(favorite)}
                          >
                            Voir détails
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                </StaggerItem>
              ))}
            </div>
          </StaggerContainer>
        )}
      </div>

      <Footer />
    </div>
  );
}