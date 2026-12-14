import { useEffect } from "react";
import { useGameStore } from "./store/gameStore";
import LandingScreen from "./components/ui/LandingScreen";
import TutorialScreen from "./components/ui/TutorialScreen";
import GameScreen from "./scenes/GameScreen";
import ResultScreen from "./components/ui/ResultScreen";
import LeaderboardScreen from "./components/ui/LeaderboardScreen";
import AdminScreen from "./components/ui/AdminScreen";

function App() {
  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);

  useEffect(() => {
    if (window.location.hash === "#admin") setScreen("admin");
  }, [setScreen]);

  return (
    <div className="w-full h-full relative overflow-hidden select-none">
      {screen === "landing" && <LandingScreen />}
      {screen === "tutorial" && <TutorialScreen />}
      {(screen === "game" || screen === "result") && <GameScreen />}
      {screen === "result" && <ResultScreen />}
      {screen === "leaderboard" && <LeaderboardScreen />}
      {screen === "admin" && <AdminScreen />}
    </div>
  );
}

export default App;
