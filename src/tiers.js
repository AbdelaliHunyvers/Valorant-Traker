/**
 * Mapping tier number -> nom du rang (Episode 5 avec Ascendant).
 * Utilisé si valorant-api.com n'est pas disponible.
 */
export const TIER_NAMES = {
  0: 'Non classé',
  3: 'Iron 1', 4: 'Iron 2', 5: 'Iron 3',
  6: 'Bronze 1', 7: 'Bronze 2', 8: 'Bronze 3',
  9: 'Silver 1', 10: 'Silver 2', 11: 'Silver 3',
  12: 'Gold 1', 13: 'Gold 2', 14: 'Gold 3',
  15: 'Platinum 1', 16: 'Platinum 2', 17: 'Platinum 3',
  18: 'Diamond 1', 19: 'Diamond 2', 20: 'Diamond 3',
  21: 'Ascendant 1', 22: 'Ascendant 2', 23: 'Ascendant 3',
  24: 'Immortal 1', 25: 'Immortal 2', 26: 'Immortal 3',
  27: 'Radiant',
};

export function getTierName(tier) {
  return TIER_NAMES[tier] ?? `Tier ${tier}`;
}

/** Icône du rang depuis valorant-api (Episode 5) */
export function getTierIconUrl(tier) {
  if (tier == null || tier === 0) return null;
  return `https://media.valorant-api.com/competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04/${tier}/largeicon.png`;
}
