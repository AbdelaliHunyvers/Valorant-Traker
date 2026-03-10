/**
 * Lit le lockfile Riot (Valorant / Riot Client doit être lancé).
 * Windows: %LocalAppData%\Riot Games\Riot Client\Config\lockfile
 * Format: name:pid:port:password:protocol
 */
import fs from 'fs';
import path from 'path';

const DEFAULT_LOCKFILE_PATHS = {
  win32: () => path.join(process.env.LOCALAPPDATA || '', 'Riot Games', 'Riot Client', 'Config', 'lockfile'),
  darwin: () => path.join(process.env.HOME || '', 'Library', 'Application Support', 'Riot Games', 'Riot Client', 'Config', 'lockfile'),
};

export function getLockfilePath() {
  const custom = process.env.VALORANT_LOCKFILE_PATH;
  if (custom) return custom;
  const fn = DEFAULT_LOCKFILE_PATHS[process.platform] || DEFAULT_LOCKFILE_PATHS.win32;
  return fn();
}

export function readLockfile() {
  const filePath = getLockfilePath();
  if (!fs.existsSync(filePath)) {
    throw new Error(`Lockfile introuvable. Lancez Valorant (et le Riot Client). Chemin attendu: ${filePath}`);
  }
  const content = fs.readFileSync(filePath, 'utf8').trim();
  const [name, pid, port, password, protocol] = content.split(':');
  if (!port || !password) throw new Error('Lockfile invalide.');
  return { name, pid, port, password, protocol };
}
