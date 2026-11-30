import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from 'node:fs'
import { dirname, join, resolve, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const output = join(root, 'docs')
mkdirSync(output, { recursive: true })
const pages = []

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const c = value => `<code>${escape(value)}</code>`
const p = value => `<p>${value}</p>`
const h = value => `<h3>${value}</h3>`
const ul = items => `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>`
const ol = items => `<ol>${items.map(item => `<li>${item}</li>`).join('')}</ol>`
const note = (title, value) => `<aside><strong>${title}</strong><p>${value}</p></aside>`
const table = (headers, rows) => `<table><thead><tr>${headers.map(item => `<th>${item}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(item => `<td>${item}</td>`).join('')}</tr>`).join('')}</tbody></table>`
const code = (text, label = 'Exemple pédagogique — syntaxe simplifiée') => `<figure class="code-block"><figcaption>${escape(label)}</figcaption><pre>${escape(text.trim())}</pre></figure>`
const flow = items => `<div class="flow">${items.map((item, index) => `<div><small>${index + 1}</small>${item}</div>`).join('')}</div>`
const add = (title, body, group = 'Comprendre le projet') => pages.push({ title, body, group })

function source(file, start, end) {
  if (file.includes('.env')) throw new Error('Environment files cannot be embedded in the guide')
  const text = readFileSync(join(root, file), 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n')
  const from = text.indexOf(start)
  if (from < 0) throw new Error(`Source marker missing: ${file}: ${start}`)
  const to = end ? text.indexOf(end, from + start.length) : text.length
  if (to < 0) throw new Error(`End marker missing: ${file}: ${end}`)
  const excerpt = text.slice(from, to).trim()
  const line = text.slice(0, from).split('\n').length
  return code(excerpt, `${file} · à partir de la ligne ${line} · extrait réel`)
}

function shot(fragment, caption) {
  const directory = join(root, 'Frontend', 'test-results')
  if (!existsSync(directory)) return ''
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const candidate = join(directory, entry.name, fragment)
    if (existsSync(candidate)) {
      return `<figure class="screenshot"><img src="data:image/png;base64,${readFileSync(candidate).toString('base64')}" alt="${escape(caption)}"><figcaption>${caption}</figcaption></figure>`
    }
  }
  return ''
}

add('ToolShare : chrah l-projet, étape par étape',
  `<div class="cover-mark">ts</div><p class="cover-subtitle">Guide complet b Darija latiniya + termes techniques en français</p>` +
  p('Had document kaychrah chno kan f projet, chno tzad, kifach lcode kaykhdem, w fin khassek tmchi ila bghiti tbeddel chi fonctionnalité.') +
  p('Niveau : débutant React. L’objectif howa tfhem l’enchaînement dyal l’application, machi ghir t7fed les noms dyal les fichiers.') +
  `<div class="cover-tags"><span>React</span><span>Context</span><span>Axios</span><span>React Query</span><span>Express</span><span>MongoDB</span><span>Docker</span></div>` +
  note('Version dyal had guide', 'État du code consulté le <strong>24 novembre 2026</strong>. L’explication katbni 3la les fichiers actuels. Les mots de passe, JWT et secrets de configuration ma kaynach f had PDF.') +
  h('Kifach t9rah ?') +
  ol(['Bda b vue générale w les rôles.', '9ra les bases React avant les formulaires.', '7ell fichier li mذكور b chemin dyalo, w tbe3 l’exemple.', 'F l’akhir, chof les tests, commandes et les étapes li mazal khasin.'])
    .replace('mذكور', 'mektoub'), 'Guide de lecture')

add('Sommaire', '<div id="contents-placeholder"></div>', 'Guide de lecture')

add('Chno drna exactement ?',
  p('F l’audit louwel, dossier li t3ta lina kan fih backend Express, authentification, profil, installation et modèles MongoDB. Routes métier dyal magasins, matériel w réservations ma kanouch kamlin. Men be3d, travail torganisa f jوج dossiers : <strong>Backend/</strong> et <strong>Frontend/</strong>.').replace('jوج', 'jouj') +
  table(['Partie', 'Chno kayn daba'], [
    ['Backend complété', 'Endpoints magasins, matériel, réservations, mouvements de sortie/retour, utilisateurs, affectation des managers et dashboard.'],
    ['Frontend créé / complété', 'Connexion, création de compte autorisée, setup initial, session, rôles, navigation, dashboard, magasins et catalogue matériel.'],
    ['Code simplifié', 'Liste, détail et formulaire séparés. Fonctions API nommées. Conditions explicites. Composants réutilisés quand kayn vrai besoin.'],
    ['Docker', 'Deux images applicatives, Nginx, proxy /api, MongoDB en replica set et volume persistant.'],
    ['Vérifications effectuées', '25 tests navigateur frontend réussis lors de la dernière validation ; 32 tests backend avec MongoDB temporaire lors de la validation précédente.'],
  ]) +
  note('Chno ma khasnach nkheltou', 'Backend dyal réservation/remise/retour واجد, mais l’interface complète bach client ycréé réservation ou manager ysajjel remise/retour <strong>mazal ma tzedatch</strong>. Page disponibilité بوحدها ma katcrééch réservation.').replace('واجد', 'wajed').replace('بوحدها', 'bo7dha') +
  p('Ce document explique l’existant et signale les manques. Ma kaygolch belli tous les critères du Sprint 3 déjà validés.'), 'Vue d’ensemble')

add('Les trois parties de l’application',
  flow(['Navigateur<br><strong>React</strong>', 'Requête HTTP<br><strong>Axios /api</strong>', 'Serveur<br><strong>Express</strong>', 'Données<br><strong>MongoDB</strong>']) +
  p('<strong>Frontend :</strong> howa li katcheof f navigateur : boutons, champs, listes, messages. React kaybni l’écran à partir des données et du state.') +
  p('<strong>Backend :</strong> kaytla9a les requêtes, kayvérifi token/role/champs, kay9ra ou ykteb f base, w kayrje3 JSON. Howa li kay7kem f les autorisations et règles métier.') +
  p('<strong>Base :</strong> MongoDB kat7fed utilisateurs, magasins, matériel, réservations et historique. React ma kayconnectach directement l MongoDB.') +
  code(`ToolShare-FrontEnd/
  Frontend/
    src/pages/        # écrans
    src/components/   # morceaux réutilisés
    src/contexts/     # session partagée
    src/services/     # Axios et appels API
  Backend/
    server.js         # démarrage et branchement des routes
    src/routes/       # URL + méthode HTTP
    src/controllers/  # traitement des requêtes
    src/models/       # schémas MongoDB
  docker-compose.yaml`, 'Structure actuelle — dossiers principaux') +
  note('Exemple concret', 'Klikiti “Enregistrer magasin” → React rassemble les champs → Axios envoie POST /api/magasins → Express vérifie ADMIN → MongoDB enregistre → JSON 201 → React affiche le succès.'), 'Vue d’ensemble')

add('Rôles : chkoun y9der idir chno ?',
  table(['Rôle dans le code', 'Espace', 'Permissions principales'], [
    [c('ADMIN'), '/admin', 'Vue globale, magasins, matériel, création clients/managers, utilisateurs et affectation de managers côté backend.'],
    [c('GESTIONNAIRE'), '/manager', 'Son magasin, son matériel, réservations de son magasin, remise/retour côté backend ; création de comptes clients.'],
    [c('UTILISATEUR'), '/client', 'Catalogue actif, ses propres réservations. Dans l’UI actuelle : consultation, disponibilité et dernières réservations.'],
  ]) +
  p('“Client” f l’interface howa <strong>UTILISATEUR</strong> f l’API. “Manager” howa <strong>GESTIONNAIRE</strong>. Had mapping khas yb9a cohérent bach guards et backend ytfahmou.') +
  h('3lach /register kayrje3 l login ?') +
  ol(['Route /register katdouz men RequireAuth.', 'Ila ma kaynach session valide, katmchi /login.', 'Ila connecté Client, katmchi /forbidden.', 'Ila connecté Admin ou Manager, formulaire kayt7ell.']) +
  note('Règle dyal brief', 'Ma kaynach inscription publique. Les comptes kaycrééhom les personnes autorisées. Ma zednach bouton inscription publique bach ma nkessrouch had règle.') +
  p('L’admin local li tcréa sur demande kan ajout de maintenance dans ta base locale. Hadchi ma bdelch l’API bach twelli katcréé des admins publiquement.'), 'Vue d’ensemble')

add('Bases React : composant, props et JSX',
  p('Un composant howa fonction JavaScript katrje3 JSX. JSX kaychbeh HTML, mais kaykoun dakhel JavaScript. React kayrenderi had JSX f navigateur.') +
  source('Frontend/src/components/EquipmentCard.jsx', 'export function EquipmentCard', '      <p className="equipment-reference">') +
  table(['Écriture', 'Chno kat3ni'], [
    [c('function EquipmentCard({ equipment })'), 'Composant kaytla9a objet equipment men parent. Had donnée katsmma prop.'],
    [c('{equipment.nom}'), 'Afficher valeur JavaScript dakhel JSX. Texte utilisateur kayt3red comme texte.'],
    [c('className="catalogue-card"'), 'Nفس idée dyal class HTML, smitha className f JSX. CSS kayحدد الشكل.'],
    [c('<Link to="...">'), 'Navigation interne avec React Router. Ma kat3awedch charger toute la page.'],
  ]).replace('Nفس', 'Nefs').replace('kayحدد الشكل', 'kay7edded chkel') +
  h('Liste et key') +
  code(`equipmentList.map(equipment => (
  <EquipmentCard key={equipment._id} equipment={equipment} />
))`) +
  p(c('map') + ' kat7awwel chaque objet f liste l composant. ' + c('key') + ' khas tkoun stable et unique : _id dyal base, machi nombre aléatoire. Props katkoun direction parent → enfant.'), 'Bases React')

add('useState : chno kaytbedel f l’écran',
  p(c('useState') + ' kay7fed valeur locale au composant. Ila 3eyyetna l setter, React kay3awed yrenderi l’interface b valeur jdida.') +
  code(`const [email, setEmail] = useState('')

<input
  value={email}
  onChange={event => setEmail(event.target.value)}
/>`, 'Exemple pédagogique basé sur Login.jsx') +
  ol([c('email') + ' hiya valeur actuelle dyal champ.', c('setEmail') + ' hiya fonction bach nbeddlou had valeur.', c('event.target.value') + ' howa texte li kteb utilisateur.', c('value={email}') + ' katkhlli React howa source dyal valeur : formulaire contrôlé.']) +
  h('Formulaire fih plusieurs champs') +
  source('Frontend/src/pages/MagasinForm.jsx', '  function change(event)', '  function submit(event)') +
  p(c('...form') + ' katcopi les champs déjà kaynin. ' + c('[event.target.name]') + ' kayختار champ à modifier : nom, site ou adresse. Ma khasnach ndiro ' + c('form.nom = ...') + ' directement, 7it React khaso setter bach y3ref belli state tbeddel.').replace('kayختار', 'kaykhtar') +
  note('Checkbox', 'Text input kayستعمل value. Checkbox katssta3mel checked et event.target.checked, li kayrje3 true ou false.').replace('kayستعمل', 'kaysta3mel'), 'Bases React')

add('useEffect, useContext et Hooks',
  table(['Hook / mécanisme', 'Fin kayn', '3lach'], [
    [c('useState'), 'Login, Register, formulaires, Availability', 'Champs, messages et états locaux.'],
    [c('useEffect'), 'AuthProvider, Login, Register, SearchBox', 'Restauration de session, écoute d’événement, chargement initial et synchronisation.'],
    [c('useContext') + ' via useAuth', 'AuthContext et pages protégées', 'Lire la session sans passer user à travers tous les composants.'],
    [c('useQuery') + ' / ' + c('useMutation'), 'Pages catalogue, formulaires et dashboard', 'Gérer les données distantes, requêtes, erreurs et invalidation.'],
  ]) +
  source('Frontend/src/contexts/AuthProvider.jsx', '  useEffect(() => {', '  useEffect(() => {\n    if (!sessionStorage') +
  p('Had effect kaytsajjel event “session expirée”. Le return kayn9i listener ila composant t7yed. Sans cleanup, surtout f développement avec StrictMode, t9der tjme3 listeners ou tkhelli requête qadima tkhdem.') +
  p(c('AbortController') + ' li f chargement dyal profil kaywa9ef requête ila composant t7yed. React Query kay3tina aussi signal bach Axios yقدر ycancel requête.').replace('yقدر', 'y9der') +
  note('useMemo et Redux', 'Ma zednach useMemo artificiel, w ma zednach Redux. Context kafi l’auth, React Query l’API. Ila kayn calcul coûteux réellement, sa3a n9derou nzidou useMemo. L’option Redux ma hiyach obligatoire.'), 'Bases React')

add('Démarrage : main.jsx → App.jsx → page',
  source('Frontend/src/main.jsx', 'createRoot(document', undefined) +
  ol([c('createRoot') + ' kayrbet React b div id=root f index.html.', c('StrictMode') + ' kay3awen nكتاشفو problèmes f développement ; ma kay3nich doubles enregistrements métier obligatoires.', c('QueryClientProvider') + ' kay3ti accès l cache React Query l’application.', c('App') + ' kaydéclare BrowserRouter, AuthProvider et routes.']).replace('nكتاشفو', 'nktachfou') +
  h('Fin katmchi première page ?') +
  p(c('pages/home.jsx') + ' kaychof loading/user. Ila session mazal katsseverifi, message. Ila user ma kaynach, /login. Ila connecté, roleHome kaymchi /admin, /manager ou /client.') +
  h('Nested routes') +
  p(c('AppLayout') + ' howa layout dyal l’espace connecté. ' + c('Outlet') + ' kayعرض page li sélectionna Router dakhel had layout. Header/navigation ma kayt3awdouch f chaque page.').replace('kayعرض', 'kay3red') +
  note('Séparation des écrans', 'AuthLayout l connexion et formulaires de comptes. AppLayout l dashboard, magasins et matériel. Guards kayb9aw responsables 3la accès, maشي CSS.').replace('maشي', 'machi'), 'Frontend : navigation')

add('AuthContext et AuthProvider : session partagée',
  p('Ila chaque page 7fedat user بوحدها, ghadi nلقاو pages kaygoulou connecté w pages okhrin non. Context kay3ti source wa7da l user courant.').replace('بوحدها', 'bo7dha').replace('nلقاو', 'nel9aw') +
  source('Frontend/src/contexts/AuthContext.js', 'export const AuthContext', 'export const roleHome') +
  table(['Valeur exposée', 'Chno katdir'], [
    [c('user'), 'Objet utilisateur courant : nom, prénom, email, rôle, magasinId si manager.'],
    [c('loading'), 'Indique si la vérification initiale de session est en cours.'],
    [c('login(email, motDePasse)'), 'Appelle le backend, conserve token dans sessionStorage et met user à jour.'],
    [c('logout()'), 'Demande déconnexion au serveur, vide token/user/cache local.'],
    [c('sessionMessage'), 'Message utile après expiration ou échec de restauration.'],
  ]) +
  source('Frontend/src/contexts/AuthProvider.jsx', '  async function login(', '  async function logout(') +
  p('Le provider ne conserve pas le mot de passe dans le stockage navigateur. L’utilisateur est conservé en mémoire React ; le token dans sessionStorage. Au refresh, le backend revérifie le token via /profile/infos.'), 'Frontend : authentification')

add('Connexion : le trajet complet',
  flow(['Formulaire<br>Login.jsx', 'login()<br>AuthProvider', 'POST /api/auth/login', 'bcrypt + JWT', 'Session +<br>redirection']) +
  source('Frontend/src/pages/Login.jsx', '  async function submit(event)', '  return (') +
  ol([c('preventDefault()') + ' kay7بس rechargement HTML dyal formulaire.', 'On efface l’ancien message d’erreur, puis on vérifie les valeurs minimales.', c('pending=true') + ' kaydésactive les champs et affiche “Connexion en cours…”.', 'Le backend cherche l’email normalisé, vérifie actif et compare le mot de passe avec bcrypt.', 'Si succès : réponse { token, user, message }. Le provider met la session à jour.', 'loginDestination choisit seulement une route interne connue, selon le rôle et la page demandée.', 'Si erreur : message_error du serveur kayبان, formulaire kayb9a utilisable.']).replace('kay7بس', 'kay7bes').replace('kayبان', 'kayban') +
  note('Pas de succès inventé', 'On ne redirige pas avant le succès API. Un mauvais mot de passe donne 401, reste sur login et affiche le message du serveur.'), 'Frontend : authentification')

add('JWT, expiration et déconnexion',
  h('Chno howa JWT ?') +
  p('JWT howa token signé par backend. F had projet fih identifiant utilisateur ' + c('sub') + ' et ' + c('tokenVersion') + '. Kayexpire après une heure. Ma howach mot de passe, w signature ma kat3nich chiffrement dyal son contenu.') +
  source('Backend/src/controllers/authController.js', '        const token = jwt.sign', '        return res.status(200).json({token') +
  h('Vérification de chaque requête protégée') +
  ol(['verifyToken kay9ra Authorization: Bearer …', 'Kayvérifie signature, algorithme et expiration.', 'Kaycharge utilisateur men MongoDB : existe ? actif ?', 'Kaycompare tokenVersion li f JWT b li f base.', 'Ila kolchi valide : req.user = user, puis next().']) +
  h('Chno katdir logout ?') +
  p('Backend kayزيد tokenVersion. Tous les anciens tokens de ce compte ma kayb9awch compatibles. Frontend kaymse7 token, user et cache React Query. Ila réseau ta7, déconnexion locale katb9a possible, mais révocation serveur ma n9drouch nضمنوها f dak instant.').replace('kayزيد', 'kayzid').replace('nضمنوها', 'ndemnouha') +
  note('Refresh et 401', 'Au refresh, sessionStorage peut encore contenir le token. Le profil doit être revérifié. Un 401 sur requête protégée déclenche l’événement de session expirée. Un 401 du formulaire login affiche simplement un échec de connexion.'), 'Frontend : authentification')

add('Guards : pourquoi une page est autorisée ou refusée',
  source('Frontend/src/components/RouteGuards.jsx', 'export function RequireAuth', 'export function GuestOnly') +
  table(['Condition', 'Résultat'], [
    [c('loading === true'), 'Afficher vérification ; attendre avant de conclure que user absent.'],
    [c('!user'), 'Navigate vers /login avec la page demandée dans state.from.'],
    ['Rôle absent de roles', 'Navigate vers /forbidden.'],
    ['Session et rôle autorisés', 'Outlet affiche la page enfant.'],
  ]) +
  p(c('GuestOnly') + ' kaydir l’inverse pour /login et /setup : utilisateur déjà connecté kaymchi l’espace dyalo. ' + c('loginDestination') + ' kay7edded route de retour autorisée, bach ma نستعملوش redirection externe arbitraire.').replace('نستعملوش', 'nsta3mlouch') +
  note('Frontend et backend', 'Guard kayحسن navigation et masque l’interface interdite. Sécurité métier katb9a f backend. Un utilisateur y9der yktab URL ou yseft requête manuelle : serveur khaso yrefuse aussi.').replace('kayحسن', 'kay7essen') +
  p('Exemple : Client ouvre /magasins/nouveau → interdit par guard. Si malgré cela il appelle POST /api/magasins → refus 403 du backend. Jouj vérifications, kol wa7da 3andha rôle.'), 'Frontend : authentification')

add('Création de compte et première installation',
  table(['Écran', 'Endpoint', 'Qui / quand ?'], [
    ['/register', 'POST /api/auth/register', 'Admin ou manager connecté. Admin crée client/manager, manager crée client.'],
    ['/setup', 'POST /api/installation', 'Avant initialisation uniquement : crée le premier admin.'],
    ['Lien sur login', 'GET /api/installation/status', 'Lien setup visible seulement si installe=false.'],
  ]) +
  h('Validation dyal Register.jsx') +
  ul(['Nom et prénom non vides après trim ; email valide et normalisé en minuscules.', 'Mot de passe : au moins 8 caractères et au plus 72 octets, limite de bcrypt.', 'Confirmation du mot de passe identique ; ce champ reste côté frontend et n’est pas envoyé.', 'Si rôle manager choisi par admin : magasin actif obligatoire, chargé depuis l’API.', 'Pendant envoi, formulaire désactivé. Si erreur 409 email déjà utilisé, champs conservés.']) +
  h('Après création') +
  p('F /register, le compte du personnel reste connecté. Ma kanبدلوش la session b nouveau client. Un message confirme la création et formulaire se vide. F /setup, utilisateur kayrje3 login avec message de succès.').replace('kanبدلوش', 'kanbeddlouch') +
  h('Protection de l’installation') +
  p('Backend crée état Installation et admin dans la même transaction. Un document fixe “installation” et la vérification d’un admin existant empêchent de relancer l’installation. Répétition après initialisation → 409.') +
  note('Compte admin demandé dans la conversation', 'Un compte admin local a été créé par une opération de maintenance autorisée. Les identifiants ne sont pas recopiés dans ce document. Cela ne rend pas /register public.'), 'Frontend : authentification')

add('Axios : une seule instance pour joindre l’API',
  source('Frontend/src/services/api.js', 'const api = axios.create', 'api.interceptors.response.use(') +
  p(c('baseURL') + ' vaut /api si configuration absente. Donc ' + c("api.get('/magasins')") + ' correspond à /api/magasins. Timeout 15000 signifie 15 secondes maximum avant expiration côté Axios.') +
  p('L’interceptor de requête kayزيد token automatiquement. Chaque page ma khasهاch t3awed tkteb le même header. L’interceptor de réponse gère 401 des requêtes protégées, puis rejette l’erreur pour que la page puisse la traiter.').replace('kayزيد', 'kayzid').replace('khasهاch', 'khashach') +
  h('3lach response.data.data ?') +
  code(`// Réponse HTTP de l'API :
{ "data": { "_id": "...", "nom": "Magasin central" } }

// Axios place tout le JSON dans response.data :
const json = response.data
const magasin = json.data`) +
  p('Louwla ' + c('data') + ' dyal Axios, taniya champ li backend smmah data. Les services catalogueApi kayrje3ou directement objet détail, alors que les listes kayrje3ou { data, pagination }. Auth/profil gardent leur format historique { user }.') +
  note('apiError', 'Cette fonction lit message_error du serveur et donne un message utilisable en cas de réseau indisponible. Elle évite de montrer une stack technique à l’utilisateur.'), 'Frontend : données')

add('React Query : charger et mettre en cache',
  source('Frontend/src/pages/Magasins.jsx', '  const query = useQuery', '  return (') +
  table(['Option / état', 'Explication simple'], [
    [c('queryKey'), 'Étiquette unique du cache : ici magasins + list + filtres. Changer page/q change la clé et les données demandées.'],
    [c('queryFn'), 'Fonction qui contacte l’API. Elle renvoie une Promise.'],
    [c('signal'), 'Permet l’annulation d’une requête devenue inutile.'],
    [c('isPending'), 'Aucune donnée chargée pour cette query : afficher chargement.'],
    [c('isError'), 'La requête a échoué : afficher erreur et retry adapté.'],
    [c('isSuccess'), 'Données disponibles : afficher liste/détail.'],
  ]) +
  p('La configuration est dans ' + c('services/queryClient.js') + '. Les données restent considérées fraîches pendant 30 secondes. Cela ne veut pas dire suppression du cache au bout de 30 secondes. Une query périmée peut être rechargée selon son cycle de vie.') +
  p('Il existe au maximum une nouvelle tentative automatique pour les erreurs non exclues. Pas de retry automatique pour 400/401/403/404. Pour Availability, staleTime=0 permet de revérifier une disponibilité sensible au temps.') +
  note('State local ou données serveur ?', 'Texte tapé dans un champ → useState. Liste des magasins venant de l’API → React Query. Session partagée → Context. Had séparation katخلي kol outil 3ando responsabilité واضحة.').replace('katخلي', 'katkhlli').replace('واضحة', 'wad7a'), 'Frontend : données')

add('Formulaires : création, modification et mutation',
  source('Frontend/src/services/catalogueApi.js', 'export async function saveMagasin', 'export async function getMateriels') +
  ol(['L’utilisateur saisit les champs contrôlés par useState.', 'submit empêche le reload HTML, nettoie les textes avec trim et vérifie les champs.', 'mutation.mutate(body) déclenche la sauvegarde.', 'saveMagasin utilise POST si id absent, PATCH si id présent.', 'Si succès : invalidation des queries concernées, puis navigation vers détail avec message.', 'Si échec : erreur affichée et valeurs conservées pour correction.']) +
  code(`await Promise.all([
  cache.invalidateQueries({ queryKey: ['magasins'] }),
  cache.invalidateQueries({ queryKey: ['materiels'] }),
  cache.invalidateQueries({ queryKey: ['dashboard'] }),
])`, 'Extrait de MagasinForm.jsx — cache rafraîchi après succès') +
  p('Invalidation ma katmse7ch données MongoDB. Katgol l React Query : “had données tبدلو, recharge celles qui sont actives”. Sans had étape, t9der tcréé magasin et compteur yb9a ancien.').replace('tبدلو', 'tbeddlou') +
  note('Le formulaire prérempli', 'MagasinForm/MaterielForm attendent le détail avant de monter leur éditeur interne. Les valeurs initiales arrivent donc avant useState. Cela évite d’afficher des champs vides ou de réinitialiser la saisie à chaque refetch.'), 'Frontend : données')

add('Dashboard : une page courte, données réelles',
  p(c('pages/Dashboard.jsx') + ' kayقرأ user men Context, kayaffichi salutation et choisit contenu selon rôle. Ma fihch appels API mélangés avec tous les cas.').replace('kayقرأ', 'kay9ra') +
  table(['Composant', 'Source des données', 'Résultat'], [
    ['StaffOverview.jsx', 'GET /api/dashboard', 'Magasins, matériel, emprunts en cours, retours en retard, utilisateurs pour admin et réservations par statut.'],
    ['ClientReservations.jsx', 'GET /api/reservations?limit=5', 'Les cinq dernières réservations accessibles au client. Aucun appel au dashboard du personnel.'],
    ['Dashboard.jsx', 'Context user', 'Titre, rôle, choix du contenu et liens vers magasins/matériel.'],
  ]) +
  shot('dashboard-desktop.png', 'Capture des tests navigateur : les compteurs affichés ici sont des données simulées de test.') +
  note('Manager = scope magasin', 'Les nombres du manager viennent du backend filtré par magasinId. Le frontend ne télécharge pas des données globales pour les cacher ensuite. Un retard n’est pas une nouvelle valeur de statut : c’est un calcul sur un emprunt EN_COURS après dateFin.'), 'Frontend : pages')

add('Magasins : recherche et pagination',
  p(c('pages/Magasins.jsx') + ' affiche la liste. L’admin voit “Ajouter un magasin”. Les autres profils consultent ce que leur API autorise.') +
  source('Frontend/src/pages/Magasins.jsx', '  const filters = {', '  return (') +
  h('La recherche vit dans l’URL') +
  p('Exemple : ' + c('/magasins?q=Safi&page=2') + '. useSearchParams lit q et page. SearchBox conserve le texte tapé, puis applique la recherche au submit. Une nouvelle recherche retire page pour repartir au début.') +
  h('La pagination vient du serveur') +
  code(`{
  "data": [ { "_id": "...", "nom": "Magasin central" } ],
  "pagination": { "page": 1, "limit": 9,
                  "total": 19, "totalPages": 3 }
}`, 'Exemple de réponse paginée — données fictives') +
  p('Frontend demande 9 éléments par page. Backend calcule skip/limit et total. Pagination active ou désactive Précédent/Suivant. On ne charge pas forcément tous les documents pour faire juste slice dans le navigateur.') +
  note('États à lire', 'Avant réponse : Chargement. En cas de refus ou panne : message. Si data vide : aucun magasin trouvé. Si succès : cartes et nombre de résultats.'), 'Frontend : pages')

add('MagasinDetail et MagasinForm',
  h('Consulter un magasin') +
  ol([c('useParams()') + ' récupère id depuis /magasins/:id.', c('getMagasin(id)') + ' charge nom, site, adresse, actif.', 'Une deuxième query demande au maximum 6 matériels de ce magasin, uniquement après succès du détail.', 'Le lien “Voir tout le matériel” passe magasinId dans l’URL du catalogue.', 'Le lien modifier apparaît seulement pour ADMIN. Le serveur vérifie aussi le rôle.']) +
  h('Créer ou modifier') +
  source('Frontend/src/pages/MagasinForm.jsx', 'export function MagasinForm', 'function MagasinEditor') +
  p('Même page de formulaire pour deux opérations. /magasins/nouveau n’a pas d’id : champs vides. /magasins/:id/modifier a un id : query activée, puis champs préremplis. L’éditeur ne contient que les champs autorisés : nom, site, adresse, actif.') +
  note('Désactiver n’est pas supprimer', 'actif=false conserve le document et l’historique. Le magasin devient invisible dans les consultations actives des clients. L’admin peut encore le voir. Le code actuel ne fait pas de suppression définitive de magasins.'), 'Frontend : pages')

add('Matériel : liste, filtres et cartes',
  p(c('pages/Materiels.jsx') + ' katjme3 filtre de recherche, magasin, disponibilité et page. Les valeurs kaymchiw l’API, w kaydkhlou f queryKey bach chaque résultat ykoun lié aux bons filtres.') +
  table(['Filtre / état', 'Sens exact'], [
    ['q', 'Recherche textuelle sur nom, référence, catégorie et description côté backend.'],
    ['magasinId', 'Limiter à un magasin. Manager ne peut pas contourner son affectation.'],
    ['disponible=true/false', 'État opérationnel du matériel. Ce filtre ne vérifie pas encore un créneau de dates.'],
    ['categorie', 'Paramètre de catégorie pris en charge dans l’URL/API ; aucun sélecteur de catégorie dédié dans l’écran actuel.'],
    ['page / limit=9', 'Pagination côté serveur. Changer un filtre repart à la première page.'],
  ]) +
  h('EquipmentCard et EquipmentStatus') +
  p('La carte est réutilisée dans le catalogue et dans le détail magasin. Elle reçoit equipment comme prop et affiche catégorie, nom, référence, magasin et statut. Le statut est “Désactivé”, “Disponible” ou “Indisponible” selon actif/disponible.') +
  h('Liste de choix des magasins') +
  p(c('getActiveStores') + ' charge les pages de magasins par paquets de 100, puis garde les actifs pour les formulaires et filtres. Ce n’est pas le chargement de tous les matériels. Le backend scope déjà la liste pour le manager.') +
  note('Permissions UI', 'Admin et manager voient Ajouter/Modifier matériel. Client consulte seulement. Un accès direct à une URL d’édition est aussi protégé par les guards.'), 'Frontend : pages')

add('MaterielForm et MaterielDetail',
  table(['Champ', 'Usage / validation'], [
    ['nom / reference / categorie', 'Obligatoires, textes nettoyés. La référence est unique en base.'],
    ['description', 'Facultative, maximum 2000 caractères dans le formulaire et son contrôleur.'],
    ['magasinId', 'Obligatoire à la création, choisi dans les magasins actifs autorisés.'],
    ['actif', 'Contrôle si le matériel reste dans le catalogue actif.'],
    ['disponible', 'Indique si le matériel est en état d’être proposé à la réservation.'],
  ]) +
  source('Frontend/src/pages/MaterielForm.jsx', '    const body = {', '  if (!id && !stores.isSuccess)') +
  p('L’objet body contient les seuls champs envoyés. F modification, magasinId ma kaytseftch : le backend n’autorise pas de déplacer le matériel entre magasins par cette route.') +
  p('Le détail affiche référence, catégorie, description et lien vers le magasin. La vérification de disponibilité est dans un composant séparé, Availability, bach page détail tb9a lisible.') +
  note('Conflit sur matériel réservé', 'Si on essaie de désactiver ou rendre indisponible manuellement un matériel ayant des réservations CONFIRMEE/EN_COURS, le backend refuse avec 409. L’interface montre le message et conserve les choix du formulaire.'), 'Frontend : pages')

add('Disponibilité : dates et durées',
  p('Availability.jsx vérifie un créneau. Had composant <strong>ma kaycrééch réservation</strong>. Kayseft GET avec dateDebut et dureeHeures, w kayaffichi réponse.') +
  source('Frontend/src/components/Availability.jsx', '    const nextPeriod = {', '  if (!equipment.actif') +
  ol(['Date/heure sont saisies avec datetime-local, dans l’heure du navigateur.', 'new Date(start).toISOString() transforme en instant ISO avec fuseau explicite UTC Z.', 'La durée doit être un nombre fini strictement positif ; les heures fractionnaires sont possibles.', 'period reste null tant que le formulaire n’est pas soumis : enabled empêche les requêtes inutiles.', 'Changer une date ou durée remet period à null, donc retire l’ancien résultat.', 'Soumettre de nouveau la même période relance refetch pour revérifier.']) +
  note('Deux disponibilités différentes', 'disponible=true dans Materiel ne garantit pas qu’un créneau soit libre. Une réservation active peut le bloquer. Inversement, un matériel endommagé n’est pas proposé même si le créneau n’a aucune réservation.') +
  p('Une réponse disponible aujourd’hui peut changer avant confirmation. Le futur formulaire de réservation devra gérer le 409 même après une vérification positive.'), 'Frontend : pages')

add('MongoDB et Mongoose : les six modèles',
  table(['Modèle', 'Données principales', 'Relation / rôle'], [
    ['Utilisateur', 'nom, prenom, email, motDePasseHash, role, actif, tokenVersion, magasinId', 'Session, permissions, compte affecté à un magasin si manager.'],
    ['Magasin', 'nom, site, adresse, actif', 'Un magasin contient du matériel.'],
    ['Materiel', 'reference, nom, categorie, description, actif, disponible, magasinId, reservationVersion', 'Équipement physique identifié, appartenant à un magasin.'],
    ['Reservation', 'utilisateurId, materielId, magasinId, dateDebut, dureeHeures, dateFin, statut', 'Réservation et dates réelles de sortie/retour.'],
    ['Mouvement', 'reservationId, magasinId, type, effectuePar, date, etat, commentaire', 'Historique des sorties et retours.'],
    ['Installation', '_id fixe installation, installe, installeLe', 'État de la première configuration de la plateforme.'],
  ]) +
  p('Mongoose décrit les champs, types, valeurs autorisées, validations et index. ' + c('ObjectId') + ' howa identifiant d’un document. ' + c('ref') + ' kay indique modèle associé, mais ne remplace pas les contrôles d’existence dans les contrôleurs.') +
  h('populate') +
  p('Dans la base, magasinId peut être un ObjectId. Avec populate, la réponse peut contenir { _id, nom, ... } à sa place. Le frontend peut alors afficher ' + c('equipment.magasinId.nom') + ' sans nouvelle requête pour chaque carte. Cela ne transforme pas le schéma stocké.') +
  note('Données sensibles et techniques', 'motDePasseHash et tokenVersion sont masqués dans les réponses utilisateur. reservationVersion est un compteur interne masqué dans le JSON du matériel. Les index sont initialisés au démarrage, notamment la référence et l’email uniques.'), 'Backend : données')

add('Express : du chemin HTTP au contrôleur',
  flow(['Requête JSON', 'verifyToken', 'allowRoles / scope', 'Contrôleur', 'Modèle + réponse']) +
  source('Backend/server.js', 'app.use("/api/auth"', 'async function startServer') +
  table(['Couche', 'Exemple concret'], [
    ['server.js', 'Associe /api/magasins à magasinRouter et impose verifyToken.'],
    ['routes/magasinRouter.js', 'Associe POST / à allowRoles(ADMIN), puis createMagasin.'],
    ['controllers/magasinController.js', 'Valide le corps, appelle Magasin.create et répond HTTP 201.'],
    ['models/Magasin.js', 'Décrit nom/site/adresse/actif et valide le document.'],
  ]) +
  p('Middlewares kayخدمو selon ordre. ' + c('next()') + ' kaypassi au traitement suivant. ' + c('res.json(...)') + ' kayrje3 réponse au client. Une erreur passe vers errorHandler ; une route inconnue renvoie JSON 404.').replace('kayخدمو', 'kaykhdmou') +
  note('Démarrage', 'startServer exige JWT_SECRET, attend la connexion MongoDB et les index, puis écoute sur 0.0.0.0:3000. Cette adresse d’écoute permet au service Docker de recevoir des connexions. /health vérifie la connexion MongoDB.'), 'Backend : API')

add('Les endpoints catalogue, profil et administration',
  p('Toutes les URL ci-dessous commencent par /api. Sauf login et installation initiale, ces opérations nécessitent une session valide.') +
  table(['Méthode + route', 'Utilisation'], [
    ['POST /auth/login', 'Email et motDePasse → token et user.'],
    ['POST /auth/logout', 'Invalider les tokens existants du compte.'],
    ['POST /auth/register', 'Créer client/manager selon le rôle du personnel.'],
    ['GET /profile/infos', 'Vérifier la session et lire le profil courant.'],
    ['PATCH /profile', 'Modifier nom/prenom/email du compte courant.'],
    ['PATCH /profile/password', 'Vérifier ancien mot de passe, hacher le nouveau, révoquer les tokens.'],
    ['GET /magasins ; GET /magasins/:id', 'Liste paginée et détail des magasins autorisés.'],
    ['POST /magasins ; PATCH /magasins/:id', 'Créer/modifier un magasin : ADMIN.'],
    ['GET /materiels ; GET /materiels/:id', 'Catalogue et détail, filtrés selon rôle et magasin.'],
    ['POST /materiels ; PATCH /materiels/:id', 'Créer/modifier : ADMIN ou manager du magasin.'],
    ['GET /materiels/:id/disponibilite', 'Vérifier dateDebut/dureeHeures, sans réserver.'],
    ['GET /dashboard', 'Compteurs admin globaux ou manager limités à son magasin.'],
    ['GET /utilisateurs ; GET /utilisateurs/:id', 'Liste et détail : ADMIN.'],
    ['POST /utilisateurs', 'Même création de compte que /auth/register.'],
    ['PATCH /utilisateurs/:id/magasin', 'Affecter un manager actif à un magasin actif : ADMIN.'],
  ]) +
  note('Avant de coder une page', 'Vérifie méthode HTTP, chemin, corps, format de réponse et rôles. Même nom de ressource ne veut pas dire même enveloppe JSON : auth/profil renvoient user, nouvelles routes métier renvoient data.'), 'Backend : API')

add('Validation, recherche et scopes côté serveur',
  h('utils/api.js') +
  table(['Fonction', 'Responsabilité'], [
    [c('fields'), 'Autorise seulement les champs attendus ; refuse un objet vide ou mal formé.'],
    [c('objectId'), 'Vérifie un identifiant MongoDB avant la requête.'],
    [c('text / boolean / enumValue'), 'Vérifie type, contenu, taille et valeurs métier.'],
    [c('period'), 'Date ISO avec fuseau, calendrier valide, date future, durée finie > 0 et dateFin calculée.'],
    [c('search'), 'Construit une recherche texte avec caractères regex échappés.'],
    [c('paginate'), 'Valide page/limit, applique sort/skip/limit et calcule total.'],
    [c('fail'), 'Lance une erreur métier avec statut HTTP et éventuellement code API.'],
  ]) +
  h('permissions.js') +
  source('Backend/src/middlewares/permissions.js', 'export function reservationScope', undefined) +
  p('Client → filtre utilisateurId courant. Manager → filtre magasinId affecté. Admin → pas de restriction de magasin. storeScope refuse explicitement de demander un autre magasin pour un manager.') +
  note('3lach ma n9blouch utilisateurId du client ?', 'Lors d’une nouvelle réservation, le backend impose req.user._id. Sinon un client pourrait envoyer l’identifiant d’une autre personne. Le frontend ne décide pas qui est propriétaire d’une réservation.'), 'Backend : sécurité')

add('Réservations : éviter un chevauchement',
  p('Had partie backend واجدة, même si son formulaire frontend complet mazal ma kaynach. Une réservation concerne un matériel, son magasin, un client, une date de début et une durée.').replace('واجدة', 'wajda') +
  source('Backend/src/services/reservationRules.js', '// Half-open intervals', undefined) +
  p('Deux périodes se chevauchent si début existant &lt; fin demandée <strong>et</strong> fin existante &gt; début demandé. Seuls les statuts CONFIRMEE et EN_COURS bloquent ce test.') +
  code(`Réservation A : [10:00 ------------ 12:00[
Demande B      :       [11:00 -------- 13:00[  => conflit
Demande C      :                      [12:00 --- 13:00[ => OK`, 'Exemple métier — heures illustratives') +
  h('Pourquoi une transaction ne suffit pas toujours ?') +
  p('Si deux demandes lisent au même instant “aucune réservation”, chacune pourrait créer son document. Le code fait donc une vraie écriture partagée sur le matériel : ' + c('$inc: { reservationVersion: 1 }') + ', dans la même transaction que la vérification et l’insertion.') +
  ol(['Écrire/incrémenter sur le document matériel partagé.', 'Vérifier matériel actif/disponible, magasin actif et appartenance du matériel.', 'Chercher un chevauchement dans la transaction.', 'Si conflit : 409 RESERVATION_CONFLICT, transaction annulée.', 'Sinon enregistrer Reservation puis confirmer. Une concurrence d’écriture provoque reprise sur un état à jour.']) +
  note('Résultat testé', 'Six demandes simultanées sur le même créneau ont donné une création 201 et cinq conflits 409. Une simple lecture suivie d’un insert sans cette sérialisation ne prouverait pas cette garantie.'), 'Backend : réservations')

add('Remise, retour, annulation et historique',
  flow(['CONFIRMEE', 'Remise<br>EN_COURS', 'Retour<br>TERMINEE']) +
  table(['Action', 'Conditions principales', 'Effets'], [
    ['Annuler', 'CONFIRMEE, avant dateDebut, propriétaire ou personnel autorisé.', 'Statut ANNULEE ; créneau libéré.'],
    ['Remise', 'Personnel autorisé ; début atteint, fin prévue pas dépassée ; matériel actif/disponible ; aucun autre emprunt EN_COURS.', 'Statut EN_COURS, dateSortieReelle et mouvement SORTIE.'],
    ['Retour', 'Personnel autorisé, réservation EN_COURS ; état BON ou ENDOMMAGE.', 'Statut TERMINEE, dateRetourReelle, état/commentaire et mouvement RETOUR.'],
    ['Retour endommagé', 'etatRetour=ENDOMMAGE.', 'Le matériel devient disponible=false dans la même transaction.'],
  ]) +
  p('“En retard” ma howach cinquième statut. ' + c('enRetard') + ' est calculé si emprunt EN_COURS et dateFin dépassée. Un retour tardif peut quand même être enregistré.') +
  h('Routes disponibles côté backend') +
  code(`GET   /api/reservations
GET   /api/reservations/:id
POST  /api/reservations
PATCH /api/reservations/:id/annuler
PATCH /api/reservations/:id/remise
PATCH /api/reservations/:id/retour`, 'Contrat réel des routes réservations') +
  note('Atomicité', 'Réservation + mouvement + disponibilité sont modifiés ensemble. Si l’écriture du mouvement échoue, tout est annulé. Les tests backend vérifient ce rollback. Les actions possibles sont renvoyées avec chaque réservation, mais le serveur les revérifie au clic.'), 'Backend : réservations')

add('Utilisateurs, erreurs HTTP et sécurité appliquée',
  h('Administration des utilisateurs') +
  p('listUtilisateurs et getUtilisateur existent côté backend pour l’admin. assignManager vérifie un manager actif et un magasin actif, met magasinId à jour et incrémente tokenVersion : l’ancienne session doit se reconnecter avec la nouvelle affectation.') +
  table(['Statut', 'Sens dans le projet', 'Réaction attendue'], [
    ['200 / 201', 'Lecture/modification réussie ; création réussie.', 'Afficher données ou confirmation après réponse.'],
    ['400', 'Champs, dates, id, pagination ou JSON invalides.', 'Corriger la saisie.'],
    ['401', 'Session absente, expirée, compte inactif ou token révoqué.', 'Connexion / reconnexion.'],
    ['403', 'Compte connu mais rôle ou magasin non autorisé.', 'Afficher refus ; ne pas proposer l’action interdite.'],
    ['404', 'Route/ressource introuvable ou réservation hors scope.', 'Message adapté sans exposer d’autre réservation.'],
    ['409', 'Email/référence existants, créneau occupé ou transition impossible.', 'Conserver saisie et expliquer le conflit.'],
    ['413 / 500', 'JSON trop volumineux / erreur interne.', 'Message lisible ; pas de stack sensible en réponse.'],
  ]) +
  h('Mesures présentes') +
  ul(['bcrypt pour hacher et comparer les mots de passe ; pas de mot de passe renvoyé par les comptes.', 'JWT signé, expiration, tokenVersion et vérification de l’utilisateur en base.', 'Données texte affichées par React ; pas d’injection de HTML utilisateur arbitraire.', 'CORS limité aux origines configurées pour les appels entre origines.', 'Contrôles serveur conservés même quand le frontend masque un bouton.']) +
  note('Limite à connaître', 'sessionStorage reste accessible au JavaScript de la page. Cela ne rend pas le token invulnérable à une faille XSS. Ce projet ne prétend pas remplacer un audit complet de sécurité de production.'), 'Backend : sécurité')

add('Docker Compose : trois services, deux images applicatives',
  flow(['localhost:5173<br>Nginx + React', '/api/* via proxy<br>backend:3000', 'mongo:27017<br>replica set rs0']) +
  table(['Service', 'Image', 'Accès'], [
    ['frontend', 'toolshare-frontend:latest', 'Port hôte 5173 → port 80 du conteneur.'],
    ['backend', 'toolshare-backend:latest', '127.0.0.1:3000 → 3000 ; joignable par frontend via backend:3000.'],
    ['mongo', 'mongo:7.0 officielle', 'Réseau Docker uniquement ; pas de port MongoDB publié par le Compose actuel.'],
  ]) +
  p('“Deux images applicatives” ma kay3nich deux conteneurs au total. On construit frontend et backend, et on réutilise l’image officielle MongoDB : trois services.') +
  h('Démarrage et persistance') +
  ul(['Mongo démarre avec --replSet rs0 ; son healthcheck initialise le replica set si nécessaire.', 'Le backend attend MongoDB healthy. Le frontend attend le backend healthy.', 'mongo_data conserve les données après arrêt/redémarrage des conteneurs.', 'L’image est le modèle de l’application ; le conteneur est son processus en cours d’exécution.', 'Backend/docker-compose.yaml inclut le Compose racine, donc la commande depuis Backend/ fonctionne aussi.']) +
  note('localhost n’est pas la même machine logique', 'Dans un conteneur backend, localhost désigne ce conteneur, pas MongoDB. Il faut utiliser mongo dans son URI. Dans le navigateur, le nom backend n’est pas un DNS public : le navigateur appelle /api et Nginx fait la transmission.'), 'Docker et configuration')

add('Dockerfiles, Nginx et fichiers .env',
  h('Frontend : build puis service des fichiers statiques') +
  source('Frontend/Dockerfile', 'FROM node:', 'FROM nginx:alpine') +
  p('L’étape Node installe les dépendances et compile React dans dist. L’image finale Nginx reçoit seulement le résultat compilé. Les .env sont exclus du contexte par .dockerignore. VITE_API_URL=/api est une variable publique de build.') +
  h('Backend et secrets') +
  p('L’image backend installe les dépendances de production, copie server.js et src, puis lance npm start sous l’utilisateur node. Backend/.env est lu à l’exécution via env_file. Compose remplace MONGO_URI par l’adresse interne mongo:27017.') +
  h('Routes SPA et proxy') +
  code(`location /api/ {
  proxy_pass $backend$request_uri;
}
location / {
  try_files $uri $uri/ /index.html;
}`, 'Extraits réels raccourcis de Frontend/nginx.conf') +
  p('Sans fallback index.html, actualiser /magasins/:id pourrait donner 404 Nginx. Le proxy conserve /api et transmet au backend. En développement hors Docker, vite.config.js fait le proxy vers 127.0.0.1:3000.') +
  note('Variables frontend / backend', 'VITE_* est inclus dans le JavaScript compilé : ne jamais y mettre JWT_SECRET ou un mot de passe. Le frontend utilise seulement une URL publique. Modifier une variable Vite nécessite un nouveau build.'), 'Docker et configuration')

add('Les tests : chno vérifina ?',
  p('Les résultats ci-dessous sont les derniers résultats observés pendant le travail de cette conversation. La génération de ce PDF ne relance pas les suites. Le fichier frontend test-results/.last-run.json indique passed.').replace('vérifينا', 'vérifina') +
  table(['Suite', 'Résultat observé', 'Méthode'], [
    ['Frontend Playwright', '25 tests réussis', 'Chromium réel, réponses API simulées ; pas de création de compte dans ta vraie base.'],
    ['Backend intégration + modèles', '32 tests réussis avec MongoDB', 'Replica set temporaire isolé ; vraies transactions et requêtes HTTP.'],
    ['Build frontend', 'Réussi', 'Compilation Vite locale puis dans l’image Docker.'],
    ['Vérifications Docker', 'Frontend, routes SPA, proxy API et santé MongoDB contrôlés.', 'Requêtes HTTP de contrôle après déploiement local.'],
  ]) +
  h('Exemples vérifiés côté frontend') +
  ul(['Connexion des trois rôles, mauvaises données, session expirée et logout.', 'Accès refusé aux routes de création/modification interdites.', 'Création de magasin, édition, conservation des champs après erreur API.', 'Recherche, filtres et pagination via URL ; chargement, erreur, retry et liste vide.', 'Création de matériel par manager, conflit de désactivation, disponibilité et effacement du résultat périmé.', 'Rendu desktop/mobile et derniers éléments du dashboard client.']) +
  h('Exemples vérifiés côté backend') +
  p('Six réservations simultanées, créneaux adjacents, annulation qui libère le créneau, impossibilité de consulter les réservations d’autrui, remise/retour, dommages, rollback après échec de mouvement, réaffectation de manager et révocation de session.') +
  note('Exigence du brief encore ouverte', 'Le brief impose aussi Jest + React Testing Library pour les tests d’intégration frontend. Actuellement ce sont des tests Playwright. Ils sont utiles mais ne remplacent pas automatiquement cette exigence pédagogique.'), 'Tests et vérification')

add('Commandes pour lancer et vérifier',
  code(`# Depuis ToolShare-FrontEnd/
docker compose up --build -d --wait
docker compose ps
docker compose logs -f backend frontend

# Arrêter en conservant le volume MongoDB
docker compose down`, 'Lancement complet Docker') +
  code(`# Depuis Frontend/
npm ci
npm run dev
npm run build
npm run test:e2e

# Si Chromium Playwright n'est pas encore installé
npx playwright install chromium`, 'Développement et vérification frontend') +
  code(`# Depuis Backend/
npm ci
npm run dev
npm test

# Intégration sur un mongod local déjà installé
$env:MONGOD_BINARY = 'C:\\Program Files\\MongoDB\\Server\\9.0\\bin\\mongod.exe'
npm run test:integration`, 'Commandes backend — adapter le chemin à ton installation') +
  p('Sans TEST_MONGO_URI, npm test peut ignorer les suites d’intégration nécessitant MongoDB. Le runner test:integration lance un replica set temporaire si mongod est disponible, ou utilise TEST_MONGO_URI si fourni.') +
  note('Adresses utiles', 'Frontend : http://localhost:5173. Santé backend : http://localhost:3000/health. Initialisation : /api/installation/status. En développement hors Docker, lancer backend et frontend dans deux terminaux et garder MongoDB en replica set.'), 'Utilisation')

add('Dépannage : comprendre le symptôme',
  table(['Symptôme', 'Cause possible', 'Vérification concrète'], [
    ['/register ouvre /login', 'Aucune session valide.', 'Se connecter avec admin/manager ; client reçoit accès refusé.'],
    ['/setup revient sur /login', 'Installation déjà faite.', 'GET /api/installation/status retourne installe=true.'],
    ['Connexion échoue après changement magasin', 'TokenVersion du manager a changé.', 'Reconnecter ce manager pour charger sa nouvelle affectation.'],
    ['Appels sans /api', 'Mauvaise baseURL frontend.', 'Frontend/.env : VITE_API_URL=/api ; vérifier proxy Vite/Nginx.'],
    ['ERR_NETWORK', 'Backend non joignable, mauvais port ou contrainte de communication.', 'Tester /health et regarder logs backend ; comparer origine et CORS si appel direct.'],
    ['Transactions MongoDB refusées', 'MongoDB standalone.', 'Vérifier replica set rs0 ; utiliser le Compose configuré.'],
    ['Matériel indisponible malgré créneau vide', 'Flag disponible=false, matériel ou magasin inactif.', 'Lire état opérationnel, puis vérifier période séparément.'],
    ['Changement du code invisible en Docker', 'Image ancienne toujours servie.', 'docker compose up --build -d --wait ; le frontend est un build compilé.'],
    ['Compteur ancien', 'Query non rafraîchie ou mauvaise clé.', 'Vérifier invalidateQueries et préfixe de queryKey concerné.'],
    ['/magasins/:id donne 404', 'ID inexistant, ressource hors scope ou mauvais routage.', 'Regarder si 404 vient de l’API JSON ou de Nginx.'],
    ['Port occupé', 'Autre application sur 5173 ou 3000.', 'Définir FRONTEND_PORT / BACKEND_PORT avant docker compose up.'],
  ]) +
  p('Ma nبدلوch directement les règles métier pour masquer un problème de configuration. Lire d’abord la réponse HTTP, le message du serveur et les logs. Un 401 et un 403 ma 3andhomch le même sens.').replace('nبدلوch', 'nbeddlouch'), 'Utilisation')

add('Ce qui reste à faire pour le brief complet',
  table(['Exigence', 'État actuel'], [
    ['Connexion, session, rôles, 404, accès refusé', 'Présents côté frontend et backend.'],
    ['Catalogue magasins/matériel, recherche, filtres, pagination', 'Présents ; catégorie supportée en URL/API, sélecteur dédié à ajouter si souhaité.'],
    ['Création/modification magasins et matériel', 'Présentes avec permissions.'],
    ['Création réservation avec récapitulatif', 'Backend présent ; interface complète à créer.'],
    ['Mes réservations, filtres, détail et annulation', 'API présente et aperçu de 5 dernières au dashboard client ; pages complètes à créer.'],
    ['Manager : recherche réservations, remise et retour', 'Backend présent ; écrans et formulaires métier à créer.'],
    ['Admin : liste utilisateurs et affectation managers', 'Backend présent, création de comptes UI présente ; gestion complète UI à créer.'],
    ['Admin : supervision globale réservations', 'Compteurs présents ; liste/détails/filtres UI à créer.'],
    ['Tests Jest + React Testing Library', 'À ajouter pour satisfaire exactement le brief ; Playwright déjà présent.'],
    ['Docker deux images et Compose', 'Présents et validés localement.'],
    ['CI GitHub Actions lint/tests/build', 'Workflow non trouvé dans les dossiers consultés ; à mettre en place.'],
    ['CD Docker Hub latest + commit SHA', 'Publication automatique non réalisée ; images construites localement seulement.'],
    ['Jira, Figma, charte et preuves de livraison', 'Non créés/vérifiés pendant ce travail.'],
    ['Render / Redux', 'Facultatifs ; non mis en place.'],
  ]) +
  note('Important pour ta présentation', 'Tu peux présenter ce qui existe et démontrer ses parcours. Il faut annoncer les écrans restants au lieu de dire que la plateforme complète est terminée.'), 'État du brief')

add('Prochaines étapes, dans un ordre simple',
  ol([
    '<strong>Réserver un matériel :</strong> réutiliser détail et disponibilité ; ajouter formulaire date/durée, récapitulatif, POST /reservations et gestion explicite du 409.',
    '<strong>Mes réservations :</strong> page paginée avec statut, détail et bouton annuler seulement si actions.annuler=true.',
    '<strong>Parcours manager :</strong> liste de son magasin, détails, remise et retour avec état/commentaire ; invalider réservations, dashboard et matériel après chaque action.',
    '<strong>Gestion admin :</strong> liste utilisateurs, filtre rôle, affectation de manager ; informer qu’il devra se reconnecter.',
    '<strong>Tests obligatoires :</strong> Jest/RTL avec API simulée pour chargement catalogue, conflit formulaire, routes et remise/retour.',
    '<strong>CI/CD :</strong> contrôles sur push/PR main ; publication des deux images uniquement après succès CI sur push main.',
    '<strong>Livraison :</strong> documenter les commandes, démontrer les trois rôles, ajouter liens Jira/Figma/Docker Hub et préparer le débriefing.',
  ]) +
  h('Petits exercices pour maîtriser le code') +
  ul(['Ajouter un champ optionnel téléphone n’est pas juste un input : identifier d’abord si le backend le supporte, puis adapter schéma/contrôleur/test si nécessaire.', 'Modifier la taille des pages de 9 à 12 dans magasins/matériel et vérifier la pagination.', 'Ajouter un filtre catégorie contrôlé dans Materiels.jsx en réutilisant changeFilter.', 'Provoquer une erreur API simulée dans un test et vérifier message + conservation de saisie.']) +
  note('Méthode', 'Choisis une seule fonctionnalité, lis le contrat API, ajoute state/écran, gère pending/erreur/succès, invalide le bon cache, puis vérifie le comportement.'), 'Suite du projet')

add('Préparer ton oral : questions et réponses',
  table(['Question', 'Réponse que tu peux expliquer'], [
    ['Pourquoi Context ?', 'Partager user, login/logout et état de session entre composants sans prop drilling.'],
    ['Pourquoi React Query ?', 'Gérer les données serveur : chargement, cache, erreurs, mutations et mise à jour après sauvegarde.'],
    ['Pourquoi une instance Axios ?', 'Centraliser baseURL, JSON, timeout, Bearer token et réaction aux 401.'],
    ['Pourquoi le backend vérifie le rôle ?', 'Le navigateur peut être modifié. Cacher un bouton ne bloque pas une requête manuelle.'],
    ['Pourquoi POST et PATCH ?', 'POST crée une ressource ; PATCH modifie les champs autorisés d’une ressource existante.'],
    ['Pourquoi 409 après disponibilité OK ?', 'Entre vérification et confirmation, une autre demande peut occuper le créneau. La création transactionnelle est décisive.'],
    ['Pourquoi replica set ?', 'Les transactions multi-documents MongoDB utilisées ici nécessitent un environnement compatible ; Compose prépare rs0.'],
    ['Pourquoi Nginx ?', 'Servir les fichiers React compilés, router /api vers le backend et gérer le fallback SPA.'],
    ['Pourquoi pas tous les données dans Context ?', 'La session est un état global client ; les listes distantes ont un cache et un cycle de requêtes gérés par React Query.'],
    ['Pourquoi un fichier par page ?', 'Lire, modifier et tester une responsabilité à la fois ; garder le code accessible pour débutant.'],
  ]) +
  h('Présentation de 45 secondes') +
  p('« ToolShare permet à des clients de consulter du matériel et à des managers de gérer leur magasin. Le frontend utilise React, Context pour la session et React Query pour les données. Axios communique avec une API Express qui vérifie JWT, rôles et règles métier. MongoDB conserve les ressources. Docker lance frontend, backend et MongoDB. Les parcours déjà implémentés sont vérifiés par tests, et les interfaces réservation/remise/retour restent les prochaines étapes. »'), 'Comprendre et expliquer')

add('Repère des fichiers : pages frontend',
  p('Tous ces chemins commencent par ' + c('Frontend/src/') + '. Un fichier de page correspond à une responsabilité visible.') +
  table(['Fichier', 'Ce qu’il faut comprendre'], [
    ['main.jsx', 'Monte React et QueryClientProvider.'],
    ['App.jsx', 'Déclare Router, session, routes publiques et rôles autorisés.'],
    ['pages/home.jsx', 'Redirige vers login ou l’espace du rôle après vérification de session.'],
    ['pages/Login.jsx', 'Champs de connexion, appel login du Context, message serveur, redirection.'],
    ['pages/Register.jsx', 'Compte client/manager autorisé ; mode setup pour premier admin.'],
    ['pages/Dashboard.jsx', 'Introduction et choix StaffOverview ou ClientReservations.'],
    ['pages/Magasins.jsx', 'Liste et recherche de magasins, cartes, pagination.'],
    ['pages/MagasinDetail.jsx', 'Un magasin et aperçu de son matériel.'],
    ['pages/MagasinForm.jsx', 'Chargement éventuel du détail, champs contrôlés, mutation POST/PATCH.'],
    ['pages/Materiels.jsx', 'Catalogue, filtres URL, recherche, pagination.'],
    ['pages/MaterielDetail.jsx', 'Informations du matériel, statut et composant de disponibilité.'],
    ['pages/MaterielForm.jsx', 'Création/édition matériel, magasin à la création, validations et conflits.'],
    ['pages/StatusPage.jsx', 'Accès refusé et page introuvable.'],
    ['App.css / index.css', 'Style global et responsive ; pas de règles métier.'],
  ]) +
  p('Ordre conseillé de lecture : main → App → home → Login → AuthProvider → api → Magasins → catalogueApi → MagasinForm → Materiels → Availability. Lire les tests après chaque parcours pour comprendre ce qui doit rester vrai.'), 'Référence des fichiers')

add('Repère des fichiers : composants et services',
  p('Chemins relatifs à ' + c('Frontend/src/') + '.') +
  table(['Fichier', 'Responsabilité'], [
    ['contexts/AuthContext.js', 'Context, useAuth, noms des rôles et destination de connexion.'],
    ['contexts/AuthProvider.jsx', 'Session, restauration, login, logout et écoute expiration.'],
    ['components/RouteGuards.jsx', 'RequireAuth et GuestOnly ; décide si Outlet peut être affiché.'],
    ['components/AuthLayout.jsx', 'En-tête et structure des écrans de compte.'],
    ['components/AppLayout.jsx', 'Navigation et déconnexion de l’espace connecté ; Outlet.'],
    ['components/FormField.jsx', 'Label, input, aide/erreur et affichage/masquage du mot de passe.'],
    ['components/DataStates.jsx', 'QueryState, SearchBox, Pagination et EquipmentStatus.'],
    ['components/EquipmentCard.jsx', 'Carte de matériel réutilisée dans les listes.'],
    ['components/StaffOverview.jsx', 'Query des compteurs admin/manager et affichage des statuts.'],
    ['components/ClientReservations.jsx', 'Aperçu paginé des dernières réservations du client.'],
    ['components/Availability.jsx', 'Champs période, vérification distante et résultat limité au créneau soumis.'],
    ['services/api.js', 'Instance Axios, token, expiration et messages réseau/API.'],
    ['services/queryClient.js', 'Configuration partagée du cache et des retries.'],
    ['services/catalogueApi.js', 'Fonctions explicites get/save/availability/dashboard ; normalise enveloppes JSON.'],
  ]) +
  note('Réutiliser sans compliquer', 'FormField et EquipmentCard sont réutilisés dans plusieurs écrans. Les formulaires métier gardent leurs vrais champs en JSX : pas de moteur générique de formulaire ou de configuration difficile à suivre.'), 'Référence des fichiers')

add('Repère des fichiers : backend et infrastructure',
  table(['Chemin / groupe', 'Responsabilité'], [
    ['Backend/server.js', 'Configuration Express, routes, JSON, CORS, erreurs, démarrage DB/index.'],
    ['Backend/src/config/db.js', 'Connexion Mongoose à MONGO_URI.'],
    ['Backend/src/routes/*Router.js', 'Méthodes et URL auth, profil, installation, magasins, matériel, utilisateurs et réservations.'],
    ['Backend/src/controllers/authController.js', 'Création de comptes autorisés, connexion JWT, déconnexion.'],
    ['Backend/src/controllers/installationController.js', 'Premier admin et état d’installation transactionnels.'],
    ['Backend/src/controllers/profileController.js', 'Lecture du compte courant, modification profil et mot de passe.'],
    ['Backend/src/controllers/magasinController.js', 'Liste/détail/création/édition magasins.'],
    ['Backend/src/controllers/materielController.js', 'Catalogue, détail, disponibilité et gestion stock.'],
    ['Backend/src/controllers/reservationController.js', 'Scope des réservations, conflits, création et transitions.'],
    ['Backend/src/controllers/utilisateurController.js', 'Supervision utilisateurs et affectation des managers.'],
    ['Backend/src/controllers/dashboardController.js', 'Compteurs avec le bon périmètre.'],
    ['Backend/src/middlewares/verifyToken.js', 'Validation JWT + compte actif + tokenVersion.'],
    ['Backend/src/middlewares/permissions.js', 'Rôles et restrictions par utilisateur/magasin.'],
    ['Backend/src/middlewares/cors.js ; errorHandler.js', 'Communication autorisée entre origines et erreurs JSON communes.'],
    ['Backend/src/utils/api.js ; services/reservationRules.js', 'Validation/pagination/recherche et règle de chevauchement.'],
    ['Backend/src/models/*.js', 'Utilisateur, Magasin, Materiel, Reservation, Mouvement, Installation et constantes.'],
    ['Backend/test/ ; scripts/run-integration.mjs', 'Tests modèles/API/installation et replica set temporaire.'],
    ['Frontend/tests/ ; playwright.config.js', 'Tests navigateur et serveur Vite de test.'],
    ['docker-compose.yaml ; Dockerfiles ; nginx.conf', 'Images, réseau, services, santé, fichiers statiques et proxy.'],
    ['.env.example ; .gitignore ; .dockerignore', 'Exemples non secrets et exclusions du dépôt/des images.'],
  ]), 'Référence des fichiers')

add('Mini-glossaire et méthode pour continuer seul',
  table(['Mot', 'B Darija simple'], [
    ['Component', 'Fonction React katrje3 morceau dyal l’écran.'],
    ['Props', 'Données kay3tihom parent l composant enfant.'],
    ['State', 'Valeur li composant kay7fedha w katbeddel affichage.'],
    ['Context', 'État partagé avec plusieurs composants, ici session.'],
    ['Query', 'Lecture de données distantes avec chargement, cache et erreur.'],
    ['Mutation', 'Opération de modification/création avec états pending/success/error.'],
    ['Invalidate', 'Dire au cache que données changées et doivent être rafraîchies.'],
    ['Route', 'Association entre chemin URL et page ou endpoint.'],
    ['Middleware', 'Traitement entre arrivée requête et contrôleur final.'],
    ['Schema / Model', 'Description des documents et moyen de les lire/enregistrer avec Mongoose.'],
    ['Transaction', 'Groupe d’opérations : kolchi yنجح ou kolchi ytrje3.'],
    ['Scope', 'Périmètre autorisé : ses réservations ou son magasin.'],
    ['Image / Container / Volume', 'Application préparée / exécution / données persistantes.'],
  ]).replace('yنجح', 'ynje7') +
  h('Pour lire une fonctionnalité, pose ces cinq questions') +
  ol(['Fin page katbda ? Chof App.jsx et chemin URL.', 'Données mnin jayine ? Props, Context, useState ou API ?', 'Requête fin katmchi ? Chof services puis route backend.', 'Chkoun 3ando droit ? Chof guard, middleware et scope.', 'Chno kayوقع après succès ou erreur ? Chof mutation, message et invalidation.']).replace('kayوقع', 'kayw9e3') +
  note('À garder près du code', 'Had guide ma howach bach t7fed kolchi d’une fois. 7ell chapitre dyal fonctionnalité li khddam 3liha, tbe3 fichier et requête jusqu’à réponse, puis جرّب modification sghira et test.').replace('جرّب', 'jرب').replace('jرب', 'jerreb'), 'Comprendre et expliquer')

const toc = pages.map((page, index) => ({ title: page.title, page: index + 1 }))
pages[1].body = p('PDF b Darija latiniya bach yb9a qra2to sahl, avec les termes français li ghadi tl9a f code et f débriefing. Les blocs “extrait réel” viennent des fichiers du projet ; les exemples pédagogiques sont signalés.') +
  `<div class="toc">${toc.slice(2).map(entry => `<a href="#page-${entry.page}"><span>${escape(entry.title)}</span><b>${entry.page}</b></a>`).join('')}</div>` +
  note('Lecture progressive', 'Pour frontend : pages 6 à 23. Pour backend : pages 24 à 30. Pour Docker, tests et dépannage : pages 31 à 35. Les dernières pages donnent le reste du brief, les repères de fichiers et les réponses pour l’oral.')

const css = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; background: #e7ebe8; color: #24332c; font: 10.5pt/1.48 Arial, sans-serif; }
.page { width: 210mm; height: 297mm; padding: 15mm 17mm 18mm; margin: 8mm auto; background: #fff; position: relative; break-after: page; }
.page:last-child { break-after: auto; }
.running { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #dbe5de; padding-bottom: 3mm; margin-bottom: 6mm; font-size: 8pt; color: #5d7567; }
.running strong { color: #24634d; letter-spacing: .04em; }
.content { height: 245mm; overflow: visible; }
h1 { margin: 0 0 5mm; font-size: 22pt; line-height: 1.15; letter-spacing: -.035em; color: #194d36; }
h3 { margin: 5mm 0 2mm; font-size: 12pt; color: #194d36; }
p { margin: 0 0 3mm; }
ul, ol { padding-left: 6mm; margin: 2mm 0 4mm; }
li { margin-bottom: 1.7mm; }
strong { font-weight: 700; }
code { font-family: Consolas, 'Courier New', monospace; font-size: 9.2pt; background: #f0f4f1; border-radius: 2px; padding: 1px 3px; overflow-wrap: anywhere; }
table { border-collapse: collapse; width: 100%; font-size: 9.1pt; line-height: 1.4; margin: 3mm 0 4mm; table-layout: fixed; }
th { text-align: left; background: #eaf2ed; color: #194d36; font-size: 9pt; }
th, td { border: 1px solid #dbe5de; padding: 2.25mm; vertical-align: top; overflow-wrap: anywhere; }
td:first-child { font-weight: 600; width: 29%; }
table code { font-size: 8.5pt; }
aside { border-left: 3px solid #33785a; background: #f0f6f2; padding: 3mm 4mm; margin: 4mm 0; }
aside strong { font-size: 10pt; color: #245c40; }
aside p { margin: 1.4mm 0 0; font-size: 9.6pt; }
.code-block { margin: 3mm 0 4mm; border: 1px solid #dae3de; background: #f7f9f8; border-radius: 4px; overflow: hidden; }
figcaption { font-size: 8pt; color: #607568; padding: 2mm 3mm; background: #ecf2ee; overflow-wrap: anywhere; }
pre { font: 8.7pt/1.4 Consolas, 'Courier New', monospace; margin: 0; padding: 3mm; white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 2; color: #243c2e; }
.flow { display: flex; align-items: stretch; gap: 2mm; margin: 4mm 0 5mm; }
.flow > div { flex: 1; border: 1px solid #a7c0af; background: #f5f9f6; padding: 3mm 1.5mm; text-align: center; font-size: 9pt; }
.flow small { display: block; font-size: 8pt; color: #5d7567; margin-bottom: 1mm; }
.footer { position: absolute; left: 17mm; right: 17mm; bottom: 8mm; border-top: 1px solid #dbe5de; padding-top: 2.2mm; display: flex; justify-content: space-between; color: #6d7c72; font-size: 8pt; }
.cover-mark { display: grid; place-items: center; width: 25mm; height: 25mm; background: #24634d; color: #fff; font-size: 42pt; font-weight: 700; border-radius: 5mm; margin: 8mm 0; }
.page:first-child h1 { font-size: 32pt; max-width: 150mm; }
.cover-subtitle { font-size: 15pt; color: #4a6b58; margin-bottom: 8mm; }
.cover-tags { display: flex; flex-wrap: wrap; gap: 2mm; margin: 8mm 0; }
.cover-tags span { font-size: 10pt; background: #eaf2ed; border: 1px solid #d0dfd5; padding: 2mm 3mm; }
.toc { display: grid; grid-template-columns: 1fr 1fr; gap: 1.6mm 6mm; font-size: 8.6pt; }
.toc a { display: flex; gap: 3mm; justify-content: space-between; border-bottom: 1px solid #e3ebe5; padding: 1.8mm 0; color: #314d3e; text-decoration: none; line-height: 1.3; }
.toc b { flex: 0 0 5mm; text-align: right; color: #24634d; }
.screenshot { margin: 4mm 0; border: 1px solid #dbe5de; }
.screenshot img { width: 100%; display: block; max-height: 110mm; object-fit: contain; }
.compact { font-size: 10pt; }
@media print { body { background: white; } .page { margin: 0; } a { color: inherit; } }
`

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>ToolShare — Guide complet en Darija</title><style>${css}</style></head><body>${pages.map((page, index) => `<section class="page" id="page-${index + 1}"><div class="running"><strong>TOOLSHARE / GUIDE DU CODE</strong><span>${escape(page.group)}</span></div><main class="content"><h1>${escape(page.title)}</h1>${page.body}</main><footer class="footer"><span>Darija + français · Code consulté le 24/11/2026</span><span>${index + 1} / ${pages.length}</span></footer></section>`).join('')}</body></html>`

const htmlPath = join(output, 'ToolShare-Guide-Complet-Darija.html')
const pdfPath = join(output, 'ToolShare-Guide-Complet-Darija.pdf')
writeFileSync(htmlPath, html, 'utf8')

const require = createRequire(join(root, 'Frontend', 'package.json'))
const { chromium } = require('playwright')
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined
const browser = await chromium.launch({ executablePath })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 } })
  await page.goto(pathToFileURL(htmlPath).href)
  await page.evaluate(() => document.fonts.ready)
  await page.emulateMedia({ media: 'print' })

  const issues = await page.evaluate(() => [...document.querySelectorAll('.page')].flatMap((sheet, index) => {
    const content = sheet.querySelector('.content')
    const bounds = content.getBoundingClientRect()
    const elements = [...content.querySelectorAll('p,table,figure,aside,ul,ol,.flow,.toc')]
    const bottom = Math.max(bounds.top, ...elements.map(element => element.getBoundingClientRect().bottom))
    const horizontal = content.scrollWidth > content.clientWidth + 2
    return bottom > bounds.bottom + 2 || horizontal
      ? [{ page: index + 1, title: content.querySelector('h1').textContent, overflowPx: Math.ceil(bottom - bounds.bottom), horizontal }]
      : []
  }))
  if (issues.length) {
    writeFileSync(join(output, 'guide-layout-issues.json'), JSON.stringify(issues, null, 2))
    throw new Error(`Page layout overflow: ${JSON.stringify(issues)}`)
  }
  const previousIssues = join(output, 'guide-layout-issues.json')
  if (existsSync(previousIssues)) unlinkSync(previousIssues)

  const pdf = await page.pdf({ path: pdfPath, format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true, outline: true })
  const actualPageCount = (pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length
  if (actualPageCount !== pages.length) throw new Error(`Unexpected PDF page count ${actualPageCount}, expected ${pages.length}`)

  const contact = await browser.newPage({ viewport: { width: 1220, height: 600 }, deviceScaleFactor: 1 })
  await contact.goto(pathToFileURL(htmlPath).href)
  await contact.addStyleTag({ content: '.page { display: none; } .page:nth-child(11),.page:nth-child(18),.page:nth-child(32) { display: block; transform: scale(.48); transform-origin: top left; margin: 0; position: absolute; } .page:nth-child(11){left:10px;top:10px}.page:nth-child(18){left:410px;top:10px}.page:nth-child(32){left:810px;top:10px} body {height:600px;}' })
  await contact.screenshot({ path: join(output, 'guide-preview.png'), fullPage: true })

  const metadata = {
    title: 'ToolShare — Guide complet en Darija',
    sourceDate: '2026-11-24',
    pages: actualPageCount,
    bytes: pdf.length,
    wordCountApprox: html.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length,
    layoutOverflow: [],
    files: [relative(root, pdfPath), relative(root, htmlPath)],
    chapters: toc,
  }
  writeFileSync(join(output, 'guide-validation.json'), JSON.stringify(metadata, null, 2))
  console.log(JSON.stringify({ pdf: pdfPath, pages: actualPageCount, bytes: pdf.length, layoutIssues: 0 }))
} finally {
  await browser.close()
}
