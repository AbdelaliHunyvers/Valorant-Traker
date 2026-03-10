/**
 * Récupère les tokens et infos : lockfile (local) ou session Riot (connexion à distance).
 * API doc: https://valapidocs.techchrism.me/
 */
import fetch from 'node-fetch';
import { readLockfile } from './lockfile.js';
import { getAuthContextForSession } from './riot-remote-auth.js';

const RIOT_BASE = 'https://127.0.0.1';
const CLIENT_PLATFORM = 'ew0KCSJwbGF0Zm9ybVR5cGUiOiAiUEMiLA0KCSJwbGF0Zm9ybU9TIjogIldpbmRvd3MiLA0KCSJwbGF0Zm9ybU9TVmVyc2lvbiI6ICIxMC4wLjE5MDQyLjEuMjU2LjY0Yml0IiwNCgkicGxhdGZvcm1DaGlwc2V0IjogIlVua25vd24iDQp9';

// Accepter le certificat auto-signé du client Riot
const agent = new (await import('https')).Agent({ rejectUnauthorized: false });

function basicAuth(password) {
  return 'Basic ' + Buffer.from('riot:' + password).toString('base64');
}

export async function getEntitlementsToken() {
  const { port, password } = readLockfile();
  const url = `${RIOT_BASE}:${port}/entitlements/v1/token`;
  const res = await fetch(url, {
    agent,
    headers: { Authorization: basicAuth(password) },
  });
  if (!res.ok) throw new Error(`Entitlements: ${res.status} - Lancez Valorant et le Riot Client.`);
  const data = await res.json();
  return {
    accessToken: data.accessToken,
    entitlementToken: data.token,
    puuid: data.subject,
  };
}

export async function getClientRegion() {
  const { port, password } = readLockfile();
  const url = `${RIOT_BASE}:${port}/riotclient/region-locale`;
  const res = await fetch(url, {
    agent,
    headers: { Authorization: basicAuth(password) },
  });
  if (!res.ok) throw new Error(`Region: ${res.status}`);
  return res.json();
}

export async function getSessions() {
  const { port, password } = readLockfile();
  const url = `${RIOT_BASE}:${port}/product-session/v1/external-sessions`;
  const res = await fetch(url, {
    agent,
    headers: { Authorization: basicAuth(password) },
  });
  if (!res.ok) throw new Error(`Sessions: ${res.status}`);
  return res.json();
}

const REGION_TO_SHARD = {
  na: 'na', latam: 'na', br: 'na', pbe: 'pbe',
  eu: 'eu', ap: 'ap', kr: 'kr',
};

export function regionToShard(region) {
  return REGION_TO_SHARD[region?.toLowerCase()] || 'na';
}

/**
 * Retourne { accessToken, entitlementToken, puuid, shard, clientVersion }.
 * Si sessionId est fourni et valide, utilise la session Riot à distance ; sinon lockfile.
 */
export async function getAuthContext(sessionId = null) {
  if (sessionId) {
    const ctx = getAuthContextForSession(sessionId);
    if (ctx) return ctx;
  }

  const [entitlements, region, sessions] = await Promise.all([
    getEntitlementsToken(),
    getClientRegion(),
    getSessions(),
  ]);
  const shard = regionToShard(region.region);
  let clientVersion = '';
  for (const key of Object.keys(sessions)) {
    const s = sessions[key];
    if (s.version) {
      clientVersion = s.version;
      break;
    }
  }
  if (!clientVersion) {
    try {
      const vRes = await fetch('https://valorant-api.com/v1/version');
      const vData = await vRes.json();
      clientVersion = vData?.data?.riotClientVersion || 'release-08.00-shipping-34-2506034';
    } catch {
      clientVersion = 'release-08.00-shipping-34-2506034';
    }
  }
  return {
    accessToken: entitlements.accessToken,
    entitlementToken: entitlements.entitlementToken,
    puuid: entitlements.puuid,
    shard,
    clientVersion,
  };
}

export const CLIENT_PLATFORM_HEADER = CLIENT_PLATFORM;
