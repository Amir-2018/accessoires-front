# Prompt backend : galerie d’avis clients

À exécuter dans le dépôt backend existant `E:\ouou-back`. Implémente le contrat consommé par le frontend dans `E:\ouou-front`, sans modifier le frontend et sans repartir d’un backend neuf.

## Contexte à vérifier avant de coder

- Le backend actuel utilise Express 5, TypeScript ESM, Prisma 7 et PostgreSQL.
- Les routes sont enregistrées dans `src/app.ts` et suivent les conventions existantes (`asyncHandler`, `HttpError`, `authenticate`, `requireRoles`, Zod).
- `src/app.ts` utilise actuellement `express.json({ limit: "10mb" })`. Aucun middleware d’upload ni service de fichiers n’a été repéré lors de la préparation de ce prompt.
- Le modèle `Article` conserve actuellement une image dans un champ texte et la route valide les URL et certaines data URLs. Ne présume pas que ce mécanisme convient aux captures d’écran de grande taille.
- Inspecte `Dockerfile`, `compose.yaml`, les variables d’environnement et le déploiement avant de choisir où stocker les images. Le stockage doit être durable après redémarrage/redéploiement et les URL rendues doivent être accessibles depuis le navigateur.

## Fonctionnalité demandée

Créer une galerie publique de captures d’avis partagées sur Facebook ou WhatsApp, ainsi que sa gestion dans l’espace superviseur du frontend. Le superviseur peut ajouter, modifier, publier/dépublier et supprimer les captures, comme il gère déjà les catégories et les articles. La galerie publique affiche les captures en grille, avec leur source, et permet de les agrandir.

Ne crée pas de faux avis, de captures fictives, ni de texte attribué à des clients. Les captures ne peuvent être publiées qu’avec l’autorisation requise. Prévoir une modération avant publication et ne pas exposer d’informations personnelles non nécessaires ; demander au superviseur de masquer les numéros de téléphone, identifiants, photos de profil ou autres informations privées avant publication, sauf consentement explicite.

## Contrat consommé par le frontend

Le composant frontend appelle `GET /api/client-reviews` et attend :

```json
{
  "reviews": [
    {
      "id": "review-id",
      "source": "facebook",
      "imageUrl": "https://media.example.com/client-reviews/review-id.webp",
      "altText": "Capture d’un avis client publié sur Facebook"
    }
  ]
}
```

- `source` vaut exactement `facebook` ou `whatsapp`.
- `imageUrl` doit être une URL absolue HTTP(S) publiquement lisible par le navigateur. Ne renvoie ni URL relative ni chemin filesystem.
- `altText` est une description accessible de la capture, pas une transcription ni une attribution inventée.
- La liste publique contient uniquement les avis publiés et visibles. Elle est triée de façon stable par ordre d’affichage, puis par date de création.
- Une liste vide est une réponse normale `{ "reviews": [] }`.

## Modèle et stockage

1. Ajouter un modèle Prisma `ClientReview` avec au minimum :
   - identifiant `cuid`,
   - `source` limité à Facebook ou WhatsApp,
   - référence `imageUrl`/clé média,
   - `altText`,
   - `isPublished` avec `false` par défaut,
   - `consentConfirmedAt` nullable, défini par le serveur lorsqu’un superviseur confirme l’autorisation de publication,
   - `sortOrder` avec `0` par défaut,
   - `createdAt` et `updatedAt`.
2. Créer la migration PostgreSQL correspondante et régénérer le client Prisma.
3. Implémenter l’upload d’une image côté superviseur. Utiliser un stockage durable existant s’il y en a un. Sinon, proposer et implémenter une option compatible avec le déploiement (volume persistant ou stockage objet déjà disponible), documenter la configuration nécessaire et servir les fichiers sous un chemin public dédié.
4. Accepter uniquement des formats image nécessaires (JPEG, PNG, WebP), limiter la taille (5 Mo maximum), vérifier le contenu réel du fichier plutôt que de faire confiance au seul MIME fourni, générer un nom aléatoire et empêcher toute traversée de chemin. Refuser SVG et fichiers exécutables. Ne jamais télécharger une URL fournie par le client côté serveur.
5. Si un remplacement d’image échoue, conserver l’image précédente. Lors d’une suppression, éviter les fichiers orphelins et les lignes DB cassées ; traiter proprement les échecs entre suppression DB et suppression fichier.

## Endpoints

Enregistrer le routeur `/api/client-reviews` dans `src/app.ts` et appliquer les middlewares existants.

- `GET /api/client-reviews` : public ; retourne uniquement les avis publiés sous `{ reviews }`, avec seulement `id`, `source`, `imageUrl` et `altText`.
- `GET /api/client-reviews/admin` : rôle `supervisor` uniquement ; retourne tous les avis sous `{ reviews }`, avec `id`, `source`, `imageUrl`, `altText`, `isPublished`, `sortOrder` et `createdAt`. Ne renvoie pas de secrets de stockage.
- `POST /api/client-reviews` : rôle `supervisor` uniquement ; reçoit `multipart/form-data` avec les champs `image` (obligatoire), `source`, `altText` (obligatoire), `sortOrder`, `isPublished` et `consentConfirmed`. Le frontend envoie `consentConfirmed=true` uniquement après confirmation par le superviseur. Refuser une demande publiée sans confirmation valide ; la publication reste désactivée par défaut si le champ est absent. Répond `201 { review }` avec les champs attendus par l’écran d’administration.
- `PATCH /api/client-reviews/:id` : rôle `supervisor` uniquement ; reçoit `multipart/form-data` avec `source`, `altText`, `sortOrder`, `isPublished` et `consentConfirmed`; `image` est optionnel pour conserver ou remplacer la capture. Permet de publier/dépublier et modifier les métadonnées. Refuser de publier sans confirmation valide et enregistrer l’horodatage de confirmation côté serveur. Répond `{ review }`, ou l’erreur 404 standard si l’avis n’existe pas.
- `DELETE /api/client-reviews/:id` : rôle `supervisor` uniquement ; répond `204` après suppression réussie, et 404 si absent.

Placer les routes fixes comme `/admin` avant toute route paramétrée. Valider `source`, `altText`, `sortOrder`, `isPublished` et `consentConfirmed` avec Zod après traitement multipart. Le composant d’administration envoie un `FormData` pour les créations et modifications ; le frontend laisse le navigateur définir le `Content-Type` et sa boundary. Ne pas exposer les erreurs Prisma, les chemins locaux ou les détails internes au client.

## Qualité et vérifications

- Ajouter des tests ciblés pour les permissions (non authentifié, rôle non autorisé, superviseur), la validation des champs et fichiers, la liste publique qui exclut les brouillons, l’ordre stable, les réponses 404/204 et le nettoyage du fichier supprimé.
- Vérifier que les fichiers restent accessibles après redémarrage selon la configuration de déploiement.
- Exécuter les migrations, `pnpm build` si disponible dans le dépôt (sinon utiliser le gestionnaire de paquets et scripts existants), et les tests backend.
- Rapporter les fichiers modifiés, le contrat effectif, la configuration de stockage requise, toute étape de migration manuelle et les commandes exécutées.
