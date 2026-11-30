# ToolShare — Docker

Ce monorepo contient `Frontend/` (React/Vite) et `Backend/` (Express, ES Modules).
Sur Render, le `dockerfile` racine construit **une seule image** : Express sert
le frontend compile sur `/`, les pages React apres actualisation et l'API sous
`/api`. MongoDB Atlas est configure uniquement avec les variables Render.

Pour le developpement local, le Compose conserve trois services : React/Nginx,
Express et MongoDB en replica set. Son volume MongoDB existant est conserve.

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

Le Compose attend MongoDB et le backend en bonne sante avant de lancer le frontend.
Pour cette plateforme complete, executer les commandes depuis la racine du
monorepo. Le Compose de `Backend/` sert a lancer uniquement l'API et MongoDB.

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

Le workflow [ci.yaml](.github/workflows/ci.yaml) utilise Node.js 24 sur les push
et pull requests vers `main`, ainsi que manuellement. Il execute trois jobs :

1. Frontend : installation verrouillee, lint, 25 tests Playwright et build Vite.
   Les rapports navigateur sont conserves pendant 7 jours.
2. Backend : syntaxe, validation du Compose local et tous les tests avec un
   MongoDB 7 replica set temporaire. Les tests verifient aussi le service des
   pages React et la conservation des erreurs JSON de l'API.
3. Docker : build du `dockerfile` racine puis lancement de l'image avec une
   base temporaire. Le smoke test controle `/health`, le HTML, les vrais
   fichiers JS/CSS, le rechargement des pages React et les routes API.

Ces bases de test sont isolees. La CI ne se connecte pas a MongoDB Atlas et ne
recoit aucun identifiant de production. Les workflows situes dans
`Backend/.github/` sont des fichiers historiques : GitHub execute uniquement
le workflow de `.github/workflows/` a la racine de ce monorepo.

### Configuration du service Render existant

Conserver **un seul Web Service** avec ces parametres, aussi definis dans
[render.yaml](render.yaml) :

| Parametre | Valeur |
| --- | --- |
| Repository | `abdessamadelouarrag/ToolShare-FrontEnd` via le compte GitHub connecte |
| Branch | `main` |
| Runtime | Docker |
| Root Directory | Vide (racine du depot) |
| Dockerfile Path | `./dockerfile` (minuscules) |
| Docker Build Context | `.` |
| Docker Command | Vide, pour utiliser le `CMD` de l'image |
| Region / Instance | Virginia / Free |
| Health Check Path | `/health` |
| Auto-Deploy | After CI Checks Pass |

Appliquer ces parametres au service deja associe a
`https://toolshare-frontend-hf7l.onrender.com`. Aucun deuxieme service ni Static
Site n'est necessaire. Si un Blueprint est utilise, synchroniser le fichier
racine ; le fichier `Backend/render.yaml` correspond a l'ancien deploiement
API seule et ne doit pas etre utilise pour cette application complete.

### Variables Render

| Variable | Usage |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | `10000`, utilise aussi par le health check |
| `MONGO_URI` | Connexion MongoDB Atlas privee, avec la base ToolShare ; renseigner uniquement dans Render |
| `JWT_SECRET` | Secret prive stable ; le Blueprint genere une valeur si elle n'existe pas deja |
| `CORS_ORIGINS` | Facultatif pour cette URL unique ; seulement si un autre client/origine doit appeler l'API |

Le frontend utilise `/api` sur la meme origine : aucune URL localhost ni URL
d'un second service n'est requise en production. Le Dockerfile impose
`VITE_API_URL=/api` pendant la compilation. Une variable Render
`VITE_API_URL` n'est pas necessaire. Ne pas utiliser `mongo:27017` ni localhost
dans `MONGO_URI` sur Render ; ces adresses restent reservees au local.

Conserver la connexion Atlas existante et ses autorisations reseau pour les IP
sortantes du service. Ne jamais placer ses identifiants dans Git ou dans un
build argument. Les `.env`, dependances locales et rapports de test sont exclus
du contexte Docker par `.dockerignore`. Le code backend copie dans
l'image est limite a `server.js` et `src/`, avec les dependances de production ; le frontend
compile est copie depuis `Frontend/dist` vers `/app/backend/public`.

### Verification et publication apres revue

La cause de l'ecran JSON etait l'ordre des middlewares dans `Backend/server.js` :
le handler 404 repondait avant `express.static` et le fallback React. Les imports
ESM sont deja compatibles avec `type: module`; les chemins de fichiers utilisent
`fileURLToPath(import.meta.url)` et aucun `require` ni `__dirname` CommonJS.

Verifications locales executees sur ce correctif : 39 tests backend reussis
avec un replica set isole, 25 tests navigateur reussis, lint et build frontend
reussis, build Docker racine reussi. Le conteneur complet a servi les pages et
assets ; installation, connexion, creation/lecture/modification de magasins,
creation de materiel, reservation et annulation ont reussi sur sa base jetable.
Une connexion navigateur reelle a ensuite ouvert l'espace administrateur.

Observations restantes : le lint signale trois warnings React deja presents
dans `DataStates.jsx` et `Register.jsx`. L'audit npm des dependances backend de
production signale deux packages avec des vulnerabilites de severite haute
(`body-parser` et `mongoose`). Les versions de dependances n'ont pas ete modifiees
dans ce correctif de routage et de deploiement.

Le `/health` public a repondu 200 avec `database: connected` avant deploiement du
correctif. Aucun CRUD de production n'a ete effectue et aucune donnee existante
n'a ete supprimee. Ces tests locaux ne remplacent pas la verification du futur
deploiement Render apres publication.

Pour reproduire les tests :

```powershell
npm --prefix Frontend run lint
npm --prefix Frontend run build
$env:MONGOD_BINARY = 'C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe'
npm --prefix Backend run test:integration
$env:PLAYWRIGHT_PORT = '42873' # Facultatif si le port par defaut 4174 est occupe
npm --prefix Frontend run test:e2e
docker build --file dockerfile --tag toolshare-review:local .
```

Pour verifier et publier ce correctif apres revue :

```powershell
git diff --check
git diff
git switch -c fix/render-single-service
git add -- .dockerignore .gitignore dockerfile render.yaml README.md .github/workflows/ci.yaml .github/scripts/start-mongo.sh .github/scripts/smoke-app.mjs Backend/server.js Backend/test/frontend.test.js Frontend/playwright.config.js
git commit -m "TF-37 Serve React and API in one Render Docker service #Done"
git push -u origin fix/render-single-service
```

Ouvrir une pull request vers `main`, attendre les trois jobs CI puis fusionner.
Render attend leurs resultats avant de deployer automatiquement `main`.
Apres le deploy, verifier `/`, `/login`, `/api/installation/status` et `/health`
sur la meme URL. Ne pas reinitialiser la base Atlas deja utilisee.

Documentation : [Deploiement apres la CI](https://render.com/docs/deploys#integrating-with-ci),
[Docker sur Render](https://render.com/docs/docker),
[Blueprints](https://render.com/docs/blueprint-spec).
