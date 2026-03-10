import { useState, useEffect } from 'react';
import { getPlayerMMRByPuuid, getPlayerCompetitiveUpdates } from './api';
import { getTierName, getTierIconUrl } from './tiers';
import './PlayerProfile.css';

function getRankFromMMR(mmr) {
  if (!mmr) return { tier: 0, rr: 0 };
  const latest = mmr.LatestCompetitiveUpdate;
  const queues = mmr.QueueSkills ? Object.values(mmr.QueueSkills) : [];
  let currentSeason = null;
  for (const q of queues) {
    const seasons = q?.SeasonalInfoBySeasonID ? Object.values(q.SeasonalInfoBySeasonID) : [];
    currentSeason = seasons.find(s => s.RankedRating != null) || seasons[0] || currentSeason;
  }
  return {
    tier: currentSeason?.CompetitiveTier ?? latest?.TierAfterUpdate ?? 0,
    rr: currentSeason?.RankedRating ?? latest?.RankedRatingAfterUpdate ?? 0,
  };
}

export default function PlayerProfile({ puuid, gameName, tagLine, onClose }) {
  const [mmr, setMmr] = useState(null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [mmrData, historyData] = await Promise.all([
          getPlayerMMRByPuuid(puuid),
          getPlayerCompetitiveUpdates(puuid, 0, 15),
        ]);
        if (!cancelled) {
          setMmr(mmrData);
          setHistory(historyData);
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [puuid]);

  const rank = getRankFromMMR(mmr);
  const displayName = gameName && tagLine ? `${gameName}#${tagLine}` : 'Joueur';

  return (
    <div className="player-profile-overlay" onClick={onClose}>
      <div className="player-profile-card" onClick={e => e.stopPropagation()}>
        <button type="button" className="player-profile-close" onClick={onClose}>Fermer</button>
        <h3 className="player-profile-title">{displayName}</h3>
        {error && <div className="player-profile-error">{error}</div>}
        {loading && !mmr && <div className="player-profile-loading">Chargement…</div>}
        {mmr && (
          <>
            <div className="player-profile-rank">
              {getTierIconUrl(rank.tier) && (
                <img src={getTierIconUrl(rank.tier)} alt={getTierName(rank.tier)} className="player-profile-rank-icon" />
              )}
              <div>
                <span className="player-profile-rank-name">{getTierName(rank.tier)}</span>
                <span className="player-profile-rank-rr">{rank.rr} RR</span>
              </div>
            </div>
            {history?.Matches?.length > 0 && (
              <div className="player-profile-history">
                <h4>Historique</h4>
                <div className="player-profile-matches">
                  {history.Matches.filter(m => m.MatchID).map(m => {
                    const rrChange = (m.RankedRatingEarned ?? 0) + (m.RankedRatingPerformanceBonus ?? 0);
                    const isWin = rrChange > 0;
                    return (
                      <div key={m.MatchID} className={`player-profile-match-row ${isWin ? 'win' : 'loss'}`}>
                        <span>{isWin ? 'Victoire' : 'Défaite'}</span>
                        <span>{rrChange >= 0 ? '+' : ''}{rrChange} RR</span>
                        <span>{getTierName(m.TierAfterUpdate)} ({m.RankedRatingAfterUpdate} RR)</span>
                        <span>
                          {m.MatchStartTime
                            ? new Date(m.MatchStartTime).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                            : '—'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
