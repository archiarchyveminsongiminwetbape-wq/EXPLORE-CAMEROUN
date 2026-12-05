import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFavorites } from '@/hooks/useFavorites';
import { useState } from 'react';

interface FavoriteButtonProps {
  id: string;
  type: 'destination' | 'listing';
  title: string;
  image?: string;
  price?: number;
  className?: string;
}

export default function FavoriteButton({
  id,
  type,
  title,
  image,
  price,
  className
}: FavoriteButtonProps) {
  const { addFavorite, removeFavorite, isFavorite } = useFavorites();
  const [isFav, setIsFav] = useState(() => isFavorite(id));

  const toggleFavorite = () => {
    if (isFav) {
      removeFavorite(id);
      setIsFav(false);
    } else {
      addFavorite({ id, type, title, image, price });
      setIsFav(true);
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      onClick={toggleFavorite}
    >
      <Heart
        className={`h-5 w-5 ${isFav ? 'fill-red-500 text-red-500' : 'text-gray-400'}`}
      />
    </Button>
  );
}