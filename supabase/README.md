# Espace partenaire

## Mise en service

1. Appliquer les migrations SQL du dossier `supabase/migrations` au projet Supabase avant de déployer le frontend.
2. Créer et vérifier le compte du partenaire dans Supabase Auth.
3. Après vérification du partenaire, attribuer le rôle `owner` à sa ligne dans `public.profiles`.
4. Associer son identifiant Auth à la fiche existante de `public.partner_profiles` en ajoutant une ligne dans `public.partner_accounts` (`auth_user_id`, `partner_id`). Cette opération doit être faite par un administrateur via SQL ou un service serveur protégé, jamais depuis le navigateur public.
5. Vérifier que ses annonces ont le même `partner_id` que la fiche partenaire.

Les politiques RLS de la migration empêchent un partenaire de lire ou modifier les annonces d’un autre compte. Les annonces actives et les promotions associées restent consultables publiquement. Les partenaires ne peuvent pas s’attribuer eux-mêmes le rôle ou le rattachement.

Les disponibilités et prix saisonniers utilisent `public.availability_calendar`. Les offres promotionnelles utilisent `public.listing_promotions` avec des dates de début et de fin inclusives.

Avant la mise en production, inspecter les anciennes politiques RLS des tables `listings`, `availability_calendar`, `partner_profiles` et `partner_accounts`. Les politiques permissives existantes peuvent s'ajouter aux nouvelles politiques ; supprimer ou restreindre celles qui accorderaient un accès plus large.

## Niveau 2 : logiciel partenaire avec API

La migration `20261126130000_partner_integrations.sql` active la demande de connexion et le suivi de son statut. Elle ne synchronise pas encore de PMS réel : aucun fournisseur, format API, environnement sandbox ni mécanisme d'authentification fournisseur n'est configuré dans le dépôt. Une demande ne doit passer à `connected` qu'après l'installation et le test d'un adaptateur serveur.

Chaque adaptateur devra déclarer les capacités réellement prises en charge (`rates`, `availability`), authentifier le fournisseur côté serveur, convertir ses réponses vers `listings.price_per_unit` et `availability_calendar`, puis enregistrer l'heure et le résultat de synchronisation. Les clés API et jetons ne doivent jamais être transmis au frontend ni enregistrés en clair dans `partner_integrations`. Le déclencheur (webhook fournisseur ou polling planifié) dépendra de la documentation et des limites du logiciel choisi.
