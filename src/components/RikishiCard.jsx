import { RARITIES } from "../game/rules.js";

function RikishiArt({ image, imageFit = "contain", imagePosition = "center" }) {
  if (image) {
    return (
      <img
        src={image}
        alt=""
        style={{ objectFit: imageFit, objectPosition: imagePosition }}
      />
    );
  }

  return (
    <svg viewBox="0 0 240 180" aria-hidden="true">
      <ellipse cx="120" cy="156" rx="92" ry="14" fill="none" stroke="currentColor" opacity=".3" />
      <path d="M111 34 Q103 24 112 20 Q127 14 132 23 L126 33" fill="currentColor" />
      <ellipse cx="120" cy="45" rx="18" ry="21" fill="currentColor" />
      <path
        d="M101 63 Q77 65 65 88 L40 111 L50 123 L80 104 Q73 129 82 137 L67 154 L95 155 L111 137 L129 137 L146 155 L173 154 L158 136 Q167 120 158 103 L190 123 L201 111 L177 89 Q164 65 139 63 Q120 75 101 63Z"
        fill="currentColor"
      />
      <path d="M80 118 Q120 135 160 118 L157 135 Q120 145 83 135Z" fill="#f7eedb" />
      <path d="M112 127 L128 127 L127 143 L114 143Z" fill="currentColor" />
    </svg>
  );
}

function CardBody({ card, quantity, compact }) {
  return (
    <>
      <div className="rikishi-card-topline">
        <span>{card.series}</span>
        <strong title={card.rank}>{card.rankShort}</strong>
      </div>
      <div className="rikishi-art">
        <RikishiArt
          image={card.image}
          imageFit={card.imageFit}
          imagePosition={card.imagePosition}
        />
      </div>
      <div className="rikishi-card-body">
        <strong className="rikishi-name">{card.name}</strong>
        <span className="rikishi-kanji" lang="ja">
          {card.kanji}
        </span>
        <span className="rarity-label">{RARITIES[card.rarity]?.label || "Standard"}</span>
        <div className="rikishi-stats">
          <span>
            Attack <strong>{card.attack}</strong>
          </span>
          <span>
            Defence <strong>{card.defence}</strong>
          </span>
        </div>
        {quantity ? <span className="quantity-label">Owned ×{quantity}</span> : null}
        {compact ? null : <span className="rank-label">{card.rank}</span>}
      </div>
    </>
  );
}

export default function RikishiCard({
  card,
  quantity = 0,
  compact = false,
  selected = false,
  disabled = false,
  onSelect,
}) {
  const className = [
    "rikishi-card",
    `rarity-${card.rarity || "common"}`,
    compact ? "is-compact" : "",
    selected ? "is-selected" : "",
    disabled ? "is-disabled" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const label = `${card.name}, ${RARITIES[card.rarity]?.label || "Standard"}, attack ${card.attack}, defence ${card.defence}`;

  if (onSelect) {
    return (
      <button className={className} type="button" onClick={onSelect} disabled={disabled} aria-label={label}>
        <CardBody card={card} quantity={quantity} compact={compact} />
      </button>
    );
  }

  return (
    <article className={className} aria-label={label}>
      <CardBody card={card} quantity={quantity} compact={compact} />
    </article>
  );
}
