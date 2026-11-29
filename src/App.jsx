import { useCallback, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import AppShell from "./components/AppShell.jsx";
import {
  awardDailyWin,
  canStartOfficialMatch,
  claimPack,
  createPlayer,
  getPackState,
  loadSnapshot,
  recordOfficialMatch,
  resetGameData,
  startTournament,
} from "./game/storage.js";
import CollectionPage from "./pages/CollectionPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import MatchPage from "./pages/MatchPage.jsx";

const HISTORY_KEY = "grand-sumo-selection.match-history.v1";

function readGameData() {
  try {
    return { snapshot: loadSnapshot(), error: null };
  } catch (error) {
    return { snapshot: null, error };
  }
}

function readHistory() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(HISTORY_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [dataState, setDataState] = useState(readGameData);
  const [history, setHistory] = useState(readHistory);

  const refresh = useCallback(() => {
    const nextState = readGameData();
    setDataState(nextState);
    return nextState.snapshot;
  }, []);

  function runAndRefresh(operation) {
    const result = operation();
    refresh();
    return result;
  }

  function appendHistory(match) {
    const entry = { ...match, number: history.length + 1, completedAt: Date.now() };
    const nextHistory = [...history, entry];
    sessionStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
    setHistory(nextHistory);
    return entry;
  }

  function clearHistory() {
    sessionStorage.removeItem(HISTORY_KEY);
    setHistory([]);
  }

  const gameData = {
    ...dataState.snapshot,
    storageError: dataState.error,
    refresh,
    addPlayer: (name) => runAndRefresh(() => createPlayer(name)),
    claimPack: (player, cardId, rarity) =>
      runAndRefresh(() => claimPack(player, cardId, rarity)),
    getPackState,
    awardDailyWin: (player) => runAndRefresh(() => awardDailyWin(player)),
    reset: () => runAndRefresh(resetGameData),
    startTournament: () => runAndRefresh(startTournament),
    canStartOfficialMatch,
    recordOfficialMatch: (match) => runAndRefresh(() => recordOfficialMatch(match)),
  };

  return (
    <AppShell players={gameData.players} storageError={gameData.storageError}>
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              gameData={gameData}
              history={history}
              onClearHistory={clearHistory}
            />
          }
        />
        <Route path="/collections/:playerName" element={<CollectionPage gameData={gameData} />} />
        <Route
          path="/match"
          element={<MatchPage gameData={gameData} onAppendHistory={appendHistory} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
