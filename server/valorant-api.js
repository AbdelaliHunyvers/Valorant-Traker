/**
 * Appels vers pd.{shard}.a.pvp.net (MMR, competitive updates, match details).
 * Si sessionId est fourni, utilise la session Riot (connexion à distance).
 */
import fetch from 'node-fetch';
import { getAuthContext, CLIENT_PLATFORM_HEADER } from './riot-auth.js';

function pdHeaders(auth) {
  return {
    'Authorization': `Bearer ${auth.accessToken}`,
    'X-Riot-Entitlements-JWT': auth.entitlementToken,
    'X-Riot-ClientVersion': auth.clientVersion,
    'X-Riot-ClientPlatform': CLIENT_PLATFORM_HEADER,
  };
}

export async function getPlayerMMR(sessionId = null) {
  const auth = await getAuthContext(sessionId);
  const url = `https://pd.${auth.shard}.a.pvp.net/mmr/v1/players/${auth.puuid}`;
  const res = await fetch(url, { headers: pdHeaders(auth) });
  if (!res.ok) throw new Error(`MMR: ${res.status} ${await res.text()}`);
  return res.json();
}

export async function getCompetitiveUpdates(startIndex = 0, endIndex = 15, queue, sessionId = null) {
  const auth = await getAuthContext(sessionId);
  let url = `https://pd.${auth.shard}.a.pvp.net/mmr/v1/players/${auth.puuid}/competitiveupdates?startIndex=${startIndex}&endIndex=${endIndex}`;
  if (queue) url += `&queue=${queue}`;
  const res = await fetch(url, { headers: pdHeaders(auth) });
  if (!res.ok) throw new Error(`Competitive updates: ${res.status}`);
  return res.json();
}

export async function getMatchDetails(matchId, sessionId = null) {
  const auth = await getAuthContext(sessionId);
  const url = `https://pd.${auth.shard}.a.pvp.net/match-details/v1/matches/${matchId}`;
  const res = await fetch(url, { headers: pdHeaders(auth) });
  if (!res.ok) throw new Error(`Match details: ${res.status}`);
  return res.json();
}

/** MMR d'un joueur (par puuid) — même shard que notre auth */
export async function getPlayerMMRByPuuid(puuid, sessionId = null) {
  const auth = await getAuthContext(sessionId);
  const url = `https://pd.${auth.shard}.a.pvp.net/mmr/v1/players/${puuid}`;
  const res = await fetch(url, { headers: pdHeaders(auth) });
  if (!res.ok) throw new Error(`MMR joueur: ${res.status}`);
  return res.json();
}

/** Historique competitive d'un joueur (par puuid) */
export async function getCompetitiveUpdatesByPuuid(puuid, startIndex = 0, endIndex = 15, queue, sessionId = null) {
  const auth = await getAuthContext(sessionId);
  let url = `https://pd.${auth.shard}.a.pvp.net/mmr/v1/players/${puuid}/competitiveupdates?startIndex=${startIndex}&endIndex=${endIndex}`;
  if (queue) url += `&queue=${queue}`;
  const res = await fetch(url, { headers: pdHeaders(auth) });
  if (!res.ok) throw new Error(`Historique joueur: ${res.status}`);
  return res.json();
}
