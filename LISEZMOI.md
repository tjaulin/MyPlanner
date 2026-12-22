# MyPlanner

## Sans IA (le plus simple)

Ouvre `index.html`, ou dépose ces fichiers sur n'importe quel hébergement de site statique :
`index.html`, `app.js`, `style.css`, `manifest.webmanifest`, `icon.svg`, `icon-180.png`, `icon-512.png`, `pokemon.json` et le dossier `personnages/`.

Tout fonctionne, sauf les coachs, le rangement automatique par l'IA et la création d'objectifs avec l'IA. L'assistant vocal comprend quand même les demandes simples. La recherche d'images se limite alors aux Pokémon et à Wikimedia Commons (voir plus bas).

## Avec une IA (gratuite ou payante)

Il faut Node.js 20.12 ou plus récent, et **une** clé d'IA parmi celles-ci (tu peux en mettre plusieurs, puis choisir dans **Moi → Assistant IA**) :

| IA | Prix | Où trouver la clé | Ligne dans `.env` |
|---|---|---|---|
| **Gemini** (Google) | gratuit, avec un quota par jour | https://aistudio.google.com/apikey (compte Google) | `GEMINI_API_KEY=` |
| **Groq** (Llama) | gratuit, avec limites | https://console.groq.com/keys | `GROQ_API_KEY=` |
| **Mistral** (français) | offre gratuite « Experiment » | https://console.mistral.ai/api-keys | `MISTRAL_API_KEY=` |
| **Ollama** | gratuit, sur ton ordinateur, hors ligne | installe https://ollama.com puis `ollama pull llama3.1` | `OLLAMA_MODEL=llama3.1` |
| **Claude** (Anthropic) | payant | console.anthropic.com → API Keys | `ANTHROPIC_API_KEY=` |

Le plus simple pour commencer : **Gemini**. L'app utilise par défaut Gemini Flash-Lite, le modèle au quota gratuit le plus large (de l'ordre de quelques centaines de demandes par jour fin 2026 ; Google change ces chiffres sans prévenir, ton vrai quota s'affiche dans AI Studio). Le quota revient chaque jour vers 9 h (heure belge). Quand il est épuisé, l'app le dit et l'assistant vocal continue sans IA pour les demandes simples. Avec plusieurs clés, `AI_PROVIDER=gemini` (ou groq, mistral, ollama, claude) choisit celle utilisée par défaut.
Les clés restent sur le serveur : le navigateur ne les voit jamais. Il envoie seulement un mot de passe que tu choisis.
Les offres gratuites peuvent utiliser ce que tu leur envoies pour améliorer leurs modèles : lis leurs conditions si ça te gêne (Ollama, lui, ne fait rien sortir de ton ordinateur).

### Essayer sur ton ordinateur

1. `npm install`
2. Copie `.env.example` en `.env`, puis remplis `APP_PASSWORD` et ta clé d'IA (par exemple `GEMINI_API_KEY`).
3. `npm start`, puis ouvre http://localhost:3000 (le terminal affiche les IA activées).
4. Dans **Moi → Profil → Assistant IA**, entre ton mot de passe. Il est retenu sur cet appareil.

### Mettre en ligne

Choisis un hébergeur qui fait tourner Node.js : Render, Railway, Fly.io, un VPS…

- Envoie le dossier **sans** `.env` ni `node_modules`. Le `.gitignore` les écarte si tu passes par GitHub.
- Commande d'installation : `npm install`. Commande de démarrage : `npm start`.
- Variables d'environnement à régler chez l'hébergeur : ta clé d'IA (`GEMINI_API_KEY`…), `APP_PASSWORD` et `TRUST_PROXY=1`.
- L'adresse doit être en **https** (c'est le cas par défaut chez ces hébergeurs).

## Thèmes perso

Tous les réglages d'**Apparence** forment un thème : les couleurs, le texte, les polices, le décor, le style des cartes et des titres, les personnages et leur place, et l'image de fond. Seule la taille du contenu reste propre à chaque appareil.

**Style des cartes** et **Style des titres** (dans **Formes et texte**) règlent les bordures et ombres des cartes (Simple, BD avec bord épais et ombre décalée comme Marvel et Spider-Man, Filet doré, Pointillés, Blocs en relief, Lueur colorée) et l'effet des grands titres (Simple, Contour épais, BD, Doré lumineux, Néon, Ombre décalée, Glam, Givré). Chaque thème a les siens. Changer de **Décor** apporte le style de ce décor, sauf si tu avais déjà changé ce style toi-même.

Les **thèmes de base** (Magenta, Pokémon, Naruto…) ne changent jamais. Dès que tu modifies quelque chose sur l'un d'eux (couleurs, police, décor, personnages, image de fond, images à côté des titres…), MyPlanner crée un **thème perso** « Naruto perso » avec ton changement et l'affiche ; « Naruto » reste comme à l'origine. Le message qui s'affiche permet d'annuler juste après.

Dans un **thème perso**, chaque changement est **enregistré automatiquement**, sans question.

Si une ancienne version de MyPlanner (ou une sauvegarde) contient un thème de base modifié, il devient tout seul un thème perso « X perso » au démarrage ou à l'import : rien n'est perdu.

**Annuler les changements**, à côté de « Thème actif » dans **Moi → Apparence**, remet le thème perso comme il était avant les changements que tu y as faits depuis l'ouverture de l'app (pour un thème perso qui vient d'être créé, comme le thème de base d'où il vient). Le bouton n'apparaît que s'il y a quelque chose à annuler, et le message qui suit permet de revenir sur l'annulation.

Un thème perso peut être renommé ou supprimé. **Copier en thème perso** crée une copie d'un thème de base sans rien changer, par exemple pour lui donner un nom d'abord. Les thèmes perso sont inclus dans les sauvegardes.

## Personnages et images

Chaque thème **Univers** a ses images, rangées dans `personnages/<thème>/` (par exemple `personnages/pokemon/evoli.webp`). Quand tu choisis un thème, ses 3 ou 4 premiers personnages se posent tout seuls sur l'écran ; certains thèmes en ont 1 ou 2 de plus dans la bibliothèque.

Dans **Moi → Apparence**, les Univers sont rangés par catégorie : **Animés**, **Jeux vidéo**, **Super-héros**, **Films et sagas**, **Disney et Pixar**, **Dessins animés** et **Mignon**. Les boutons au-dessus n'affichent qu'une catégorie (**Tous** les remet toutes). Pour ranger un Univers ailleurs, change la liste `UNI_CATS` dans `app.js`.

Dans **Moi → Apparence → Personnages et images** :

- **Placer sur l'écran** passe en mode édition. Touche un personnage pour le choisir, fais-le glisser pour le déplacer, et pince à deux doigts pour l'agrandir et le tourner. Tu peux aussi utiliser les poignées : le rond du haut tourne, celui du coin agrandit.
- La barre du bas permet de changer le personnage, le retourner, le mettre devant ou derrière les cartes, le garder sur une seule page, le dupliquer ou le supprimer (avec « Annuler »).
- Un personnage est d'abord **fixe à l'écran** : il reste au même endroit quand la page défile. **Défiler avec la page** l'accroche au contenu : il monte et descend avec les cartes, et on peut le poser plus bas dans la page. **Fixer à l'écran** fait l'inverse. Dans les deux cas, il ne bouge pas au moment où tu changes. En mode édition, glisse le doigt à côté des personnages (ou utilise la molette) pour faire défiler la page.
- **Ajouter** ouvre la bibliothèque : les personnages de tous les thèmes, celui en cours en premier.
- **Ouvrir mes images** mène à la page **Mes images** : toutes les images de MyPlanner (celles des thèmes et celles que tu as ajoutées). Tu peux y chercher une image par son nom ou son thème, voir dans quels thèmes elle sert, la poser sur l'écran, la mettre en fond, et supprimer une ou plusieurs images. Une image fournie avec l'app n'est retirée que de ton planner (les fichiers restent sur le serveur) : tu la retrouves dans « Supprimées » pour la remettre. Une image que tu as ajoutée est vraiment effacée, mais « Annuler » la rend juste après.
- **Animation** (en bas de la barre) : le personnage flotte, se balance, rebondit ou respire. Si la tablette est réglée sur « Réduire les animations », il reste immobile.
- **Verrouiller** fige un personnage : il ne peut plus être déplacé, agrandi, tourné ni supprimé par erreur (un petit cadenas l'indique en mode édition). Touche-le puis **Déverrouiller** pour le modifier à nouveau.
- **À côté des titres** : une image peut s'afficher à côté du titre de chaque page (« Bonjour … », « Ma semaine »…). Les thèmes de base sont sur **Aucune** au départ. **Plusieurs images** met une image différente sur chaque page : au départ, celles posées sur l'écran par le thème. **Choisir les images** ouvre la bibliothèque : touche les images dans l'ordre (la 1re va sur le Dashboard, la 2e sur Ma semaine, et ainsi de suite) ; la croix en retire une. **Une seule image** met la même partout, **Aucune** les enlève. Ce réglage fait partie du thème.
- Dans un thème perso, **Remettre ceux de « Naruto »** remet les personnages du thème de base d'où il vient, à leur place.
- **Image de fond** : une photo en fond d'écran, avec son intensité réglable.

Pour changer l'image d'un personnage, remplace le fichier dans `personnages/<thème>/` en gardant exactement le même nom. Pour ajouter d'autres images à la bibliothèque, dépose-les dans `personnages/` et liste-les dans `personnages/liste.json` :

```json
["mon-perso.png", { "fichier": "pokemon/mewtwo.webp", "nom": "Mewtwo" }]
```

Formats acceptés : png, jpg, webp, gif, svg. Les noms de fichiers ne doivent contenir que des lettres sans accent, des chiffres, des espaces et `_ - . ( )`.

## Chercher des images sur internet

Dans **Mes images**, le bouton **Ajouter des images** ouvre un moteur de recherche. Tape par exemple « pikachu », touche les images qui te plaisent, puis **Ajouter à ma bibliothèque**. Elles arrivent dans « Mes images » : tu peux les renommer, les poser sur l'écran ou les mettre en fond. Le bouton **Depuis l'appareil** ajoute plusieurs photos ou images de la tablette d'un coup. Le sélecteur de personnages propose aussi **Chercher sur internet**.

- **Avec le serveur** (`npm start`), la recherche porte sur pngmart, pngall, pngimg, Wikimedia Commons et les Pokémon. C'est le serveur qui lit ces sites : un navigateur seul n'en a pas le droit.
- **Sans le serveur** (simple hébergement), seuls les Pokémon et Wikimedia Commons répondent.
- Les sites sont en anglais : « Frozen » trouve plus d'images que « La Reine des neiges ».
- Après `npm install`, le serveur réduit les images (module `sharp`) : les vignettes s'affichent plus vite et les images prennent moins de place. Sans `sharp`, tout marche quand même, avec des fichiers plus lourds.
- Les images trouvées sont détourées (fond transparent). Certains sites montrent en aperçu une version où le damier gris et blanc de la transparence est dessiné dans l'image : le serveur va chercher la vraie image détourée à la place. S'il ne la trouve pas, il retire lui-même ce faux damier (avec `sharp`). Un fond blanc uni, lui, est laissé tel quel.
- **En ligne, règle `APP_PASSWORD`**. Sinon n'importe qui peut se servir de ton serveur pour chercher des images. L'app demande ce mot de passe une seule fois par appareil, comme pour l'assistant Claude.
- **Chaque appareil a sa propre bibliothèque.** Les images sont rangées dans le navigateur de l'appareil, qui leur donne bien plus de place que les ~5 Mo du reste du planner. Les sauvegardes (**Moi → Données → Exporter**) contiennent tes images : en important une sauvegarde sur un autre appareil, tu les retrouves.
- Ces sites n'ont pas de service de recherche officiel : MyPlanner lit leurs pages de résultats comme un visiteur. Si l'un d'eux change son site, il ne renvoie plus rien et les autres continuent. Wikimedia Commons est parfois saturé : il apparaît alors « indisponible ».
- Ces images appartiennent à leurs auteurs. Garde MyPlanner pour toi et tes proches, ne le rends pas public avec ces images.

## Assistant vocal

Touche le **micro rond** en bas à droite et parle : « ajoute 2 gorgées d'eau et ajoute que j'ai gym à 19 h demain ». L'app montre ce qu'elle a fait, avec un bouton **Annuler** pour tout défaire d'un coup. Tu peux aussi écrire ta demande dans le panneau.
- Elle sait : l'eau (gorgées, verres, bouteilles, litres), les pas, les pages lues, le sommeil, la météo du matin, les rendez-vous, les tâches, les notes, les médicaments, les habitudes, les anniversaires, les films, séries, animés et jeux (heures de jeu, notes), et ouvrir une page (« va sur mes loisirs »).
- **Avec une IA** branchée, elle comprend presque tout. **Sans IA**, l'app comprend elle-même les demandes simples comme celles ci-dessus. Le choix se fait dans **Moi → Assistant vocal** (on peut aussi y masquer le bouton micro).
- Le micro du navigateur demande une adresse **https://** ou **localhost**. Sur une adresse comme `http://192.168…`, écris ta demande ou utilise le micro du clavier.
- Dans Chrome, ce que tu dis est transcrit par Google ; dans Safari (iPad, iPhone, Mac), par Apple.

## Coachs

- Avec l'IA du serveur, les coachs peuvent aussi **agir** : « mets un événement aujourd'hui, gym de 19 h à 20 h ». Ce qui a été ajouté s'affiche en vert sous la réponse, avec un bouton **Annuler**. Ils savent faire la même chose que l'assistant vocal.
- Une question ou une demande de conseil ne change rien dans ton planner.
- Les discussions restent sur l'appareil (les 30 derniers messages de chaque coach) : tu les retrouves en revenant. **Nouvelle discussion** efface celle du coach ouvert.
- Si l'IA ne répond pas, une demande simple (eau, pas, rendez-vous…) est quand même comprise par l'app.

## Anniversaires

Menu **Anniversaires** : ajoute tes proches (prénom, nom, pseudo, lien : famille, ami·e, collègue, autre), la date, l'année si tu la connais (pour l'âge) et des idées cadeaux. Le prochain anniversaire s'affiche avec un compte à rebours, et le tien dans « Mon anniversaire ». Ils apparaissent aussi sur le Dashboard, dans Ma journée et dans Ma semaine. Né un 29 février : fêté le 28 les autres années.

## Loisirs (films, séries, animés, jeux vidéo)

Menu **Loisirs** : un onglet par type. Pour chaque titre : où tu en es (à voir, en cours, vu ou terminé, en pause, abandonné, 100 % pour un jeu), une note en demi-étoiles, ton avis, coup de cœur, saison et épisode, heures de jeu (avec un chrono « Lancer / Stop » pendant que tu joues), année. **Genres** et **plateformes** (ou « où je regarde ») acceptent plusieurs choix : touche les pastilles, ou écris le tien dans « Autre… ». Ce que tu ajoutes rejoint la liste pour tous tes titres : films, séries et animés partagent leurs genres et leurs plateformes, les jeux vidéo ont les leurs. La petite croix d'un genre ajouté le retire de la liste et des titres qui l'avaient (avec « Annuler »). La liste se filtre par genre avec « Tous les genres ».
- **Chercher l'affiche** trouve l'affiche ou la jaquette sur Wikipédia (français et anglais) : touche la bonne. Tu peux aussi prendre une image de l'appareil. Les affiches sont rangées sur l'appareil et incluses dans les sauvegardes, mais n'apparaissent pas dans « Mes images ».
- Sans le serveur, la recherche passe directement par Wikipédia.

## Astuces
- **Dashboard** : « Comment je me sens ce matin ? » (de l'orage au grand soleil, avec tes 7 derniers jours), **Pas** (fais glisser l'anneau, ou + 1 000 ; objectif dans Moi → Profil), **Sommeil** (fais glisser la lune pour l'heure du coucher et le soleil pour le lever, ou l'arc entier ; les chiffres se dorent à mesure que la nuit approche de ton objectif, et le trait doré montre l'heure de lever idéale) et **Mes anneaux du jour** (un anneau de points par élément du score, plus les pas et le sommeil). Chaque carte se masque dans Moi → Apparence. Les cartes se rangent toutes seules en colonnes qui finissent à la même hauteur. **Couleurs néon** (Moi → Apparence → Formes et texte) colore les cartes, le menu, les cases cochées et les barres ; l'eau reste bleue dans tous les cas. Sur la carte Anniversaires : le tien d'abord, puis celui d'un proche au choix dans le menu (« Le prochain à venir » par défaut).
- **Déplacer un rendez-vous** (Ma semaine, ou Ma journée en mode Agenda) : à la souris, attrape le bloc et lâche-le au bon jour et à la bonne heure ; au doigt, appuie une demi-seconde dessus puis fais-le glisser. Tirer le bas d'un bloc change sa durée. Échap annule. Pour un rendez-vous qui se répète, l'app demande si tu changes seulement ce jour-là ou toute la série. Lâché tout en haut du jour (ligne « Journée »), il passe en « toute la journée » ; un événement « toute la journée » lâché dans les heures devient un rendez-vous d'1 h.
- **Objectifs** : chacun se coche « Chaque jour » (carte de son domaine sur le Dashboard), « Par semaine » ou « Par mois » (carte « Cette semaine », avec le domaine écrit sous chaque objectif).
- **Remplir un autre jour** : sur le Dashboard, les flèches ‹ › ou la date du haut permettent de revenir sur un jour passé (par exemple pour ajouter les pages lues hier). Le bouton « Aujourd’hui » ramène au jour même.
- **Tâches rapides** : une tâche ajoutée sur le Dashboard est pour le jour affiché. Elle compte dans le score de ce jour. Si elle n'est pas faite, elle reste sur ce jour-là et ne passe pas au lendemain. « Demain » la reporte au jour suivant (« Aujourd’hui » quand tu regardes un jour passé). Une tâche **sans date** (au choix dans sa fenêtre) reste dans la liste d'aujourd'hui jusqu'à ce que tu la fasses : elle compte dans le score d'aujourd'hui, puis pour le jour où tu la coches. Le crayon la modifie, la poubelle la supprime (avec « Annuler »).
- **Score du jour** : la moyenne des habitudes du jour, des médicaments, de l'eau, de la lecture, des tâches rapides du jour, des pas et de la météo du matin, pour les cartes affichées. Chaque partie pèse autant : avec ces 7 parties, elle vaut environ 14 % ; 2 tâches valent donc environ 7 % chacune. La météo du matin compte 100 % dès que tu l'as notée, quelle qu'elle soit (rien de noté : 0 %). Les pas comptent selon ton objectif : 5 000 pas sur 10 000 font 50 %. Masquer une carte la retire du score. Toucher le score (ou « Récap ») ouvre **Mon récap** : le mois en calendrier, chaque jour rempli selon son score, avec une étoile pour les journées réussies. Une journée est réussie à partir de 70 % par défaut : change-le avec « Modifier » dans le récap ou dans **Moi → Profil** (il vaut aussi pour les médailles du Dashboard). Toucher un jour montre le détail de son score, le sommeil, l'esprit, les rendez-vous et les tâches, et permet d'ouvrir ce jour sur le Dashboard.
- **Messages** : les messages de l'app (« Note supprimée. », « Image de fond posée… ») s'affichent en haut à droite, en haut sur téléphone. Ceux qu'on peut défaire ont un bouton « Annuler ». On touche un message pour le fermer.

## Bon à savoir

- **Tes données** restent dans le navigateur de chaque appareil : le serveur n'enregistre rien. Pour les garder ou les déplacer, utilise **Moi → Données → Exporter / Importer**.
- **Coût** : Gemini, Groq, Mistral (offres gratuites) et Ollama ne coûtent rien, dans leurs limites. Anthropic (Claude) facture à l'usage. Le modèle par défaut est `claude-opus-5-5` (4 $ par million de tokens en entrée, 20 $ en sortie). Compte grossièrement 1 à 3 centimes par message au coach ou par rangement ; c'est une estimation, pas une mesure. Fixe une limite de dépense dans la console Anthropic.
- **« Gemini est débordé en ce moment »** : les serveurs gratuits de Google sont parfois saturés (erreur 503). Ça ne vient ni de ta clé ni de ton quota, et ça passe vite. Le serveur réessaie tout seul, puis demande à un autre modèle Gemini (`GEMINI_FALLBACK`, par défaut `gemini-flash-latest`) ; si tout est saturé, réessaie quelques secondes plus tard.
- **Protections** :
  - au-delà de 10 mauvais mots de passe, l'adresse est bloquée 15 minutes ;
  - 40 demandes maximum par appareil toutes les 10 minutes ;
  - 300 demandes maximum par jour au total (`DAILY_LIMIT`), toutes IA confondues.
- **Réglages facultatifs** : voir `.env.example`. On peut y changer le modèle (`CLAUDE_MODEL`), le port, la limite par jour, et couper le modèle de secours (`CLAUDE_FALLBACKS=off`). Ce modèle de secours prend le relais quand Claude refuse une demande pour raison de sécurité.

## En ligne avec GitHub Pages

Le site https://tjaulin.github.io/MyPlanner/ est la même app, servie sans serveur :
- **Pas d'IA** en ligne (coachs IA, rangement par l'IA, création d'objectifs par l'IA) : la clé Gemini ne doit jamais être visible dans une page publique. L'assistant vocal comprend quand même les demandes simples. Chez toi, `npm start` garde l'IA.
- **La recherche d'images** se limite aux Pokémon et à Wikimedia Commons ; « Chercher l'affiche » interroge Wikipédia directement.
- **Tes données sont propres à chaque adresse** : ce que tu as rempli sur `localhost:3000` n'apparaît pas sur le site. Pour le recopier : **Moi → Données → Exporter** sur `localhost:3000`, puis **Importer** sur le site (les images de l'appareil sont dans la sauvegarde).
- Chaque visiteur a ses propres données, dans son navigateur : personne ne voit les tiennes.
- Le site est public : toute personne qui a l'adresse peut l'ouvrir, avec les images des thèmes.
- **Mettre le site à jour** : `git add -A`, `git commit -m "…"`, puis `git push`. GitHub le republie en une minute environ.
