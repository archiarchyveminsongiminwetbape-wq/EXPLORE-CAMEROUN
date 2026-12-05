# Explore Afrique - Documentation Technique

## Vue d'ensemble du projet

Explore Afrique est une plateforme touristique dédiée au Cameroun, permettant aux utilisateurs de planifier leurs voyages, réserver des hébergements, et découvrir les destinations touristiques.

## Stack technique

- **Frontend**: React 19 + TypeScript
- **Build Tool**: Vite 5.4.20
- **Styling**: Tailwind CSS 4.1.14 + shadcn/ui
- **Routing**: React Router DOM 7.9.4
- **State Management**: React Query (@tanstack/react-query 5.90.11)
- **UI Components**: Radix UI primitives via shadcn/ui
- **Backend**: Prisma ORM + PostgreSQL (via Prisma Cloud)
- **Form Management**: react-hook-form 7.65.0
- **Database**: PostgreSQL sur Prisma Cloud
- **Authentication**: Prisma + bcrypt + JWT (jsonwebtoken)
- **Animations**: framer-motion

## Structure du projet

```
source/
├── App.tsx                 # Application principale avec routing
├── main.tsx               # Point d'entrée
├── index.css              # Styles globaux
├── components/            # Composants réutilisables
│   ├── ui/               # Composants shadcn/ui
│   ├── admin/            # Composants admin
│   ├── auth/             # Composants d'authentification
│   ├── booking/          # Composants de réservation
│   ├── Header.tsx        # Navigation principale
│   ├── Footer.tsx        # Pied de page
│   └── DestinationCard.tsx
├── pages/                # Pages de l'application
│   ├── Index.tsx        # Page d'accueil
│   ├── Destinations.tsx # Liste des destinations
│   ├── OrganizeTrip.tsx # Organisation de voyage
│   ├── About.tsx        # À propos
│   ├── Blog.tsx         # Blog
│   ├── Checkout.tsx     # Paiement
│   ├── PayMTN.tsx       # Paiement MTN Mobile Money
│   ├── PayOrange.tsx    # Paiement Orange Money
│   ├── PayCard.tsx      # Paiement par carte
│   ├── admin/           # Pages admin
│   └── booking/         # Pages de réservation
├── hooks/               # Hooks personnalisés
│   ├── useCurrency.ts   # Gestion des devises
│   ├── useI18n.ts       # Internationalisation
│   ├── useCart.ts       # Panier d'achat
│   ├── useMobile.ts     # Détection mobile
│   ├── use-toast.ts     # Notifications toast
│   ├── useBookings.ts   # Réservations
│   └── useRooms.ts      # Chambres (via Prisma listings)
├── contexts/            # Contextes React
│   └── AuthContext.tsx  # Contexte d'authentification
├── lib/                 # Utilitaires
│   └── prisma.ts        # Client Prisma
├── data/                # Données statiques
│   └── destinations.ts  # Données des destinations
├── types/               # Types TypeScript
├── services/            # Services API
│   └── authService.ts   # Service d'authentification Prisma
├── layouts/             # Layouts
└── config/              # Configurations
```

## Commandes de développement

```bash
# Installation des dépendances
pnpm install

# Démarrage du serveur de développement
pnpm run dev

# Build de production
pnpm run build

# Preview de production
pnpm run preview
```

## Convention de nommage

- **Fichiers**: kebab-case pour les composants (ex: DestinationCard.tsx)
- **Composants**: PascalCase pour les composants React
- **Hooks**: camelCase avec préfixe "use" (ex: useCurrency)
- **Dossiers**: anglais uniquement pour la structure technique

## Système de routing

Le projet utilise React Router avec la structure suivante:

- `/` - Page d'accueil
- `/destinations` - Liste des destinations
- `/organize-trip` - Organisation de voyage
- `/about` - À propos
- `/blog` - Blog
- `/checkout` - Paiement
- `/pay/mtn` - Paiement MTN
- `/pay/orange` - Paiement Orange
- `/pay/card` - Paiement carte
- `/payment/callback` - Callback de paiement
- `/login` - Connexion
- `/signup` - Inscription
- `/forgot-password` - Récupération de mot de passe
- `/favorites` - Favoris
- `/profile` - Profil utilisateur
- `/admin/*` - Routes admin protégées

## Contextes et Providers

L'application utilise plusieurs providers:
- `QueryClientProvider` - React Query pour la gestion des données
- `I18nProvider` - Internationalisation
- `CurrencyProvider` - Gestion des devises
- `CartProvider` - Panier d'achat
- `AuthProvider` - Authentification
- `TooltipProvider` - Tooltips shadcn/ui

## Système de panier

Le panier est géré via le hook `useCart()` qui permet:
- `addItem(item, quantity)` - Ajouter un article
- `removeItem(id)` - Supprimer un article
- `clear()` - Vider le panier
- `setQuantity(id, quantity)` - Modifier la quantité
- `totalXaf` - Total en XAF
- `totalFormatted(currency)` - Total formaté par devise

## Système de paiement

Le projet supporte plusieurs moyens de paiement:
- MTN Mobile Money
- Orange Money
- Carte bancaire

Chaque méthode de paiement a sa propre page de traitement.

## Internationalisation

Le projet supporte l'internationalisation via le hook `useI18n()`:
- `locale` - Locale actuelle ('fr' par défaut)
- `setLocale(locale)` - Changer de locale
- `t(key)` - Traduire une clé

## Gestion des devises

Le système de devises utilise `useCurrency()`:
- `currency` - Devise actuelle
- `setCurrency(currency)` - Changer de devise
- Les devises supportées sont définies dans `lib/currency.ts`

## Authentification

L'authentification est gérée via Prisma ORM avec JWT (JSON Web Tokens) :
- `AuthContext` - Contexte d'authentification React
- `authService.ts` - Service d'authentification Prisma avec bcrypt et JWT
- `Login.tsx` - Page de connexion moderne
- `SignUp.tsx` - Page d'inscription
- `SignUpForm.tsx` - Formulaire d'inscription avec validation
- `ForgotPassword.tsx` - Page de récupération de mot de passe
- Navigation conditionnelle dans le header selon l'état de connexion
- Rôles utilisateur (TOURIST, ADMIN, OWNER) via la table users

### Configuration de l'authentification

Le système d'authentification utilise :
- **Prisma ORM** pour la gestion des données utilisateur
- **bcrypt** pour le hachage des mots de passe
- **JWT** (jsonwebtoken) pour la gestion des tokens d'accès et de rafraîchissement
- **localStorage** pour la persistance des tokens
- **Tokens** : Access token (7 jours) + Refresh token (30 jours)

### Variables d'environnement requises

```env
DATABASE_URL=postgres://...
JWT_SECRET=your-secret-key-change-in-production
```

### Fonctionnalités d'authentification

- **Inscription** : Création de compte avec email, téléphone, mot de passe, nom complet
- **Connexion** : Authentification par email/mot de passe avec génération de tokens
- **Déconnexion** : Suppression des tokens et nettoyage de la session
- **Rafraîchissement de token** : Système automatique de renouvellement des tokens
- **Profils utilisateur** : Stockage dans la table users avec rôles et préférences
- **Validation** : Validation des formulaires et vérification des données

## Base de Données Prisma

Le projet utilise Prisma ORM avec PostgreSQL hébergé sur Prisma Cloud.

### Structure de la base de données

**Tables principales:**
- `users` - Utilisateurs (touristes et partenaires)
- `destinations` - Destinations touristiques
- `listings` - Annonces (hébergements, restaurants, activités)
- `bookings` - Réservations
- `payments` - Paiements
- `reviews` - Avis utilisateurs

**Tables auxiliaires:**
- `availability_calendar` - Calendrier de disponibilité
- `booking_items` - Détails des réservations
- `listing_images` - Images des annonces
- `partner_profiles` - Profils des partenaires
- `loyalty_points` - Points de fidélité
- `notifications` - Notifications utilisateurs
- `promo_codes` - Codes promotionnels
- `refresh_tokens` - Tokens de rafraîchissement
- `verification_docs` - Documents de vérification

### Client Prisma

Le client Prisma est disponible dans `source/lib/prisma.ts`:

```typescript
import { prisma } from '@/lib/prisma'

// Exemple d'utilisation
const users = await prisma.users.findMany()
const destination = await prisma.destinations.findUnique({
  where: { id: 'destination-id' }
})
```

### Commandes Prisma

```bash
# Générer le client Prisma
npx prisma generate

# Synchroniser le schéma avec la base de données
npx prisma db pull

# Ouvrir Prisma Studio
npx prisma studio

# Créer une migration
npx prisma migrate dev --name migration_name
```

## Tests

Actuellement, le projet n'a pas de tests configurés. Il est recommandé d'ajouter:
- Vitest pour les tests unitaires
- React Testing Library pour les tests de composants
- Playwright ou Cypress pour les tests E2E

## CI/CD

Le projet est configuré pour Vercel via `vercel.json`. Il est recommandé d'ajouter GitHub Actions pour:
- Linting
- Tests
- Build automatique
- Déploiement automatique

## Notes importantes

- Tous les composants shadcn/ui sont dans `source/components/ui/`
- Les données statiques sont dans `source/data/`
- Le projet utilise le chemin d'alias `@/` pour le dossier `source/`
- La configuration Tailwind est dans `tailwind.config.cjs`
- Le fichier CSS principal est `source/index.css`
