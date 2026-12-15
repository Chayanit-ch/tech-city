import { lazy, Suspense, useEffect } from "react";
import { useGameStore } from "./store/gameStore";
import LandingScreen from "./components/ui/LandingScreen";
import TutorialScreen from "./components/ui/TutorialScreen";
import GameScreen from "./scenes/GameScreen";
import ResultScreen from "./components/ui/ResultScreen";
import LeaderboardScreen from "./components/ui/LeaderboardScreen";
import AdminScreen from "./components/ui/AdminScreen";
import CodexScreen from "./components/ui/CodexScreen";

const HostPage = lazy(() => import("./pages/HostPage"));
const ScreenPage = lazy(() => import("./pages/ScreenPage"));

function App() {
  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);
  const setRoomCode = useGameStore((s) => s.setRoomCode);
  const hasRun = useGameStore((s) => s.runContent !== null);
  const path = window.location.pathname;

  useEffect(() => {
    if (window.location.hash === "#admin") setScreen("admin");
    const params = new URLSearchParams(window.location.search);
    const room = params.get("room");
    if (room) setRoomCode(room.trim().toUpperCase());
  }, [setScreen, setRoomCode]);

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

  return (
    <div className="w-full h-full relative overflow-hidden select-none">
      {screen === "landing" && <LandingScreen />}
      {screen === "tutorial" && <TutorialScreen />}
      {(screen === "game" || screen === "result" || (screen === "leaderboard" && hasRun)) && <GameScreen />}
      {screen === "result" && <ResultScreen />}
      {screen === "leaderboard" && <LeaderboardScreen />}
      {screen === "admin" && <AdminScreen />}
      {screen === "codex" && <CodexScreen />}
    </div>
  );
}

export default App;
