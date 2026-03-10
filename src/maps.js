/**
 * Résolution mapId (UUID) → nom + image via valorant-api.com
 */
const MAPS_URL = 'https://valorant-api.com/v1/maps';
let cache = null;

export async function fetchMaps() {
  if (cache) return cache;
  const r = await fetch(MAPS_URL);
  const data = await r.json().catch(() => ({}));
  cache = (data.data || []).reduce((acc, m) => {
    acc[m.uuid] = { displayName: m.displayName, splash: m.splash, listViewIcon: m.listViewIcon };
    return acc;
  }, {});
  return cache;
}

export function getMapInfo(mapId) {
  if (!cache || !mapId) return null;
  return cache[mapId] || null;
}

export function getMapName(mapId) {
  const info = getMapInfo(mapId);
  return info?.displayName || mapId || '—';
}

export function getMapSplash(mapId) {
  const info = getMapInfo(mapId);
  return info?.splash || null;
}
