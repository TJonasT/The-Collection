import { ArrowLeft, Gift, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";

import RikishiCard from "../components/RikishiCard.jsx";
import { roster } from "../game/catalogue.js";
import { drawRarity, makeVariantCard, ownedVariants, RARITIES } from "../game/rules.js";

function PackRevealDialog({ card, isRevealed, onAdvance }) {
  return (
    <div
      className="dialog-backdrop pack-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pack-dialog-title"
      tabIndex={0}
      onClick={onAdvance}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onAdvance();
        }
      }}
    >
      <div className="pack-dialog-content">
        <span className="eyebrow">Tournament Pack</span>
        <h2 id="pack-dialog-title">{isRevealed ? "New card revealed" : "Your card is waiting"}</h2>
        {isRevealed ? (
          <RikishiCard card={card} />
        ) : (
          <div className="card-back" aria-hidden="true"><span>大相撲</span></div>
        )}
        <p>{isRevealed ? "Click to add it to your collection." : "Click anywhere to turn it over."}</p>
      </div>
    </div>
  );
}

function packMessage(pack) {
  if (pack.timerPaused) {
    return `${pack.unopenedPacks} packs ready. The timer resumes after the total drops below 3.`;
  }
  const seconds = Math.ceil(pack.remainingMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const countdown = `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
  return pack.available
    ? `${pack.unopenedPacks} pack${pack.unopenedPacks === 1 ? "" : "s"} ready · next in ${countdown}`
    : `Next free Tournament Pack in ${countdown}`;
}

export default function CollectionPage({ gameData }) {
  const { playerName = "" } = useParams();
  const { players = [], collections = {}, getPackState, claimPack, refresh } = gameData;
  const player = players.find((name) => name === playerName);
  const [now, setNow] = useState(Date.now());
  const [pendingCard, setPendingCard] = useState(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setPendingCard(null);
    setIsRevealed(false);
    setMessage("");
    setNow(Date.now());
  }, [player]);

  const owned = useMemo(
    () => (player ? ownedVariants(collections[player], roster) : []),
    [collections, player],
  );
  const pack = player ? getPackState(player, now) : null;
  const distinctRikishi = new Set(owned.map(({ card }) => card.id)).size;
  const totalCards = owned.reduce((total, item) => total + item.quantity, 0);

  if (!player) return <Navigate to="/" replace />;

  function openPack() {
    if (!pack?.available) return;
    const baseCard = roster[Math.floor(Math.random() * roster.length)];
    setPendingCard(makeVariantCard(baseCard, drawRarity()));
    setIsRevealed(false);
    setMessage("");
  }

  function advancePack() {
    if (!isRevealed) {
      setIsRevealed(true);
      return;
    }
    try {
      const received = claimPack(player, pendingCard.id, pendingCard.rarity);
      setMessage(`Received ${received.card.name} · ${RARITIES[received.rarity].label}.`);
      setPendingCard(null);
      setIsRevealed(false);
      setNow(Date.now());
      refresh();
    } catch (error) {
      setMessage(error.message || "The pack could not be saved.");
      setPendingCard(null);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <Link className="back-link" to="/"><ArrowLeft size={15} /> Main menu</Link>
          <span className="eyebrow">Banzuke archive</span>
          <h1>{player}</h1>
          <p>{totalCards} card copies · {distinctRikishi} playable rikishi</p>
        </div>
        <button className="button button-primary" type="button" disabled={!pack?.available} onClick={openPack}>
          <Gift size={18} /> {pack?.available ? `Open pack (${pack.unopenedPacks})` : "Pack locked"}
        </button>
      </div>

      <div className="collection-toolbar">
        <p>{pack ? packMessage(pack) : ""}</p>
        <div className="player-switcher" aria-label="Player collections">
          <Users size={16} />
          {players.map((name) => (
            <Link
              className={name === player ? "is-active" : ""}
              key={name}
              to={`/collections/${encodeURIComponent(name)}`}
            >
              {name}
            </Link>
          ))}
        </div>
      </div>

      {message ? <p className="alert" role="status">{message}</p> : null}

      {owned.length ? (
        <div className="card-grid">
          {owned.map(({ card, quantity }) => (
            <RikishiCard card={card} quantity={quantity} key={card.variantId} />
          ))}
        </div>
      ) : (
        <div className="empty-state empty-state-large">
          <Gift size={30} />
          <h2>No cards yet</h2>
          <p>Open a Tournament Pack to begin this collection.</p>
        </div>
      )}

      {pendingCard ? (
        <PackRevealDialog card={pendingCard} isRevealed={isRevealed} onAdvance={advancePack} />
      ) : null}
    </>
  );
}
