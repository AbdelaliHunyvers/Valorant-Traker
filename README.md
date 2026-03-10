# Valorant Tracker

Application pour suivre ton **rang**, ton **MMR** et l’**historique des parties** Valorant, en utilisant l’API non officielle documentée sur [valapidocs.techchrism.me](https://valapidocs.techchrism.me/).

## Prérequis

- **Valorant** et le **Riot Client** installés et lancés (sur la même machine que le serveur).
- **Node.js** 18+.

- Soit **Valorant + Riot Client** sur le PC (auth lockfile), soit **connexion Riot** pour utiliser sur téléphone.
- L’API utilise le lockfile ou une session Riot (serveur sur le PC ou déployé).

## Installation

```bash
npm install
```

## Utilisation

1. **Lance Valorant** (et le Riot Client) sur ta machine.
2. Démarre le **serveur** (lit le lockfile et appelle l’API Valorant) :

```bash
npm run server
```

3. Dans un autre terminal, lance le **frontend** :

```bash
npm run client
```

4. Ouvre [http://localhost:3000](http://localhost:3000). Tu peux :
   - **Choisir ton agent** (ou plusieurs) en premier, puis continuer.
   - Soit lancer **Valorant** sur ce PC → le tracker utilise le client automatiquement.
   - Soit **te connecter avec ton compte Riot** (lien fourni dans l’app) pour utiliser le tracker **sans jeu** ou depuis ton **téléphone**.

**Sur ton téléphone** (même Wi‑Fi que le PC) : ouvre `http://IP_DU_PC:3000`. Clique sur « Connexion », ouvre le lien Riot sur le téléphone, connecte-toi, puis copie l’URL complète de la page après redirection et colle-la dans l’app. Tu pourras ensuite consulter ton rang et l’historique comme sur PC.

Pour tout lancer en une commande (serveur + frontend) :

```bash
npm run dev
```

## Configuration

- **Port du serveur** : `PORT=3010` par défaut. Tu peux le changer : `PORT=4000 npm run server`.
- **Lockfile** : par défaut le serveur lit le lockfile du Riot Client :
  - **Windows** : `%LocalAppData%\Riot Games\Riot Client\Config\lockfile`
  - **macOS** : `~/Library/Application Support/Riot Games/Riot Client/Config/lockfile`  
  Pour un chemin personnalisé : `VALORANT_LOCKFILE_PATH=/chemin/vers/lockfile npm run server`.

### Connexion Riot en un clic (retour automatique dans l’app)

Pour que Riot te renvoie directement dans l’app après connexion (sans coller l’URL) :

1. **Enregistre ton produit** sur le [Riot Developer Portal](https://developer.riotgames.com/) : bouton « Register Product », puis choisis projet personnel ou plus large. Remplis le formulaire et vérifie le produit. L’équipe Riot examine la demande ; si tout est conforme (politiques, qualité, utilité pour les joueurs), le produit est approuvé.
2. Dans ton produit approuvé, **déclare l’URL de callback** (ex. `http://localhost:3000/callback`).
3. Lance le serveur avec : `REDIRECT_URI=http://localhost:3000/callback npm run server` (ou ton URL de prod).

Riot attend que le produit respecte leurs politiques, aide les joueurs (suivi de progression, etc.) et soit abouti. Optionnel : `RIOT_CLIENT_ID=ton_client_id` si tu n’utilises pas le client par défaut.

## Endpoints API (serveur)

| Méthode | URL | Description |
|--------|-----|-------------|
| GET | `/api/status` | Lockfile ou session Riot valide |
| GET | `/api/auth/login-url` | URL pour se connecter à Riot |
| POST | `/api/auth/callback` | Envoyer l’URL après connexion (body: `{ redirectUrl }`) |
| GET/POST | `/api/auth/status`, `/api/auth/logout` | État de la session, déconnexion |
| GET / POST | `/api/me/agents` | Agent(s) choisi(s) (par session) |
| GET | `/api/mmr` | MMR et rang (option: header `X-Session-ID`) |
| GET | `/api/competitive-updates?startIndex=0&endIndex=15` | Historique des parties |
| GET | `/api/match/:matchId` | Détails d’une partie |

## D’où viennent les données ?

- **Authentification** : lockfile du Riot Client → [Entitlements Token](https://valapidocs.techchrism.me/endpoint/entitlements-token), [Client Region](https://valapidocs.techchrism.me/endpoint/client-region), [Sessions](https://valapidocs.techchrism.me/endpoint/sessions).
- **Rang / MMR** : [Player MMR](https://valapidocs.techchrism.me/endpoint/player-mmr), [Competitive Updates](https://valapidocs.techchrism.me/endpoint/competitive-updates).
- **Détails d’une partie** : [Match Details](https://valapidocs.techchrism.me/endpoint/match-details).
- **Icônes des rangs** : [valorant-api.com](https://valorant-api.com/) (Competitive Tiers).

Ces APIs ne sont pas officielles ; utilise-les de façon raisonnable pour ne pas risquer de sanction.

## Licence

MIT.
