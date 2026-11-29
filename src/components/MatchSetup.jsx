import { ShieldCheck, Swords } from "lucide-react";
import { useMemo, useState } from "react";

export default function MatchSetup({ players = [], canStartOfficialMatch, error, onStart }) {
  const [leftPlayer, setLeftPlayer] = useState(players[0] || "");
  const [rightPlayer, setRightPlayer] = useState(players[1] || players[0] || "");
  const [mode, setMode] = useState("casual");

  const availability = useMemo(
    () => canStartOfficialMatch([leftPlayer, rightPlayer]),
    [canStartOfficialMatch, leftPlayer, rightPlayer],
  );

  function handleSubmit(event) {
    event.preventDefault();
    onStart({ players: [leftPlayer, rightPlayer], mode });
  }

  return (
    <section className="match-setup panel" aria-labelledby="match-setup-title">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Three-bout match</span>
          <h1 id="match-setup-title">Choose the contenders</h1>
          <p>Select two profiles, then decide whether the result belongs on the tournament table.</p>
        </div>
        <Swords className="section-icon" size={36} aria-hidden="true" />
      </div>

      <form onSubmit={handleSubmit}>
        <div className="match-player-fields">
          <label>
            Left side
            <select value={leftPlayer} onChange={(event) => setLeftPlayer(event.target.value)}>
              {players.map((player) => <option key={player}>{player}</option>)}
            </select>
          </label>
          <span className="versus-mark" aria-hidden="true">対</span>
          <label>
            Right side
            <select value={rightPlayer} onChange={(event) => setRightPlayer(event.target.value)}>
              {players.map((player) => <option key={player}>{player}</option>)}
            </select>
          </label>
        </div>

        <fieldset className="match-mode-fields">
          <legend>Match type</legend>
          <label className={mode === "casual" ? "is-selected" : ""}>
            <input
              type="radio"
              name="match-mode"
              value="casual"
              checked={mode === "casual"}
              onChange={() => setMode("casual")}
            />
            <span><strong>Casual</strong><small>Practice without changing standings</small></span>
          </label>
          <label className={mode === "official" ? "is-selected" : ""}>
            <input
              type="radio"
              name="match-mode"
              value="official"
              checked={mode === "official"}
              onChange={() => setMode("official")}
            />
            <ShieldCheck size={20} />
            <span><strong>Official</strong><small>Count this result in the active tournament</small></span>
          </label>
        </fieldset>

        {mode === "official" && !availability.allowed ? (
          <p className="alert alert-warning" role="status">{availability.reason}</p>
        ) : null}
        {error ? <p className="alert alert-error" role="alert">{error}</p> : null}

        <button className="button button-primary" type="submit">
          Deal the rikishi <Swords size={17} />
        </button>
      </form>
    </section>
  );
}
