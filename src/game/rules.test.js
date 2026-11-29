import { describe, expect, it } from "vitest";

import {
  buildStandings,
  calculateBout,
  dealHand,
  defaultTournament,
  drawRarity,
  makeVariantCard,
  officialMatchAvailability,
} from "./rules.js";

const card = {
  id: "example",
  name: "Example",
  attack: 80,
  defence: 82,
};

describe("card rules", () => {
  it("applies rarity bonuses without mutating the catalogue card", () => {
    const rare = makeVariantCard(card, "rare");
    expect(rare.attack).toBe(81);
    expect(rare.defence).toBe(83);
    expect(card.attack).toBe(80);
  });

  it("draws rarities at the documented boundaries", () => {
    expect(drawRarity(() => 0)).toBe("common");
    expect(drawRarity(() => 0.7)).toBe("rare");
    expect(drawRarity(() => 0.94)).toBe("super-rare");
  });

  it("deals only the strongest owned version of a rikishi", () => {
    const hand = dealHand(
      { "example:common": 2, "example:super-rare": 1 },
      [card],
      3,
      () => 0,
    );
    expect(hand).toHaveLength(1);
    expect(hand[0].rarity).toBe("super-rare");
  });

  it("adds Fighting Spirit only to its selected card and stat", () => {
    const left = makeVariantCard(card, "common");
    const right = makeVariantCard({ ...card, id: "other" }, "common");
    const result = calculateBout(
      left,
      right,
      { cardId: left.variantId, stat: "attack", roll: 3 },
      null,
    );
    expect(result.leftScore).toBe(1);
    expect(result.rightScore).toBe(-2);
    expect(result.winner).toBe(1);
  });
});

describe("tournament rules", () => {
  it("awards two points for a win and one for a draw", () => {
    const tournament = {
      ...defaultTournament(),
      active: true,
      matches: [
        { players: ["A", "B"], winner: 1, boutPoints: [2, 1] },
        { players: ["A", "B"], winner: 0, boutPoints: [1, 1] },
      ],
    };
    const rows = buildStandings(["A", "B"], tournament);
    expect(rows[0]).toMatchObject({ player: "A", points: 3, played: 2, wins: 1, draws: 1 });
    expect(rows[1]).toMatchObject({ player: "B", points: 1, losses: 1, draws: 1 });
  });

  it("requires an active tournament for official matches", () => {
    expect(officialMatchAvailability(["A", "B"], defaultTournament(), ["A", "B"])).toMatchObject({
      allowed: false,
    });
  });
});
