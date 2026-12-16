import { lazy, Suspense, useEffect, useRef } from "react";
import { useGameStore } from "./store/gameStore";
import { sendHeartbeat } from "./services/roomApi";
import LandingScreen from "./components/ui/LandingScreen";
import LobbyScreen from "./components/ui/LobbyScreen";
import TutorialScreen from "./components/ui/TutorialScreen";
import GameScreen from "./scenes/GameScreen";
import ResultScreen from "./components/ui/ResultScreen";
import LeaderboardScreen from "./components/ui/LeaderboardScreen";
import AdminScreen from "./components/ui/AdminScreen";
import CodexScreen from "./components/ui/CodexScreen";
import DebugOverlay from "./components/ui/DebugOverlay";
import EndGameReveal from "./components/ui/EndGameReveal";
import RoomStatusWatcher from "./components/ui/RoomStatusWatcher";
import RoomMenu from "./components/ui/RoomMenu";
import ToastBanner from "./components/ui/ToastBanner";

const HostPage = lazy(() => import("./pages/HostPage"));
const ScreenPage = lazy(() => import("./pages/ScreenPage"));
const AudioTestPage = lazy(() => import("./pages/AudioTestPage"));

const HEARTBEAT_INTERVAL_MS = 25_000;

function RoomHeartbeat() {
  const roomCode = useGameStore((s) => s.roomCode);
  const playerId = useGameStore((s) => s.playerId);
  const playerToken = useGameStore((s) => s.playerToken);
  const screen = useGameStore((s) => s.screen);

  useEffect(() => {
    if (!roomCode || !playerId || !playerToken) return;
    if (screen !== "lobby" && screen !== "game") return;
    const tick = () => void sendHeartbeat(roomCode, playerId, playerToken);
    tick();
    const t = setInterval(tick, HEARTBEAT_INTERVAL_MS);
    return () => clearInterval(t);
  }, [roomCode, playerId, playerToken, screen]);

  return null;
}

function App() {
  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);
  const setRoomCode = useGameStore((s) => s.setRoomCode);
  const restoreRoomSession = useGameStore((s) => s.restoreRoomSession);
  const hasRun = useGameStore((s) => s.runContent !== null);
  const roomCode = useGameStore((s) => s.roomCode);
  const path = window.location.pathname;
  const didInit = useRef(false);

  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    if (window.location.hash === "#admin") setScreen("admin");
    const params = new URLSearchParams(window.location.search);
    const room = params.get("room");

    const hadStoredSession = Boolean(useGameStore.getState().playerId);
    restoreRoomSession();
    if (useGameStore.getState().playerId && !hadStoredSession) {
      // A previous join was restored from this tab's sessionStorage — go
      // straight back to the lobby instead of making them join again.
      setScreen("lobby");
    } else if (room) {
      setRoomCode(room.trim().toUpperCase());
    }
    // A mission's score or the final submit may have failed to reach the
    // server last session (e.g. the player closed the tab mid-request) —
    // retry both automatically now instead of leaving them stuck silently.
    void useGameStore.getState().retryPendingProgress();
    void useGameStore.getState().retryPendingSubmit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (path === "/host") {
    return (
      <Suspense fallback={null}>
        <HostPage />
      </Suspense>
    );
  }
  if (path === "/screen") {
    return (
      <Suspense fallback={null}>
        <ScreenPage />
      </Suspense>
    );
  }
  if (path === "/audio-test") {
    return (
      <Suspense fallback={null}>
        <AudioTestPage />
      </Suspense>
    );
  }

  const showRoomMenu = Boolean(roomCode) && ["lobby", "game", "result", "ended"].includes(screen);

  return (
    <div className="w-full h-full relative overflow-hidden select-none">
      <RoomHeartbeat />
      <RoomStatusWatcher />
      {screen === "landing" && <LandingScreen />}
      {screen === "lobby" && <LobbyScreen />}
      {screen === "tutorial" && <TutorialScreen />}
      {(screen === "game" || screen === "result" || (screen === "leaderboard" && hasRun)) && <GameScreen />}
      {screen === "result" && <ResultScreen />}
      {screen === "ended" && <EndGameReveal />}
      {screen === "leaderboard" && <LeaderboardScreen />}
      {screen === "admin" && <AdminScreen />}
      {screen === "codex" && <CodexScreen />}
      {showRoomMenu && <RoomMenu />}
      <ToastBanner />
      <DebugOverlay />
    </div>
  );
}

export default App;
