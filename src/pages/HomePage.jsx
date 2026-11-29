import { Album, History, Plus, RotateCcw, Swords, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import TournamentPanel from "../components/TournamentPanel.jsx";

function MatchHistory({ history, onClear }) {
  return (
    <section className="panel history-panel" aria-labelledby="history-title">
      <div className="section-heading">
        <div>
          <span className="eyebrow">This browser tab</span>
          <h2 id="history-title">Match history</h2>
        </div>
        <button
          className="button button-quiet"
          type="button"
          disabled={!history.length}
          onClick={onClear}
        >
          <Trash2 size={15} /> Clear
        </button>
      </div>

      {!history.length ? (
        <div className="empty-state">
          <History size={24} />
          <p>Completed matches will appear here until this tab is closed.</p>
        </div>
      ) : (
        <div className="history-list">
          {[...history].reverse().map((match) => (
            <details key={`${match.number}-${match.completedAt}`}>
              <summary>
                Match {match.number} · {match.winnerName || "Draw"} · {match.points[0]}–{match.points[1]}
              </summary>
              <div className="history-details">
                {match.bouts.map((bout, index) => (
                  <p key={`${bout.cards[0]}-${index}`}>
                    <strong>Bout {index + 1}:</strong> {bout.cards[0]} ({bout.scores[0]}) vs {bout.cards[1]} ({bout.scores[1]})
                  </p>
                ))}
              </div>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}

export default function HomePage({ gameData, history, onClearHistory }) {
  const { players = [], addPlayer, reset, standings, startTournament } = gameData;
  const [newPlayerName, setNewPlayerName] = useState("");
  const [message, setMessage] = useState("");

  function handleAddPlayer(event) {
    event.preventDefault();
    try {
      const player = addPlayer(newPlayerName);
      setNewPlayerName("");
      setMessage(`${player} now has a separate collection and three Tournament Packs.`);
    } catch (error) {
      setMessage(error.message || "The player could not be added.");
    }
  }

  function handleReset() {
    if (
      !window.confirm(
        "Reset every collection, profile, pack timer, and tournament result? This cannot be undone.",
      )
    ) return;
    reset();
    onClearHistory();
    setMessage("Game data reset. Player 1 and Player 2 each have three Tournament Packs.");
  }

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Aki Basho 2026</span>
          <h1>Build a stable. Set the bouts. Rule the dohyo.</h1>
          <p>
            Collect 42 rikishi, arrange a private three-bout lineup, and compete in casual or official tournament matches.
          </p>
          <div className="button-row">
            <Link className="button button-primary" to="/match">
              <Swords size={18} /> Start a match
            </Link>
            {players[0] ? (
              <Link className="button button-secondary" to={`/collections/${encodeURIComponent(players[0])}`}>
                <Album size={18} /> Open collections
              </Link>
            ) : null}
          </div>
        </div>
        <div className="hero-mark" aria-hidden="true">
          <span>大</span><span>相</span><span>撲</span>
        </div>
      </section>

      {message ? <p className="alert" role="status">{message}</p> : null}

      <section className="section-block" aria-labelledby="collections-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Player profiles</span>
            <h2 id="collections-title">Banzuke collections</h2>
          </div>
        </div>
        <div className="profile-grid">
          {players.map((player, index) => (
            <Link className="profile-card" to={`/collections/${encodeURIComponent(player)}`} key={player}>
              <span className="profile-number">{String(index + 1).padStart(2, "0")}</span>
              <span>
                <strong>{player}</strong>
                <small>View collection and open packs</small>
              </span>
              <Album size={20} />
            </Link>
          ))}
        </div>
        <form className="add-player-form" onSubmit={handleAddPlayer}>
          <label htmlFor="new-player">Add player</label>
          <div>
            <input
              id="new-player"
              value={newPlayerName}
              maxLength={24}
              placeholder="Player name"
              onChange={(event) => setNewPlayerName(event.target.value)}
            />
            <button className="button button-secondary" type="submit">
              <Plus size={17} /> Add profile
            </button>
          </div>
        </form>
      </section>

      <TournamentPanel standings={standings} onStartTournament={startTournament} />
      <MatchHistory history={history} onClear={onClearHistory} />

      <div className="danger-zone">
        <div>
          <strong>Reset local game data</strong>
          <p>Restores the two default players and removes collections and tournaments.</p>
        </div>
        <button className="button button-danger" type="button" onClick={handleReset}>
          <RotateCcw size={16} /> Reset data
        </button>
      </div>
    </>
  );
}
