export const RARITIES = Object.freeze({
  common: Object.freeze({ label: "Standard", bonus: 0, chance: 0.7 }),
  rare: Object.freeze({ label: "Rare", bonus: 1, chance: 0.24 }),
  "super-rare": Object.freeze({ label: "Super Rare", bonus: 2, chance: 0.06 }),
});

export const RARITY_ORDER = Object.freeze(["super-rare", "rare", "common"]);
export const PACK_INTERVAL_MS = 3 * 60 * 1000;
export const MAX_UNOPENED_PACKS = 3;
export const OFFICIAL_MATCH_LIMIT = 5;
export const DEFAULT_PLAYERS = Object.freeze(["Player 1", "Player 2"]);

export function variantId(cardId, rarity) {
  return `${cardId}:${rarity}`;
}

export function makeVariantCard(card, rarity) {
  const details = RARITIES[rarity];
  if (!details) throw new Error(`Unknown rarity: ${rarity}`);

  return {
    ...card,
    rarity,
    variantId: variantId(card.id, rarity),
    attack: card.attack + details.bonus,
    defence: card.defence + details.bonus,
  };
}

export function drawRarity(random = Math.random) {
  const roll = random();
  if (roll < RARITIES.common.chance) return "common";
  if (roll < RARITIES.common.chance + RARITIES.rare.chance) return "rare";
  return "super-rare";
}

export function ownedVariants(collection, catalogue) {
  return catalogue.flatMap((card) =>
    RARITY_ORDER.slice()
      .reverse()
      .filter((rarity) => (collection?.[variantId(card.id, rarity)] || 0) > 0)
      .map((rarity) => ({
        card: makeVariantCard(card, rarity),
        quantity: collection[variantId(card.id, rarity)],
      })),
  );
}

export function playableCards(collection, catalogue) {
  return catalogue.flatMap((card) => {
    const rarity = RARITY_ORDER.find(
      (candidate) => (collection?.[variantId(card.id, candidate)] || 0) > 0,
    );
    return rarity ? [makeVariantCard(card, rarity)] : [];
  });
}

export function dealHand(collection, catalogue, count = 3, random = Math.random) {
  const deck = playableCards(collection, catalogue);
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [deck[index], deck[swapIndex]] = [deck[swapIndex], deck[index]];
  }
  return deck.slice(0, count);
}

export function rollD3(random = Math.random) {
  return Math.floor(random() * 3) + 1;
}

function spiritBonus(card, spirit, stat) {
  if (!spirit || spirit.cardId !== card.variantId || spirit.stat !== stat) return 0;
  return spirit.roll || 0;
}

export function calculateBout(left, right, leftSpirit = null, rightSpirit = null) {
  const leftAttack = left.attack + spiritBonus(left, leftSpirit, "attack");
  const leftDefence = left.defence + spiritBonus(left, leftSpirit, "defence");
  const rightAttack = right.attack + spiritBonus(right, rightSpirit, "attack");
  const rightDefence = right.defence + spiritBonus(right, rightSpirit, "defence");
  const leftScore = leftAttack - rightDefence;
  const rightScore = rightAttack - leftDefence;

  return {
    leftScore,
    rightScore,
    winner: leftScore === rightScore ? 0 : leftScore > rightScore ? 1 : 2,
    stats: { leftAttack, leftDefence, rightAttack, rightDefence },
  };
}

export function defaultTournament() {
  return { number: 0, active: false, startedAt: null, matches: [] };
}

export function buildStandings(players, tournament) {
  const rows = Object.fromEntries(
    players.map((player) => [
      player,
      {
        player,
        points: 0,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        boutWins: 0,
        boutLosses: 0,
      },
    ]),
  );

  tournament.matches.forEach((match) => {
    const left = rows[match.players[0]];
    const right = rows[match.players[1]];
    if (!left || !right) return;

    left.played += 1;
    right.played += 1;
    left.boutWins += match.boutPoints[0];
    left.boutLosses += match.boutPoints[1];
    right.boutWins += match.boutPoints[1];
    right.boutLosses += match.boutPoints[0];

    if (match.winner === 0) {
      left.draws += 1;
      right.draws += 1;
      left.points += 1;
      right.points += 1;
    } else {
      const winner = match.winner === 1 ? left : right;
      const loser = match.winner === 1 ? right : left;
      winner.wins += 1;
      winner.points += 2;
      loser.losses += 1;
    }
  });

  return Object.values(rows).sort(
    (left, right) =>
      right.points - left.points ||
      right.boutWins - right.boutLosses - (left.boutWins - left.boutLosses) ||
      left.player.localeCompare(right.player),
  );
}

export function officialMatchAvailability(players, tournament, selectedPlayers) {
  if (!tournament.active) {
    return { allowed: false, reason: "Start a tournament before playing an official match." };
  }

  const rows = Object.fromEntries(
    buildStandings(players, tournament).map((row) => [row.player, row]),
  );
  const unavailable = selectedPlayers.find(
    (player) => !rows[player] || rows[player].played >= OFFICIAL_MATCH_LIMIT,
  );

  return unavailable
    ? {
        allowed: false,
        reason: `${unavailable} has already played all ${OFFICIAL_MATCH_LIMIT} official matches this tournament.`,
      }
    : { allowed: true, reason: "" };
}
