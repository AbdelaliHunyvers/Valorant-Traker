import { useState, useEffect } from 'react';
import './AgentSelect.css';

const AGENTS_API = 'https://valorant-api.com/v1/agents?isPlayableCharacter=true';

export default function AgentSelect({ initialSelected = [], onConfirm }) {
  const [agents, setAgents] = useState([]);
  const [selected, setSelected] = useState(new Set(initialSelected));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(AGENTS_API)
      .then(r => r.json())
      .then(data => {
        if (data?.data) setAgents(data.data);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const toggle = (uuid) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(uuid)) next.delete(uuid);
      else next.add(uuid);
      return next;
    });
  };

  const handleConfirm = () => {
    onConfirm(Array.from(selected));
  };

  if (loading) return <div className="agent-select-loading">Chargement des agents…</div>;
  if (error) return <div className="agent-select-error">Erreur: {error}</div>;

  return (
    <div className="agent-select">
      <p className="agent-select-intro">Choisis ton ou tes agents (main / préférés). Tu pourras les modifier plus tard.</p>
      <div className="agent-select-grid">
        {agents.map(a => (
          <button
            type="button"
            key={a.uuid}
            className={`agent-tile ${selected.has(a.uuid) ? 'selected' : ''}`}
            onClick={() => toggle(a.uuid)}
            title={a.displayName}
          >
            <img src={a.displayIcon} alt={a.displayName} className="agent-tile-icon" />
            <span className="agent-tile-name">{a.displayName}</span>
          </button>
        ))}
      </div>
      <div className="agent-select-actions">
        <button type="button" className="btn-skip" onClick={() => onConfirm([])}>
          Passer
        </button>
        <button type="button" className="btn-confirm" onClick={handleConfirm}>
          Valider ({selected.size} agent{selected.size !== 1 ? 's' : ''})
        </button>
      </div>
    </div>
  );
}
