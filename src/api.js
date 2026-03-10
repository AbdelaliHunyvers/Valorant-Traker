const API_BASE = '/api';
const SESSION_KEY = 'valorant_tracker_session';
const AGENTS_KEY = 'valorant_tracker_agents';

export function getSessionId() {
  return typeof window !== 'undefined' ? localStorage.getItem(SESSION_KEY) : null;
}

export function setSessionId(id) {
  if (typeof window !== 'undefined') {
    if (id) localStorage.setItem(SESSION_KEY, id);
    else localStorage.removeItem(SESSION_KEY);
  }
}

function headers() {
  const h = { 'Content-Type': 'application/json' };
  const sid = getSessionId();
  if (sid) h['X-Session-ID'] = sid;
  return h;
}

export async function getStatus() {
  const r = await fetch(`${API_BASE}/status`, { headers: headers() });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || data.message || 'Service indisponible');
  return data;
}

export async function getMMR() {
  const r = await fetch(`${API_BASE}/mmr`, { headers: headers() });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Impossible de récupérer le MMR');
  return data;
}

export async function getCompetitiveUpdates(start = 0, end = 15, queue) {
  const params = new URLSearchParams({ startIndex: start, endIndex: end });
  if (queue) params.set('queue', queue);
  const r = await fetch(`${API_BASE}/competitive-updates?${params}`, { headers: headers() });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Impossible de récupérer l\'historique');
  return data;
}

export async function getMatchDetails(matchId) {
  const r = await fetch(`${API_BASE}/match/${matchId}`, { headers: headers() });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Match introuvable');
  return data;
}

// --- Joueur (par puuid) — pour cliquer sur un joueur dans un match ---
export async function getPlayerMMRByPuuid(puuid) {
  const r = await fetch(`${API_BASE}/player/${puuid}/mmr`, { headers: headers() });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'MMR joueur indisponible');
  return data;
}

export async function getPlayerCompetitiveUpdates(puuid, start = 0, end = 15) {
  const params = new URLSearchParams({ startIndex: start, endIndex: end });
  const r = await fetch(`${API_BASE}/player/${puuid}/competitive-updates?${params}`, { headers: headers() });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Historique joueur indisponible');
  return data;
}

// --- Agent pour la prochaine game (un seul) ---
export async function getAgentForGame() {
  const r = await fetch(`${API_BASE}/me/agent-for-game`, { headers: headers() });
  const data = await r.json().catch(() => ({}));
  return r.ok ? (data.agentUuid || null) : null;
}

export async function setAgentForGame(agentUuid) {
  const r = await fetch(`${API_BASE}/me/agent-for-game`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ agentUuid: agentUuid || null }),
  });
  const data = await r.json().catch(() => ({}));
  return r.ok ? (data.agentUuid ?? null) : null;
}

// --- Connexion Riot (pour téléphone) ---
export async function getLoginUrl(redirectUri = null) {
  const params = redirectUri ? new URLSearchParams({ redirect_uri: redirectUri }) : '';
  const r = await fetch(`${API_BASE}/auth/login-url${params ? '?' + params : ''}`);
  const data = await r.json().catch(() => ({}));
  if (r.status === 404) throw new Error('Serveur API introuvable (404). Lance le serveur : npm run server');
  if (!r.ok) throw new Error(data.error || 'Impossible de récupérer l\'URL');
  return data.loginUrl;
}

export async function postAuthCallback(redirectUrl) {
  const r = await fetch(`${API_BASE}/auth/callback`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ redirectUrl }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Connexion échouée');
  return data;
}

export async function getAuthStatus() {
  const r = await fetch(`${API_BASE}/auth/status`, { headers: headers() });
  const data = await r.json().catch(() => ({}));
  return r.ok && data.ok;
}

export async function logout() {
  await fetch(`${API_BASE}/auth/logout`, { method: 'POST', headers: headers() });
  setSessionId(null);
}

// --- Agent(s) choisi(s) ---
export function getSavedAgents() {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(AGENTS_KEY) : null;
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveAgentsLocal(agentIds) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(AGENTS_KEY, JSON.stringify(Array.isArray(agentIds) ? agentIds : []));
  }
}

export async function getMyAgents() {
  const r = await fetch(`${API_BASE}/me/agents`, { headers: headers() });
  const data = await r.json().catch(() => ({}));
  return r.ok ? (data.agents || []) : [];
}

export async function saveMyAgents(agentIds) {
  const r = await fetch(`${API_BASE}/me/agents`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ agents: Array.isArray(agentIds) ? agentIds : [] }),
  });
  const data = await r.json().catch(() => ({}));
  return r.ok ? (data.agents || []) : [];
}
