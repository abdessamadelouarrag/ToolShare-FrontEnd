# ToolShare — Frontend

Interface React/Vite en français : connexion, création de comptes, tableaux de bord, magasins et catalogue matériel, reliés à l'API ToolShare.

## Développement

```powershell
npm ci
# Copier .env.example vers .env si nécessaire.
npm run dev
```

`VITE_API_URL=/api` utilise le proxy Vite vers `http://127.0.0.1:3000`. Dans Docker, Nginx transmet le même chemin au backend. Voir le [guide Docker](../README.md) pour lancer les trois services.

## Parcours

- `/login` : connexion, erreurs de l'API, affichage du mot de passe et redirection selon le rôle.
- `/register` : création de comptes par un administrateur ou un manager connecté. Un manager crée des clients ; un administrateur peut aussi créer un manager et choisir son magasin actif.
- `/setup` : premier compte administrateur, uniquement avant l'initialisation du backend. Le lien apparaît sur la connexion si nécessaire.
- `/admin`, `/manager`, `/client` : accueil du compte correspondant et déconnexion.
- `/magasins` et `/magasins/:id` : recherche, pagination, informations du magasin et aperçu du matériel.
- `/magasins/nouveau` et `/magasins/:id/modifier` : formulaires réservés à l'administrateur.
- `/materiels` et `/materiels/:id` : recherche, filtres, pagination, détail et vérification de disponibilité par période.
- `/materiels/nouveau` et `/materiels/:id/modifier` : formulaires pour l'administrateur et le manager, dans les limites du backend.
- `/forbidden` : accès refusé ; les autres URL inconnues affichent une page introuvable.

Le JWT est conservé dans `sessionStorage` pour l'onglet courant et envoyé par l'instance Axios centralisée. Le profil est revérifié au rechargement. Une réponse 401 sur une requête authentifiée efface la session et demande une nouvelle connexion. La création d'un compte conserve la session du membre du personnel qui le crée.

Il n'existe pas d'inscription publique. Les contrôles de routes et de formulaires respectent les permissions du backend, qui vérifie à nouveau chaque requête. Les mots de passe ne sont jamais stockés dans le navigateur.

## Lire le code

- `App.jsx` déclare les routes et les rôles autorisés.
- `contexts/` contient la session partagée avec Context API.
- `pages/` contient une page par fichier : liste, détail ou formulaire.
- `components/` contient les éléments réutilisés : navigation, champ de formulaire, carte matériel, pagination.
- `services/api.js` configure Axios et le token.
- `services/catalogueApi.js` contient les fonctions nommées qui appellent le backend : `getMagasin`, `getMateriels`, `saveMateriel`, etc.

Une page de liste utilise `useQuery` pour charger les données. Un formulaire utilise `useState` pour ses champs et `useMutation` pour enregistrer. Après un enregistrement, `invalidateQueries` recharge les listes et les compteurs concernés. Le cache est vidé à la déconnexion pour ne pas conserver les données du compte précédent.

Les formulaires de modification attendent le chargement du détail avant d'afficher leurs champs préremplis. Les messages du serveur restent visibles en cas de conflit ou de validation refusée. Le manager reçoit uniquement les magasins et le matériel permis par l'API.

## Vérifications

```powershell
npm run build
# Installer Chromium pour Playwright une seule fois si nécessaire.
npx playwright install chromium
npm run test:e2e
```

Les tests Playwright lancent Vite sur le port 4174 et simulent les réponses de l'API : ils ne modifient pas la base. Ils couvrent connexion, rôles, session, création de comptes, tableaux de bord, recherche et pagination, création/modification des magasins et du matériel, disponibilité, erreurs et permissions. Les captures mobile/desktop sont enregistrées dans `test-results/`, ignoré par Git.

Pour utiliser un Chromium déjà installé, définir `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` avant les tests.
