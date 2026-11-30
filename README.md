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
