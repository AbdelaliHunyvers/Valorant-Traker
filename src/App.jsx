import { useState, useEffect } from 'react';
import {
  getStatus,
  getMMR,
  getCompetitiveUpdates,
  getMatchDetails,
  getLoginUrl,
  postAuthCallback,
  getSessionId,
  setSessionId,
  logout as apiLogout,
} from './api';
import { getTierName, getTierIconUrl } from './tiers';
import { fetchMaps, getMapName, getMapSplash } from './maps';
import AgentForGameSelector from './AgentForGame';
import PlayerProfile from './PlayerProfile';
import './App.css';

/** Page de retour après connexion Riot : récupère les tokens dans l’URL et redirige vers l’app */
function CallbackPage() {
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const hash = window.location.hash?.slice(1) || '';
    const params = new URLSearchParams(hash);
    const accessToken = params.get('access_token');
    const idToken = params.get('id_token');
    if (!accessToken || !idToken) {
      setStatus('error');
      setMessage('Aucun token reçu. Riot a peut-être redirigé vers une autre page — utilise le bouton « Connexion » puis colle l’URL manuellement.');
      return;
    }
    const redirectUrl = window.location.origin + window.location.pathname + window.location.hash;
    postAuthCallback(redirectUrl)
      .then((result) => {
        setSessionId(result.sessionId);
        window.location.replace('/');
      })
      .catch((e) => {
        setStatus('error');
        setMessage(e.message || 'Connexion échouée');
      });
  }, []);

  if (status === 'loading') return <div className="callback-page"><p>Connexion en cours…</p></div>;
  if (status === 'error') {
    return (
      <div className="callback-page">
        <p className="callback-error">{message}</p>
        <a href="/" className="btn-refresh">Retour à l’app</a>
      </div>
    );
  }
  return <div className="callback-page"><p>Redirection…</p></div>;
}

function getCurrentRank(mmr) {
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

function App() {
  const [step, setStep] = useState('connect');
  const [status, setStatus] = useState({ ok: false });
  const [mmr, setMmr] = useState(null);
  const [updates, setUpdates] = useState(null);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loginUrl, setLoginUrl] = useState('');
  const [pasteUrl, setPasteUrl] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [mapsReady, setMapsReady] = useState(false);
  const [showPasteFallback, setShowPasteFallback] = useState(true);

  const handleConnectClick = () => {
    setError(null);
    const callbackUrl = typeof window !== 'undefined' ? window.location.origin + '/callback' : '';
    getLoginUrl(callbackUrl)
      .then((url) => {
        // Ouvrir dans un nouvel onglet : tu restes sur l'app et tu peux coller l'URL
        // (même si playvalorant.com affiche 404, l'URL peut contenir #access_token=...)
        window.open(url, '_blank', 'noopener');
      })
      .catch((e) => setError(e.message || 'Impossible de contacter le serveur. Lance le serveur (npm run server) puis réessaie.'));
  };

  const loadStatus = async () => {
    try {
      const s = await getStatus();
      setStatus(s);
      setError(null);
      return s.ok;
    } catch (e) {
      setStatus({ ok: false });
      setError(e.message);
      return false;
    }
  };

  useEffect(() => {
    fetchMaps().then(() => setMapsReady(true)).catch(() => {});
  }, []);

  useEffect(() => {
    if (showPasteFallback && typeof window !== 'undefined') {
      getLoginUrl(window.location.origin + '/callback').then(setLoginUrl).catch(() => {});
    }
  }, [showPasteFallback]);

  useEffect(() => {
    if (step !== 'connect' && step !== 'dashboard') return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const ok = await loadStatus();
      if (cancelled) {
        setLoading(false);
        return;
      }
      if (!ok) {
        if (step === 'connect') {
          getLoginUrl().then(url => { if (!cancelled) setLoginUrl(url); }).catch(() => {});
        }
        setLoading(false);
        return;
      }
      setStep('dashboard');
      try {
        const [mmrData, updatesData] = await Promise.all([
          getMMR(),
          getCompetitiveUpdates(0, 25),
        ]);
        if (!cancelled) {
          setMmr(mmrData);
          setUpdates(updatesData);
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [step, status.ok]);

  const handleConnectWithPaste = async () => {
    const url = pasteUrl.trim();
    if (!url) {
      setError('Colle l’URL complète après t’être connecté sur Riot.');
      return;
    }
    setConnecting(true);
    setError(null);
    try {
      const result = await postAuthCallback(url);
      setSessionId(result.sessionId);
      setPasteUrl('');
      await loadStatus();
      setStep('dashboard');
      setLoading(true);
      try {
        const [mmrData, updatesData] = await Promise.all([
          getMMR(),
          getCompetitiveUpdates(0, 25),
        ]);
        setMmr(mmrData);
        setUpdates(updatesData);
      } catch (e) {
        setError(e.message || 'MMR ou historique indisponible.');
      } finally {
        setLoading(false);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setConnecting(false);
    }
  };

  const handleLogout = () => {
    apiLogout();
    setStep('connect');
    setMmr(null);
    setUpdates(null);
    setSelectedMatch(null);
    setSelectedPlayer(null);
    setError(null);
    setStatus({ ok: false });
  };

  const handleRefresh = async () => {
    setError(null);
    const ok = await loadStatus();
    if (!ok) return;
    setLoading(true);
    try {
      const [mmrData, updatesData] = await Promise.all([
        getMMR(),
        getCompetitiveUpdates(0, 25),
      ]);
      setMmr(mmrData);
      setUpdates(updatesData);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMatchClick = async (matchId) => {
    if (selectedMatch?.matchInfo?.matchId === matchId) {
      setSelectedMatch(null);
      return;
    }
    setSelectedMatch(null);
    setSelectedPlayer(null);
    try {
      const data = await getMatchDetails(matchId);
      setSelectedMatch(data);
    } catch (e) {
      setError(e.message);
    }
  };

  const rank = getCurrentRank(mmr);

  if (typeof window !== 'undefined' && window.location.pathname === '/callback') {
    return <CallbackPage />;
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Valorant Tracker</h1>
        <div className="header-actions">
          {step === 'dashboard' && (
            <>
              {status.source === 'session' && (
                <button type="button" className="btn-secondary" onClick={handleLogout}>
                  Déconnexion
                </button>
              )}
              <button type="button" className="btn-refresh" onClick={handleRefresh} disabled={loading}>
                {loading ? 'Chargement…' : 'Rafraîchir'}
              </button>
            </>
          )}
        </div>
      </header>

      {error && (
        <div className="banner error">{error}</div>
      )}

      {/* Connexion */}
      {step === 'connect' && (
        <section className="section connect-section">
          <h2>Connexion</h2>
          {getSessionId() && loading ? (
            <div className="loading">Vérification de la session…</div>
          ) : !status.ok ? (
            <div className="connect-riot">
              <p>Connecte-toi avec ton compte Riot pour voir ton MMR, la map, les joueurs et leur rang, et choisir ton agent pour la prochaine game.</p>
              <ol className="connect-steps">
                <li>Ouvre ce lien (sur ton téléphone ou PC) :</li>
              </ol>
              <div className="connect-primary">
                <button type="button" className="btn-connect" onClick={handleConnectClick}>
                  Se connecter avec Riot
                </button>
                <p className="connect-primary-hint">
                  Un nouvel onglet s'ouvre sur Riot. Connecte-toi. Si la page affiche une erreur 404, copie quand même l'URL complète de la barre d'adresse (avec le #…) et colle-la ci-dessous. Si tu as configuré REDIRECT_URI, tu reviendras directement ici après connexion.
                </p>
              </div>
              <button type="button" className="connect-fallback-toggle" onClick={() => setShowPasteFallback(!showPasteFallback)}>
                {showPasteFallback ? 'Masquer' : 'Connexion manuelle (coller l\'URL)'}
              </button>
              {showPasteFallback && (
              <>
              <div className="connect-url-row">
                <input type="text" readOnly value={loginUrl} className="connect-url-input" />
                <button type="button" className="btn-copy" onClick={() => navigator.clipboard?.writeText(loginUrl)}>Copier</button>
              </div>
              <ol start={2} className="connect-steps">
                <li>Connecte-toi avec ton compte Riot (et 2FA si activé).</li>
                <li>Après la redirection, copie l’URL complète de la page (avec le #…) et colle-la ci-dessous :</li>
              </ol>
              <div className="connect-paste-row">
                <input
                  type="text"
                  placeholder="https://playvalorant.com/opt_in#access_token=..."
                  value={pasteUrl}
                  onChange={e => setPasteUrl(e.target.value)}
                  className="connect-paste-input"
                />
                <button type="button" className="btn-confirm-connect" onClick={handleConnectWithPaste} disabled={connecting}>
                  {connecting ? 'Connexion…' : 'Valider'}
                </button>
              </div>
              </>
              )}
              <p className="connect-hint">Tu peux aussi lancer Valorant sur ce PC : le tracker utilisera le client automatiquement.</p>
            </div>
          ) : (
            <p className="connect-ok">Connecté. Chargement du profil…</p>
          )}
        </section>
      )}

      {/* Dashboard */}
      {step === 'dashboard' && (
        <>
          {status.ok && !mmr && loading && (
            <div className="loading">Chargement du profil…</div>
          )}

          {mmr && (
            <>
              {/* MMR */}
              <section className="section rank-section">
                <h2>Ton MMR</h2>
                {status.source === 'session' && (
                  <p className="source-badge">Compte Riot · utilisable sur téléphone</p>
                )}
                <div className="rank-card">
                  {getTierIconUrl(rank.tier) ? (
                    <img src={getTierIconUrl(rank.tier)} alt={getTierName(rank.tier)} className="rank-icon" />
                  ) : (
                    <div className="rank-icon placeholder" />
                  )}
                  <div className="rank-info">
                    <span className="rank-name">{getTierName(rank.tier)}</span>
                    <span className="rank-rr">{rank.rr} RR</span>
                  </div>
                </div>
              </section>

              {/* Agent pour la game */}
              <section className="section agent-section">
                <h2>Agent pour la prochaine game</h2>
                <p className="section-desc">Choisis l’agent que tu veux jouer ; ton choix est enregistré.</p>
                <AgentForGameSelector />
              </section>

              {/* Mon historique */}
              <section className="section">
                <h2>Mon historique</h2>
                <p className="section-desc">Clique sur une partie pour voir la map et les joueurs (rang, historique).</p>
                {updates?.Matches?.length > 0 ? (
                  <div className="matches-list">
                    {updates.Matches.filter(m => m.MatchID).map((match) => {
                      const rrChange = (match.RankedRatingEarned ?? 0) + (match.RankedRatingPerformanceBonus ?? 0);
                      const isWin = rrChange > 0;
                      const mapName = mapsReady ? getMapName(match.MapID) : (match.MapID || '—');
                      return (
                        <button
                          type="button"
                          key={match.MatchID}
                          className={`match-row ${isWin ? 'win' : 'loss'} ${selectedMatch?.matchInfo?.matchId === match.MatchID ? 'selected' : ''}`}
                          onClick={() => handleMatchClick(match.MatchID)}
                        >
                          <span className="match-result">{isWin ? 'Victoire' : 'Défaite'}</span>
                          <span className="match-map" title={match.MapID}>{mapName}</span>
                          <span className="match-rr">{rrChange >= 0 ? '+' : ''}{rrChange} RR</span>
                          <span className="match-tier">{getTierName(match.TierAfterUpdate)} ({match.RankedRatingAfterUpdate} RR)</span>
                          <span className="match-date">
                            {match.MatchStartTime
                              ? new Date(match.MatchStartTime).toLocaleDateString('fr-FR', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : '—'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="no-data">Aucune partie récente.</p>
                )}
              </section>

              {/* Détail de la partie : map + joueurs cliquables */}
              {selectedMatch && (
                <section className="section match-detail-section">
                  <h2>Détails de la partie</h2>
                  <MatchDetail
                    data={selectedMatch}
                    mapsReady={mapsReady}
                    onClose={() => { setSelectedMatch(null); setSelectedPlayer(null); }}
                    onPlayerClick={setSelectedPlayer}
                  />
                </section>
              )}

              {/* Profil d’un joueur (MMR + historique) */}
              {selectedPlayer && (
                <PlayerProfile
                  puuid={selectedPlayer.puuid}
                  gameName={selectedPlayer.gameName}
                  tagLine={selectedPlayer.tagLine}
                  onClose={() => setSelectedPlayer(null)}
                />
              )}

              <footer className="footer">
                Données via API non officielle · <a href="https://valapidocs.techchrism.me/" target="_blank" rel="noopener noreferrer">valapidocs.techchrism.me</a>
              </footer>
            </>
          )}
        </>
      )}
    </div>
  );
}

function MatchDetail({ data, mapsReady, onClose, onPlayerClick }) {
  const info = data?.matchInfo || {};
  const players = data?.players || [];
  const teams = data?.teams || [];
  const mapName = mapsReady ? getMapName(info.mapId) : info.mapId || '—';
  const mapSplash = getMapSplash(info.mapId);

  const blue = players.filter(p => p.teamId === 'Blue');
  const red = players.filter(p => p.teamId === 'Red');
  const blueWon = teams.find(t => t.teamId === 'Blue')?.won ?? false;
  const redWon = teams.find(t => t.teamId === 'Red')?.won ?? false;

  const handlePlayerClick = (p) => {
    onPlayerClick({
      puuid: p.subject,
      gameName: p.gameName,
      tagLine: p.tagLine,
    });
  };

  return (
    <div className="match-detail-card">
      <button type="button" className="match-detail-close" onClick={onClose}>Fermer</button>

      <div className="match-detail-map">
        {mapSplash && (
          <img src={mapSplash} alt={mapName} className="match-detail-map-splash" />
        )}
        <div className="match-detail-map-info">
          <span className="match-detail-map-name">{mapName}</span>
          {info.gameLengthMillis != null && (
            <span className="match-detail-duration">{Math.round(info.gameLengthMillis / 60000)} min</span>
          )}
        </div>
      </div>

      <div className="match-detail-meta">
        <span>{info.gameMode || 'Competitive'}</span>
        <span>{info.queueID ? 'Ranked' : 'Custom'}</span>
      </div>

      <div className="match-detail-teams">
        <div className={`team team-blue ${blueWon ? 'won' : ''}`}>
          <div className="team-label">Équipe bleue {blueWon && '✓'}</div>
          {blue.map(p => (
            <button
              type="button"
              key={p.subject}
              className="player-line clickable"
              onClick={() => handlePlayerClick(p)}
            >
              <span className="player-name">{p.gameName}#{p.tagLine}</span>
              {p.stats && (
                <span className="player-stats">
                  {p.stats.kills}/{p.stats.deaths}/{p.stats.assists} · {p.stats.score} pts
                </span>
              )}
              <span className="player-rank">{getTierName(p.competitiveTier)}</span>
              <span className="player-click-hint">Voir profil →</span>
            </button>
          ))}
        </div>
        <div className={`team team-red ${redWon ? 'won' : ''}`}>
          <div className="team-label">Équipe rouge {redWon && '✓'}</div>
          {red.map(p => (
            <button
              type="button"
              key={p.subject}
              className="player-line clickable"
              onClick={() => handlePlayerClick(p)}
            >
              <span className="player-name">{p.gameName}#{p.tagLine}</span>
              {p.stats && (
                <span className="player-stats">
                  {p.stats.kills}/{p.stats.deaths}/{p.stats.assists} · {p.stats.score} pts
                </span>
              )}
              <span className="player-rank">{getTierName(p.competitiveTier)}</span>
              <span className="player-click-hint">Voir profil →</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;
