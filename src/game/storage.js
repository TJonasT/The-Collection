import { roster } from "./catalogue.js";
import {
  buildStandings,
  DEFAULT_PLAYERS,
  defaultTournament,
  MAX_UNOPENED_PACKS,
  OFFICIAL_MATCH_LIMIT,
  PACK_INTERVAL_MS,
  RARITIES,
  officialMatchAvailability,
  variantId,
} from "./rules.js";

const STORAGE_KEYS = Object.freeze({
  collections: "banzuke.aki2026.collections.v1",
  rewards: "banzuke.aki2026.pack-rewards.v1",
  players: "banzuke.aki2026.players.v1",
  tournament: "banzuke.aki2026.tournament.v1",
});

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function readJson(key) {
  const raw = localStorage.getItem(key);
  return raw === null ? null : JSON.parse(raw);
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  return clone(value);
}

function today() {
  return new Date().toLocaleDateString("en-CA");
}

function defaultCollections(players = DEFAULT_PLAYERS) {
  return Object.fromEntries(players.map((player) => [player, {}]));
}

function newReward(now = Date.now(), unopenedPacks = MAX_UNOPENED_PACKS) {
  return {
    nextPackAt: unopenedPacks >= MAX_UNOPENED_PACKS ? 0 : now + PACK_INTERVAL_MS,
    unopenedPacks,
    dailyWinDate: "",
  };
}

function validatePlayerName(name) {
  const cleanName = String(name || "").trim().replace(/\s+/g, " ");
  if (!cleanName || cleanName.length > 24) {
    throw new Error("Use a player name between 1 and 24 characters.");
  }
  return cleanName;
}

export function getPlayers() {
  const saved = readJson(STORAGE_KEYS.players);
  if (saved === null) return [...DEFAULT_PLAYERS];
  if (
    !Array.isArray(saved) ||
    saved.length < 2 ||
    saved.some((name) => typeof name !== "string" || !name.trim())
  ) {
    throw new Error("Invalid player profile data.");
  }
  return saved;
}

export function loadCollections() {
  const players = getPlayers();
  const saved = readJson(STORAGE_KEYS.collections);
  if (saved === null) return writeJson(STORAGE_KEYS.collections, defaultCollections(players));
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
    throw new Error("Invalid collection data.");
  }

  let migrated = false;
  players.forEach((player) => {
    if (!saved[player] || typeof saved[player] !== "object" || Array.isArray(saved[player])) {
      saved[player] = {};
      migrated = true;
    }
  });

  Object.values(saved).forEach((collection) => {
    Object.entries(collection).forEach(([cardId, quantity]) => {
      if (!Number.isSafeInteger(quantity) || quantity < 0) {
        throw new Error("Invalid card quantity.");
      }
      if (!cardId.includes(":")) {
        const commonId = variantId(cardId, "common");
        collection[commonId] = (collection[commonId] || 0) + quantity;
        delete collection[cardId];
        migrated = true;
      }
    });
  });

  const allPlayers = [...new Set([...players, ...Object.keys(saved)])];
  if (allPlayers.length !== players.length) {
    writeJson(STORAGE_KEYS.players, allPlayers);
    migrated = true;
  }
  if (migrated) writeJson(STORAGE_KEYS.collections, saved);
  return saved;
}

function loadRewards() {
  const players = getPlayers();
  const saved = readJson(STORAGE_KEYS.rewards) || {};
  let changed = false;

  players.forEach((player) => {
    let reward = saved[player];
    if (reward && typeof reward.available === "boolean") {
      reward = {
        ...reward,
        unopenedPacks: reward.available ? 1 : 0,
      };
      delete reward.available;
      saved[player] = reward;
      changed = true;
    }
    if (!reward) {
      saved[player] = newReward();
      changed = true;
      return;
    }
    if (
      !Number.isSafeInteger(reward.nextPackAt) ||
      reward.nextPackAt < 0 ||
      !Number.isSafeInteger(reward.unopenedPacks) ||
      reward.unopenedPacks < 0 ||
      typeof reward.dailyWinDate !== "string"
    ) {
      throw new Error("Invalid pack reward data.");
    }
  });

  if (changed || readJson(STORAGE_KEYS.rewards) === null) {
    writeJson(STORAGE_KEYS.rewards, saved);
  }
  return saved;
}

export function getPackState(player, now = Date.now()) {
  const rewards = loadRewards();
  const reward = rewards[player];
  if (!reward) throw new Error("Unknown player.");

  if (reward.unopenedPacks < MAX_UNOPENED_PACKS && now >= reward.nextPackAt) {
    const missedIntervals = Math.floor((now - reward.nextPackAt) / PACK_INTERVAL_MS) + 1;
    const generatedPacks = Math.min(MAX_UNOPENED_PACKS - reward.unopenedPacks, missedIntervals);
    reward.unopenedPacks += generatedPacks;
    reward.nextPackAt =
      reward.unopenedPacks < MAX_UNOPENED_PACKS
        ? reward.nextPackAt + generatedPacks * PACK_INTERVAL_MS
        : 0;
    writeJson(STORAGE_KEYS.rewards, rewards);
  }

  return {
    unopenedPacks: reward.unopenedPacks,
    available: reward.unopenedPacks > 0,
    remainingMs:
      reward.unopenedPacks >= MAX_UNOPENED_PACKS
        ? 0
        : Math.max(0, reward.nextPackAt - now),
    timerPaused: reward.unopenedPacks >= MAX_UNOPENED_PACKS,
  };
}

export function createPlayer(name) {
  const cleanName = validatePlayerName(name);
  const players = getPlayers();
  if (players.some((player) => player.toLocaleLowerCase() === cleanName.toLocaleLowerCase())) {
    throw new Error("That player name already exists.");
  }

  const collections = loadCollections();
  collections[cleanName] = {};
  writeJson(STORAGE_KEYS.collections, collections);

  const rewards = loadRewards();
  rewards[cleanName] = newReward();
  writeJson(STORAGE_KEYS.rewards, rewards);
  writeJson(STORAGE_KEYS.players, [...players, cleanName]);
  return cleanName;
}

export function claimPack(player, cardId, rarity, now = Date.now()) {
  const card = roster.find((item) => item.id === cardId);
  if (!card) throw new Error("Unknown card.");
  if (!RARITIES[rarity]) throw new Error("Unknown rarity.");
  if (!getPackState(player, now).available) throw new Error("No unopened pack.");

  const collections = loadCollections();
  if (!collections[player]) throw new Error("Unknown player.");
  const ownedVariantId = variantId(card.id, rarity);
  collections[player][ownedVariantId] = (collections[player][ownedVariantId] || 0) + 1;
  writeJson(STORAGE_KEYS.collections, collections);

  const rewards = loadRewards();
  rewards[player].unopenedPacks -= 1;
  rewards[player].nextPackAt =
    rewards[player].unopenedPacks < MAX_UNOPENED_PACKS ? now + PACK_INTERVAL_MS : 0;
  writeJson(STORAGE_KEYS.rewards, rewards);
  return { card, rarity, variantId: ownedVariantId };
}

export function awardDailyWin(player) {
  const rewards = loadRewards();
  const reward = rewards[player];
  if (!reward) throw new Error("Unknown player.");
  if (reward.dailyWinDate === today()) return { awarded: false, reason: "already-claimed" };

  reward.dailyWinDate = today();
  reward.unopenedPacks += 1;
  if (reward.unopenedPacks >= MAX_UNOPENED_PACKS) reward.nextPackAt = 0;
  writeJson(STORAGE_KEYS.rewards, rewards);
  return { awarded: true, reason: "awarded", unopenedPacks: reward.unopenedPacks };
}

export function loadTournament() {
  const saved = readJson(STORAGE_KEYS.tournament);
  if (saved === null) return defaultTournament();
  if (
    !saved ||
    !Number.isSafeInteger(saved.number) ||
    saved.number < 0 ||
    typeof saved.active !== "boolean" ||
    !Array.isArray(saved.matches)
  ) {
    throw new Error("Invalid tournament data.");
  }
  return saved;
}

export function getStandings() {
  const tournament = loadTournament();
  return { tournament, rows: buildStandings(getPlayers(), tournament) };
}

export function startTournament(now = Date.now()) {
  const previous = loadTournament();
  return writeJson(STORAGE_KEYS.tournament, {
    number: previous.number + 1,
    active: true,
    startedAt: now,
    matches: [],
  });
}

export function canStartOfficialMatch(selectedPlayers) {
  return officialMatchAvailability(getPlayers(), loadTournament(), selectedPlayers);
}

export function recordOfficialMatch(match) {
  if (
    !Array.isArray(match.players) ||
    match.players.length !== 2 ||
    match.players[0] === match.players[1]
  ) {
    throw new Error("Invalid official match players.");
  }
  if (
    !Array.isArray(match.boutPoints) ||
    match.boutPoints.length !== 2 ||
    ![0, 1, 2].includes(match.winner)
  ) {
    throw new Error("Invalid official match result.");
  }

  const availability = canStartOfficialMatch(match.players);
  if (!availability.allowed) throw new Error(availability.reason);

  const tournament = loadTournament();
  tournament.matches.push({
    players: [...match.players],
    winner: match.winner,
    boutPoints: [...match.boutPoints],
    completedAt: Date.now(),
  });
  writeJson(STORAGE_KEYS.tournament, tournament);
  return getStandings();
}

export function resetGameData() {
  localStorage.removeItem(STORAGE_KEYS.players);
  localStorage.removeItem(STORAGE_KEYS.tournament);
  writeJson(STORAGE_KEYS.collections, defaultCollections());
  writeJson(
    STORAGE_KEYS.rewards,
    Object.fromEntries(DEFAULT_PLAYERS.map((player) => [player, newReward()])),
  );
}

export function loadSnapshot() {
  return {
    players: getPlayers(),
    collections: loadCollections(),
    standings: getStandings(),
  };
}

export { OFFICIAL_MATCH_LIMIT, PACK_INTERVAL_MS };
