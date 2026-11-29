import { RotateCcw, Trophy } from "lucide-react";

import { OFFICIAL_MATCH_LIMIT } from "../game/rules.js";

export default function TournamentPanel({ standings, onStartTournament }) {
  const tournament = standings?.tournament;
  const rows = standings?.rows || [];

  function handleStartTournament() {
    const message = tournament?.active
      ? "Start a new tournament? This clears the current leaderboard and official-match records."
      : "Start a tournament? Official matches will begin counting toward the leaderboard.";
    if (window.confirm(message)) onStartTournament();
  }

  return (
    <section className="panel tournament-panel" aria-labelledby="tournament-title">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Official competition</span>
          <h2 id="tournament-title">
            {tournament?.active ? `Tournament ${tournament.number}` : "No active tournament"}
          </h2>
        </div>
        <button className="button button-secondary" type="button" onClick={handleStartTournament}>
          {tournament?.active ? <RotateCcw size={16} /> : <Trophy size={16} />}
          {tournament?.active ? "New tournament" : "Start tournament"}
        </button>
      </div>

      {tournament?.active ? (
        <>
          <p className="section-copy">
            Wins earn 2 points; draws earn 1 point per player. Each profile may play {OFFICIAL_MATCH_LIMIT} official matches.
          </p>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th>Points</th>
                  <th>Played</th>
                  <th>Bout diff.</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const difference = row.boutWins - row.boutLosses;
                  return (
                    <tr key={row.player}>
                      <td>{index + 1}</td>
                      <td>{row.player}</td>
                      <td><strong>{row.points}</strong></td>
                      <td>{row.played} / {OFFICIAL_MATCH_LIMIT}</td>
                      <td>{difference > 0 ? "+" : ""}{difference}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="empty-state">
          <Trophy size={24} />
          <p>Start a tournament when the group is ready for official matches.</p>
        </div>
      )}
    </section>
  );
}
