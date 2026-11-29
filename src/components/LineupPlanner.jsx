import { Check, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

import RikishiCard from "./RikishiCard.jsx";

export default function LineupPlanner({
  player,
  hand,
  lineup,
  spirit,
  onLineupChange,
  onSpiritChange,
  onConfirm,
}) {
  const [selectedCardId, setSelectedCardId] = useState(null);
  const selectedCard = hand.find((card) => card.variantId === selectedCardId);
  const ready = lineup.every(Boolean) && spirit.cardId;
  const assignedBouts = useMemo(
    () => Object.fromEntries(lineup.filter(Boolean).map((card, index) => [card.variantId, index + 1])),
    [lineup],
  );

  function placeSelectedCard(slotIndex) {
    if (!selectedCard) return;
    const nextLineup = [...lineup];
    const currentIndex = nextLineup.findIndex((card) => card?.variantId === selectedCard.variantId);
    const displacedCard = nextLineup[slotIndex];
    nextLineup[slotIndex] = selectedCard;
    if (currentIndex >= 0 && currentIndex !== slotIndex) nextLineup[currentIndex] = displacedCard || null;
    onLineupChange(nextLineup);
    setSelectedCardId(null);
  }

  return (
    <section aria-labelledby="lineup-title">
      <div className="page-heading match-heading">
        <div>
          <span className="eyebrow">Private lineup</span>
          <h1 id="lineup-title">{player}, set your bouts</h1>
          <p>The other player should look away. Select a card, then choose its bout slot.</p>
        </div>
      </div>

      <div className="lineup-layout">
        <div>
          <h2>Your hand</h2>
          <div className="match-card-grid">
            {hand.map((card) => (
              <div className="lineup-card-wrap" key={card.variantId}>
                {assignedBouts[card.variantId] ? (
                  <span className="assigned-badge">Bout {assignedBouts[card.variantId]}</span>
                ) : null}
                <RikishiCard
                  card={card}
                  compact
                  selected={selectedCardId === card.variantId}
                  onSelect={() => setSelectedCardId(card.variantId)}
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2>Bout order</h2>
          <div className="lineup-slots">
            {lineup.map((card, index) => (
              <button
                className={card ? "lineup-slot is-filled" : "lineup-slot"}
                type="button"
                key={index}
                onClick={() => {
                  if (selectedCard) placeSelectedCard(index);
                  else if (card) setSelectedCardId(card.variantId);
                }}
              >
                <span>Bout {index + 1}</span>
                {card ? <strong>{card.name}</strong> : <em>{selectedCard ? "Place selected rikishi" : "Select a card first"}</em>}
              </button>
            ))}
          </div>

          <fieldset className="spirit-picker">
            <legend><Sparkles size={15} /> Fighting Spirit</legend>
            <p>Choose one rikishi to receive a hidden d3 boost.</p>
            <label>
              Rikishi
              <select
                value={spirit.cardId}
                onChange={(event) => onSpiritChange({ ...spirit, cardId: event.target.value })}
              >
                <option value="">Choose rikishi</option>
                {lineup.filter(Boolean).map((card) => (
                  <option value={card.variantId} key={card.variantId}>{card.name}</option>
                ))}
              </select>
            </label>
            <label>
              Boost
              <select
                value={spirit.stat}
                onChange={(event) => onSpiritChange({ ...spirit, stat: event.target.value })}
              >
                <option value="attack">Attack</option>
                <option value="defence">Defence</option>
              </select>
            </label>
          </fieldset>

          <button className="button button-primary full-width" type="button" disabled={!ready} onClick={onConfirm}>
            <Check size={17} /> Lock {player}&apos;s lineup
          </button>
        </div>
      </div>
    </section>
  );
}
