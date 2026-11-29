import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";

import LineupPlanner from "../components/LineupPlanner.jsx";
import MatchResults from "../components/MatchResults.jsx";
import MatchSetup from "../components/MatchSetup.jsx";
import RikishiCard from "../components/RikishiCard.jsx";
import { roster } from "../game/catalogue.js";
import { calculateBout, dealHand, RARITIES, rollD3 } from "../game/rules.js";

function blankSpirit() {
  return { cardId: "", stat: "attack", roll: null };
}

function MatchPreview({ match, onContinue }) {
  return (
    <section aria-labelledby="preview-title">
      <div className="page-heading match-heading">
        <div>
          <span className="eyebrow">Open preview</span>
          <h1 id="preview-title">Study the dealt rikishi</h1>
          <p>Both players may inspect every card now. Lineup planning becomes private next.</p>
        </div>
        <button className="button button-primary" type="button" onClick={onContinue}>
          <Eye size={17} /> Begin private planning
        </button>
      </div>

      {match.notice ? <p className="alert alert-warning">{match.notice}</p> : null}

      <div className="preview-columns">
        {match.hands.map((hand, playerIndex) => (
          <section key={match.players[playerIndex]}>
            <h2>{match.players[playerIndex]}</h2>
            <div className="match-card-grid">
              {hand.map((card) => <RikishiCard card={card} compact key={card.variantId} />)}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

function HandoverPanel({ player, onContinue }) {
  return (
    <section className="handover-panel" aria-labelledby="handover-title">
      <EyeOff size={38} aria-hidden="true" />
      <span className="eyebrow">Cards hidden</span>
      <h1 id="handover-title">Pass the screen to {player}</h1>
      <p>The first lineup is locked. Continue only after the next player has the screen.</p>
      <button className="button button-primary" type="button" onClick={onContinue}>
        I&apos;m {player} — set my lineup
      </button>
    </section>
  );
}

function LockedLineups({ match, onReveal }) {
  return (
    <section className="locked-panel" aria-labelledby="locked-title">
      <span className="eyebrow">Both lineups locked</span>
      <h1 id="locked-title">
        {match.totalRounds} {match.totalRounds === 1 ? "bout awaits" : "bouts await"}
      </h1>
      <p>Both players may return. Reveal every bout and the Fighting Spirit rolls together.</p>
      <div className="locked-cards" aria-hidden="true">
        {Array.from({ length: match.totalRounds * 2 }, (_, index) => (
          <div className="mini-card-back" key={index}>相撲</div>
        ))}
      </div>
      <button className="button button-primary" type="button" onClick={onReveal}>
        <Eye size={17} /> Reveal all bouts
      </button>
    </section>
  );
}

export default function MatchPage({ gameData, onAppendHistory }) {
  const {
    players = [],
    collections = {},
    canStartOfficialMatch,
    recordOfficialMatch,
    awardDailyWin,
  } = gameData;
  const [phase, setPhase] = useState("setup");
  const [error, setError] = useState("");
  const [match, setMatch] = useState(null);
  const [activePlayer, setActivePlayer] = useState(0);
  const [lineups, setLineups] = useState([[], []]);
  const [spirits, setSpirits] = useState([blankSpirit(), blankSpirit()]);
  const [result, setResult] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [phase]);

  function startMatch({ players, mode }) {
    setError("");
    if (players[0] === players[1]) {
      setError("Choose two different player profiles.");
      return;
    }
    if (mode === "official") {
      const availability = canStartOfficialMatch(players);
      if (!availability.allowed) {
        setError(availability.reason);
        return;
      }
    }

    const hands = players.map((player) => dealHand(collections[player], roster));
    const totalRounds = Math.min(hands[0].length, hands[1].length, 3);
    if (!totalRounds) {
      const emptyPlayer = players[hands[0].length ? 1 : 0];
      setError(`${emptyPlayer} needs at least one card. Open a Tournament Pack first.`);
      return;
    }
    if (mode === "official" && totalRounds < 3) {
      setError("Both players need at least three different rikishi for an official match.");
      return;
    }

    const notice = totalRounds < 3
      ? `This casual match has ${totalRounds} bout${totalRounds === 1 ? "" : "s"} because one collection has fewer than three playable rikishi.`
      : "";
    setMatch({ players, mode, hands, totalRounds, notice });
    setLineups([Array(totalRounds).fill(null), Array(totalRounds).fill(null)]);
    setSpirits([blankSpirit(), blankSpirit()]);
    setResult(null);
    setPhase("preview");
  }

  function updateLineup(nextLineup) {
    setLineups((current) => current.map((lineup, index) => index === activePlayer ? nextLineup : lineup));
  }

  function updateSpirit(nextSpirit) {
    setSpirits((current) => current.map((spirit, index) => index === activePlayer ? nextSpirit : spirit));
  }

  function confirmLineup() {
    if (activePlayer === 0) {
      setActivePlayer(1);
      setPhase("handover");
      return;
    }
    setPhase("locked");
  }

  function revealMatch() {
    const rolledSpirits = spirits.map((spirit) => ({ ...spirit, roll: rollD3() }));
    const points = [0, 0];
    const bouts = lineups[0].map((left, index) => {
      const right = lineups[1][index];
      const outcome = calculateBout(left, right, rolledSpirits[0], rolledSpirits[1]);
      if (outcome.winner) points[outcome.winner - 1] += 1;
      return { left, right, ...outcome };
    });
    const winner = points[0] === points[1] ? 0 : points[0] > points[1] ? 1 : 2;
    const winnerName = winner ? match.players[winner - 1] : "";

    let officialMessage = "";
    if (match.mode === "official") {
      try {
        recordOfficialMatch({ players: match.players, winner, boutPoints: points });
        officialMessage = "Official result recorded: 2 points for a win, 1 point each for a draw.";
      } catch (recordError) {
        officialMessage = `Official result could not be recorded: ${recordError.message}`;
      }
    }

    let rewardMessage = "";
    if (winnerName) {
      try {
        const reward = awardDailyWin(winnerName);
        rewardMessage = reward.awarded
          ? `${winnerName} earned today's victory Tournament Pack.`
          : `${winnerName} already claimed today's victory pack.`;
      } catch {
        rewardMessage = "The victory pack could not be saved.";
      }
    }

    const nextResult = {
      bouts,
      points,
      winner,
      winnerName,
      spirits: rolledSpirits,
      lineups,
      officialMessage,
      rewardMessage,
    };
    setSpirits(rolledSpirits);
    setResult(nextResult);
    onAppendHistory({
      players: match.players,
      winnerName,
      points,
      bouts: bouts.map((bout) => ({
        cards: [
          `${bout.left.name} · ${RARITIES[bout.left.rarity].label}`,
          `${bout.right.name} · ${RARITIES[bout.right.rarity].label}`,
        ],
        scores: [bout.leftScore, bout.rightScore],
        winner: bout.winner,
      })),
    });
    setPhase("result");
  }

  function resetMatch() {
    setPhase("setup");
    setError("");
    setMatch(null);
    setResult(null);
    setActivePlayer(0);
  }

  if (phase === "setup") {
    return (
      <MatchSetup
        players={players}
        canStartOfficialMatch={canStartOfficialMatch}
        error={error}
        onStart={startMatch}
      />
    );
  }
  if (phase === "preview") return <MatchPreview match={match} onContinue={() => { setActivePlayer(0); setPhase("lineup"); }} />;
  if (phase === "handover") return <HandoverPanel player={match.players[1]} onContinue={() => setPhase("lineup")} />;
  if (phase === "locked") return <LockedLineups match={match} onReveal={revealMatch} />;
  if (phase === "result") return <MatchResults match={match} result={result} onNewMatch={resetMatch} />;

  return (
    <LineupPlanner
      player={match.players[activePlayer]}
      hand={match.hands[activePlayer].slice(0, match.totalRounds)}
      lineup={lineups[activePlayer]}
      spirit={spirits[activePlayer]}
      onLineupChange={updateLineup}
      onSpiritChange={updateSpirit}
      onConfirm={confirmLineup}
    />
  );
}
