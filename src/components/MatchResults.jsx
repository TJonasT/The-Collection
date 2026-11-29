import { ArrowRight, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { Link } from "react-router-dom";

import RikishiCard from "./RikishiCard.jsx";

function spiritText(spirit, lineup) {
  const card = lineup.find((item) => item.variantId === spirit.cardId);
  return `${card?.name || "Rikishi"} +${spirit.roll} ${spirit.stat}`;
}

export default function MatchResults({ match, result, onNewMatch }) {
  return (
    <section aria-labelledby="result-title">
      <div className="result-hero">
        <Trophy size={32} aria-hidden="true" />
        <span className="eyebrow">Final result</span>
        <h1 id="result-title">{result.winnerName ? `${result.winnerName} wins` : "The match is a draw"}</h1>
        <p>{match.players[0]} {result.points[0]} · {result.points[1]} {match.players[1]}</p>
        {result.officialMessage ? <small>{result.officialMessage}</small> : null}
        {result.rewardMessage ? <small>{result.rewardMessage}</small> : null}
      </div>

      <div className="spirit-summary-grid">
        {result.spirits.map((spirit, index) => (
          <div key={match.players[index]}>
            <Sparkles size={16} />
            <span><strong>{match.players[index]}</strong>{spiritText(spirit, result.lineups[index])}</span>
          </div>
        ))}
      </div>

      <div className="bout-list">
        {result.bouts.map((bout, index) => (
          <article className="bout-result" key={index}>
            <div className="bout-title">
              <span>Bout {index + 1}</span>
              <strong>{bout.winner ? `${match.players[bout.winner - 1]} wins` : "Draw"}</strong>
            </div>
            <div className="bout-cards">
              <RikishiCard card={bout.left} compact />
              <div className="bout-score"><strong>{bout.leftScore}</strong><span>対</span><strong>{bout.rightScore}</strong></div>
              <RikishiCard card={bout.right} compact />
            </div>
          </article>
        ))}
      </div>

      <div className="button-row centered">
        <button className="button button-primary" type="button" onClick={onNewMatch}>
          <RotateCcw size={17} /> New match
        </button>
        <Link className="button button-secondary" to="/">
          Main menu <ArrowRight size={17} />
        </Link>
      </div>
    </section>
  );
}
