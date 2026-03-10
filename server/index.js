import express from 'express';
import cors from 'cors';
import { readLockfile } from './lockfile.js';
import { getPlayerMMR, getCompetitiveUpdates, getMatchDetails, getPlayerMMRByPuuid, getCompetitiveUpdatesByPuuid } from './valorant-api.js';
import {
  getLoginUrl,
  parseRedirectUrl,
  createSessionFromTokens,
  hasSession,
  deleteSession,
} from './riot-remote-auth.js';

const app = express();
const PORT = process.env.PORT || 3010;

app.use(cors());
app.use(express.json());

// Session ID depuis header (pour téléphone / connexion Riot)
const sessionId = (req) => req.headers['x-session-id'] || req.query.sessionId || null;

// Status : lockfile OU session Riot
app.get('/api/status', (req, res) => {
  const sid = sessionId(req);
  if (sid && hasSession(sid)) {
    return res.json({ ok: true, message: 'Connecté avec ton compte Riot', source: 'session' });
  }
  try {
    const lf = readLockfile();
    res.json({
      ok: true,
      message: 'Valorant / Riot Client détecté',
      source: 'lockfile',
      port: lf.port,
    });
  } catch (e) {
    res.status(503).json({
      ok: false,
      error: e.message,
      hint: 'Lance Valorant sur ce PC ou connecte-toi avec ton compte Riot (lien de connexion).',
    });
  }
});

// --- Connexion Riot (pour utiliser sur téléphone) ---
app.get('/api/auth/login-url', (req, res) => {
  const redirectUri = req.query.redirect_uri || process.env.REDIRECT_URI || null;
  const url = getLoginUrl(redirectUri);
  res.json({ loginUrl: url });
});

app.post('/api/auth/callback', async (req, res) => {
  try {
    const { redirectUrl, accessToken, idToken } = req.body || {};
    let tokens = accessToken && idToken ? { accessToken, idToken } : null;
    if (!tokens && redirectUrl) tokens = parseRedirectUrl(redirectUrl);
    if (!tokens) {
      return res.status(400).json({
        error: 'Fournis redirectUrl (URL complète après connexion) ou accessToken + idToken.',
      });
    }
    const result = await createSessionFromTokens(tokens.accessToken, tokens.idToken);
    res.json({
      sessionId: result.sessionId,
      puuid: result.puuid,
      shard: result.shard,
      message: 'Connexion réussie. Utilise ce sessionId sur ton téléphone.',
    });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get('/api/auth/status', (req, res) => {
  const sid = sessionId(req);
  if (!sid) return res.status(401).json({ ok: false, error: 'Pas de session.' });
  res.json({ ok: hasSession(sid) });
});

app.post('/api/auth/logout', (req, res) => {
  const sid = sessionId(req);
  if (sid) deleteSession(sid);
  res.json({ ok: true });
});

// --- Données (utilisent lockfile ou session selon X-Session-ID) ---
app.get('/api/mmr', async (req, res) => {
  try {
    const data = await getPlayerMMR(sessionId(req));
    res.json(data);
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});

// Agent pour la prochaine game (un seul)
const sessionAgentForGame = new Map();
app.get('/api/me/agent-for-game', (req, res) => {
  const sid = sessionId(req);
  res.json({ agentUuid: sid ? sessionAgentForGame.get(sid) || null : null });
});
app.post('/api/me/agent-for-game', (req, res) => {
  const sid = sessionId(req);
  const uuid = req.body?.agentUuid ?? null;
  if (sid) sessionAgentForGame.set(sid, uuid);
  res.json({ agentUuid: uuid });
});

// Agent(s) choisi(s) par l'utilisateur (stocké par session)
const sessionAgents = new Map();
app.get('/api/me/agents', (req, res) => {
  const sid = sessionId(req);
  const list = sid ? sessionAgents.get(sid) || [] : [];
  res.json({ agents: list });
});
app.post('/api/me/agents', (req, res) => {
  const sid = sessionId(req);
  const list = Array.isArray(req.body?.agents) ? req.body.agents : [];
  if (sid) sessionAgents.set(sid, list);
  res.json({ agents: list });
});

app.get('/api/competitive-updates', async (req, res) => {
  try {
    const start = parseInt(req.query.start ?? '0', 10);
    const end = parseInt(req.query.end ?? '15', 10);
    const queue = req.query.queue || undefined;
    const data = await getCompetitiveUpdates(start, end, queue, sessionId(req));
    res.json(data);
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});

app.get('/api/match/:matchId', async (req, res) => {
  try {
    const data = await getMatchDetails(req.params.matchId, sessionId(req));
    res.json(data);
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});

// MMR et historique d'un joueur (par puuid) — pour cliquer sur un joueur dans un match
app.get('/api/player/:puuid/mmr', async (req, res) => {
  try {
    const data = await getPlayerMMRByPuuid(req.params.puuid, sessionId(req));
    res.json(data);
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});
app.get('/api/player/:puuid/competitive-updates', async (req, res) => {
  try {
    const start = parseInt(req.query.start ?? '0', 10);
    const end = parseInt(req.query.end ?? '15', 10);
    const queue = req.query.queue || undefined;
    const data = await getCompetitiveUpdatesByPuuid(req.params.puuid, start, end, queue, sessionId(req));
    res.json(data);
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`Valorant Tracker API: http://localhost:${PORT}`);
  console.log('Auth: GET /api/auth/login-url, POST /api/auth/callback, GET/POST /api/auth/status, /api/auth/logout');
  console.log('Data: GET /api/status, /api/mmr, /api/competitive-updates, /api/match/:id (option: X-Session-ID)');
});
