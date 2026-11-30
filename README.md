# ToolShare — Docker

Le Compose racine lance trois services : le frontend React compile et servi par Nginx, l'API Express et MongoDB en replica set. Deux images applicatives sont construites : `toolshare-frontend:latest` et `toolshare-backend:latest`. MongoDB utilise l'image officielle et un volume persistant.

## Lancer

Prerequis : Docker avec les conteneurs Linux et Docker Compose 2.20 ou plus recent.

Le fichier `Backend/.env` doit exister et contenir `JWT_SECRET`. Il est deja configure localement ; pour une nouvelle installation, copier `Backend/.env.example` vers `Backend/.env` et renseigner un secret prive. Aucun fichier `.env` n'est copie dans les images.

Depuis ce dossier :

```powershell
docker compose up --build -d --wait
docker compose ps
```

- Frontend : http://localhost:5173
- API via le frontend : http://localhost:5173/api/installation/status
- Sante du backend : http://localhost:3000/health

Nginx transmet `/api/*` au backend sur le reseau Docker. Le navigateur utilise `/api`, ce qui conserve la meme origine. Les routes React, par exemple `/dashboard`, fonctionnent aussi apres actualisation. Le backend utilise `mongo:27017` sur le reseau Docker ; l'URI locale de `Backend/.env` est remplacee par l'URI interne dans Compose.

## Voir les donnees dans MongoDB Compass

Le MongoDB de Docker et un MongoDB installe sur Windows sont deux serveurs distincts. L'application Docker enregistre ses donnees dans le volume `toolshare_mongo_data`, pas dans le serveur Windows sur le port 27017.

Dans Compass, creer une connexion avec :

```text
mongodb://127.0.0.1:27018/toolshare?replicaSet=rs0&directConnection=true
```

Ouvrir la base `toolshare`, puis les collections `utilisateurs`, `magasins`, `materiels`, `reservations` ou `mouvements`. Le modele `Utilisateur` utilise la collection `utilisateurs`, pas `users`.

Le port 27018 est publie uniquement sur l'interface locale de la machine pour eviter le conflit avec un MongoDB Windows sur 27017. `directConnection=true` permet au client local d'utiliser le replica set dont le nom de membre interne est `mongo:27017`. Ne pas remplacer l'URI du backend Docker par `localhost:27018` : ce port sert aux outils sur la machine hote.

Le Compose attend MongoDB et le backend en bonne sante avant de lancer le frontend. La commande depuis `Backend/` fonctionne egalement : son Compose inclut celui de la racine.

```powershell
# Logs
docker compose logs -f backend frontend

# Reconstruire apres modification du code
docker compose up --build -d --wait

# Arreter en conservant les donnees MongoDB
docker compose down
```

Si un port est deja occupe, le changer avant le lancement :

```powershell
$env:FRONTEND_PORT = '8080'
$env:BACKEND_PORT = '3001'
$env:MONGO_PORT = '27019'
docker compose up --build -d --wait
```

Le frontend continue a joindre l'API via `/api`, quel que soit son port public. `Backend/.env` configure les secrets du backend a l'execution. `Frontend/.env` configure Vite pour le developpement local ; l'image Docker utilise l'argument de build public `VITE_API_URL=/api`.

## Developpement sans Docker

Avec MongoDB local en replica set et `Backend/.env` configure : lancer `npm run dev` dans `Backend/`, puis `npm run dev` dans `Frontend/`. Le proxy Vite transmet `/api` au backend local sur le port 3000.

Les contrats des endpoints et les tests backend sont documentes dans [Backend/README.md](Backend/README.md).

References : [Compose include](https://docs.docker.com/reference/compose-file/include/) et [variables Vite au build](https://vite.dev/guide/env-and-mode).

## CI/CD GitHub Actions et Render

Le workflow [ci.yaml](.github/workflows/ci.yaml) utilise Node.js 24 et execute
`npm ci`, le lint, les 25 tests navigateur Playwright et le build du frontend.
Il se lance sur les push et pull requests vers `main`, ainsi que manuellement
depuis l'onglet Actions. Les rapports Playwright sont conserves pendant 7 jours.
Les tests simulent l'API : aucun backend ni MongoDB n'est necessaire dans la CI.

Render lit directement les resultats GitHub Actions et deploie automatiquement
`main` quand tous les checks du commit passent (`autoDeployTrigger: checksPass`).
Un push sur `main`, y compris apres la fusion d'une pull request, lance donc la CI
puis le deploiement. Une pull request vers `main` lance les checks sans modifier
le site en production. Aucun deploy hook ni secret GitHub Render n'est requis.

### Configuration initiale

1. Pousser ces fichiers sur GitHub. Dans Render, creer un **Blueprint** depuis
   ce depot pour utiliser [render.yaml](render.yaml). Il configure un **Static
   Site**, le dossier `Frontend`, la sortie `dist` et le fallback React Router.
   Connecter le compte GitHub a Render et autoriser l'acces au depot : le mode
   auto-deploy necessite cette connexion GitHub, pas seulement une URL de depot
   public. Pour un Static Site existant, appliquer les memes parametres, choisir
   la branche **main** et regler **Auto-Deploy > After CI Checks Pass**.
2. Renseigner `VITE_API_URL` dans Render avec l'URL HTTPS publique de l'API,
   par exemple `https://votre-api.onrender.com/api`. Cette valeur est publique
   et integree au JavaScript pendant le build. Ne pas y placer de secret.
   Le chemin `/api` utilise en local ne joint pas le backend sur un Static Site.
3. Le backend est un depot et un service separes. Sur ce service, ajouter
   l'origine HTTPS du frontend dans `CORS_ORIGINS` (origines separees par des
   virgules, sans chemin ni slash final). Configurer aussi sa connexion MongoDB
   et ses secrets sur le service backend.
4. Pousser un commit sur `main` ou fusionner une pull request vers `main`.
   GitHub Actions execute les verifications ; Render attend leur succes avant
   de reconstruire et deployer le frontend. Un check en echec bloque le
   deploiement automatique.

Les checks sont visibles dans GitHub Actions. Le build et le deploiement sont
visibles dans le tableau de bord Render. Render reconstruit le frontend avec ses
propres variables ; le succes de la CI ne garantit pas celui du build Render.

Documentation : [Deploiement apres la CI](https://render.com/docs/deploys#integrating-with-ci),
[Blueprints](https://render.com/docs/blueprint-spec).
