/**
 * Authentification Riot à distance (sans lockfile) pour utiliser l'app sur téléphone.
 * Flow: utilisateur ouvre l'URL Riot, se connecte, est redirigé vers playvalorant.com/opt_in#access_token=...&id_token=...
 * Il colle cette URL dans l'app (ou notre page callback envoie les tokens au backend).
 */
import fetch from 'node-fetch';

const CLIENT_PLATFORM = 'ew0KCSJwbGF0Zm9ybVR5cGUiOiAiUEMiLA0KCSJwbGF0Zm9ybU9TIjogIldpbmRvd3MiLA0KCSJwbGF0Zm9ybU9TVmVyc2lvbiI6ICIxMC4wLjE5MDQyLjEuMjU2LjY0Yml0IiwNCgkicGxhdGZvcm1DaGlwc2V0IjogIlVua25vd24iDQp9';

const DEFAULT_REDIRECT = 'https://playvalorant.com/opt_in';
const DEFAULT_CLIENT_ID = 'play-valorant-web-prod';

function buildLoginUrl(redirectUri) {
  const uri = redirectUri || process.env.REDIRECT_URI || DEFAULT_REDIRECT;
  const clientId = process.env.RIOT_CLIENT_ID || DEFAULT_CLIENT_ID;
  return 'https://auth.riotgames.com/authorize?' + new URLSearchParams({
    redirect_uri: uri,
    client_id: clientId,
    response_type: 'token id_token',
    nonce: '1',
    scope: 'account openid',
  });
}

/** Retourne l'URL de connexion Riot. Si redirectUri est fourni, Riot redirigera vers cette URL après connexion. */
export function getLoginUrl(redirectUri) {
  return buildLoginUrl(redirectUri);
}

const AFFINITY_TO_SHARD = {
  na: 'na', northamerica: 'na', br: 'na', latam: 'na',
  eu: 'eu', europe: 'eu',
  ap: 'ap', asia: 'ap', kr: 'kr', korea: 'kr',
  pbe: 'pbe',
};

function affinityToShard(affinity) {
  if (!affinity) return 'na';
  const key = affinity.toLowerCase().replace(/[^a-z]/g, '');
  return AFFINITY_TO_SHARD[key] || AFFINITY_TO_SHARD[affinity.toLowerCase()] || 'na';
}

const sessions = new Map();
const DEFAULT_CLIENT_VERSION = 'release-08.00-shipping-34-2506034';

/**
 * Parse une URL de redirection playvalorant.com/opt_in#access_token=...&id_token=...
 * et extrait access_token et id_token.
 */
export function parseRedirectUrl(url) {
  try {
    const u = new URL(url);
    const hash = u.hash?.slice(1) || '';
    const params = new URLSearchParams(hash);
    const accessToken = params.get('access_token');
    const idToken = params.get('id_token');
    if (!accessToken || !idToken) return null;
    return { accessToken, idToken };
  } catch {
    return null;
  }
}

/**
 * À partir de access_token et id_token, récupère entitlement + région et crée une session.
 * Retourne { sessionId, puuid, shard } ou throw.
 */
export async function createSessionFromTokens(accessToken, idToken) {
  const sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;

  const geoRes = await fetch('https://riot-geo.pas.si.riotgames.com/pas/v1/product/valorant', {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ id_token: idToken }),
  });
  if (!geoRes.ok) throw new Error('Impossible de récupérer la région Riot.');
  const geo = await geoRes.json();
  const shard = affinityToShard(geo.affinities?.live || geo.affinities?.pbe);

  const entRes = await fetch('https://entitlements.auth.riotgames.com/api/token/v1', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  if (!entRes.ok) throw new Error('Impossible de récupérer l\'entitlement.');
  const ent = await entRes.json();
  const entitlementToken = ent.entitlements_token;

  let clientVersion = DEFAULT_CLIENT_VERSION;
  try {
    const vRes = await fetch('https://valorant-api.com/v1/version');
    const vData = await vRes.json();
    if (vData?.data?.riotClientVersion) clientVersion = vData.data.riotClientVersion;
  } catch {}

  const puuid = decodeJwtSubject(idToken);
  sessions.set(sessionId, {
    accessToken,
    idToken,
    entitlementToken,
    shard,
    puuid,
    clientVersion,
    createdAt: Date.now(),
  });

  return { sessionId, puuid, shard };
}

function decodeJwtSubject(token) {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    return payload.sub || payload.puuid || '';
  } catch {
    return '';
  }
}

/**
 * Récupère le contexte d'auth pour un sessionId (pour les appels pd.a.pvp.net).
 */
export function getAuthContextForSession(sessionId) {
  const s = sessions.get(sessionId);
  if (!s) return null;
  return {
    accessToken: s.accessToken,
    entitlementToken: s.entitlementToken,
    puuid: s.puuid,
    shard: s.shard,
    clientVersion: s.clientVersion,
  };
}

export function getCLIENT_PLATFORM() {
  return CLIENT_PLATFORM;
}

export function deleteSession(sessionId) {
  sessions.delete(sessionId);
}

export function hasSession(sessionId) {
  return sessions.has(sessionId);
}
