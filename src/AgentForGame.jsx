import { useState, useEffect } from 'react';
import { getAgentForGame, setAgentForGame } from './api';
import './AgentForGame.css';

const AGENTS_API = 'https://valorant-api.com/v1/agents?isPlayableCharacter=true';

export default function AgentForGameSelector() {
  const [agents, setAgents] = useState([]);
  const [selectedUuid, setSelectedUuid] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(AGENTS_API).then(r => r.json()).then(d => setAgents(d.data || [])),
      getAgentForGame().then(u => setSelectedUuid(u)),
    ]).finally(() => setLoading(false));
  }, []);

  const handleSelect = async (uuid) => {
    const next = selectedUuid === uuid ? null : uuid;
    setSelectedUuid(next);
    setSaving(true);
    try {
      await setAgentForGame(next);
    } finally {
      setSaving(false);
    }
  };

  if (loading && agents.length === 0) return <div className="agent-for-game-loading">Chargement des agents…</div>;

  return (
    <div className="agent-for-game">
      <p className="agent-for-game-label">Agent pour la prochaine game (choix enregistré)</p>
      <div className="agent-for-game-grid">
        {agents.map(a => (
          <button
            type="button"
            key={a.uuid}
            className={`agent-for-game-tile ${selectedUuid === a.uuid ? 'selected' : ''}`}
            onClick={() => handleSelect(a.uuid)}
            title={a.displayName}
          >
            <img src={a.displayIcon} alt={a.displayName} className="agent-for-game-icon" />
            <span className="agent-for-game-name">{a.displayName}</span>
          </button>
        ))}
      </div>
      {selectedUuid && (
        <p className="agent-for-game-hint">
          {agents.find(a => a.uuid === selectedUuid)?.displayName} sera ton choix pour la prochaine game.
          {saving && ' Enregistrement…'}
        </p>
      )}
    </div>
  );
}
