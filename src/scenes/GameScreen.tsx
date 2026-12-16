import { Suspense, useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import CityScene from "./CityScene";
import HUD from "../components/ui/HUD";
import MobileControls from "../components/ui/MobileControls";
import PauseMenu from "../components/ui/PauseMenu";
import { useGameStore } from "../store/gameStore";
import CityPlanner from "../missions/CityPlanner";
import TechPuzzle from "../missions/TechPuzzle";
import CrisisDetective from "../missions/CrisisDetective";
import FutureDecision from "../missions/FutureDecision";
import KnowledgeRush from "../missions/KnowledgeRush";
import { resumeAudio, playMusic } from "../utils/audio";
import { MISSION_ORDER } from "../types";

const MISSION_COMPONENTS: Record<string, React.ComponentType> = {
  planner: CityPlanner,
  puzzle: TechPuzzle,
  detective: CrisisDetective,
  future: FutureDecision,
  rush: KnowledgeRush,
};

export default function GameScreen() {
  const screen = useGameStore((s) => s.screen);
  const activeMission = useGameStore((s) => s.activeMission);
  const paused = useGameStore((s) => s.paused);
  const setPaused = useGameStore((s) => s.setPaused);
  const endRun = useGameStore((s) => s.endRun);
  const submitResult = useGameStore((s) => s.submitResult);
  const missions = useGameStore((s) => s.missions);
  const finalScore = useGameStore((s) => s.finalScore);
  const finaleActive = useGameStore((s) => s.finaleActive);
  const setFinaleActive = useGameStore((s) => s.setFinaleActive);
  const submitting = useGameStore((s) => s.submitting);
  const leaderboardMode = useGameStore((s) => s.leaderboardMode);
  const setScreen = useGameStore((s) => s.setScreen);
  const musicMuted = useGameStore((s) => s.musicMuted);
  const lowPerfMode = useGameStore((s) => s.lowPerfMode);
  const setLowPerfMode = useGameStore((s) => s.setLowPerfMode);
  const finaleTriggered = useRef(false);

  useEffect(() => {
    resumeAudio();
  }, []);

  useEffect(() => {
    playMusic(activeMission ? "mission" : "city", musicMuted);
  }, [activeMission, musicMuted]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!activeMission) setPaused(!paused);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMission, paused]);

  useEffect(() => {
    const allDone = MISSION_ORDER.every((id) => missions[id].completed);
    if (allDone && !finaleTriggered.current && finalScore === null) {
      finaleTriggered.current = true;
      endRun();
      const t1 = setTimeout(() => setFinaleActive(true), 600);
      const t2 = setTimeout(() => {
        submitResult().finally(() => {
          setFinaleActive(false);
          setScreen("result");
        });
      }, 600 + 3400);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [missions, setFinaleActive, endRun, submitResult, setScreen, finalScore]);

  const ActiveMissionComponent = activeMission ? MISSION_COMPONENTS[activeMission] : null;

  return (
    <div className="absolute inset-0 z-0 bg-[#A9D8EE]">
      <div className="absolute inset-0 z-0">
        <Canvas
          shadows={lowPerfMode ? false : "soft"}
          camera={{ fov: 30, near: 1, far: 250 }}
          dpr={lowPerfMode ? 1.25 : 1.5}
          gl={{ preserveDrawingBuffer: true, antialias: !lowPerfMode }}
          // A mission overlay or the pause menu fully covers the 3D view, so
          // stop rendering it entirely instead of wasting battery/GPU on a
          // city nobody can see behind a full-screen panel.
          frameloop={activeMission || paused ? "never" : "always"}
        >
          <PerformanceMonitor onDecline={() => setLowPerfMode(true)} />
          <Suspense fallback={null}>
            <CityScene lowPerfMode={lowPerfMode} />
          </Suspense>
        </Canvas>
      </div>

      {screen === "game" && (
        <>
          <HUD />
          <MobileControls />

          {ActiveMissionComponent && <ActiveMissionComponent />}

          {paused && !activeMission && <PauseMenu />}
        </>
      )}

      {finaleActive && (
        <div className="absolute inset-0 z-40 flex items-end justify-center pb-16 pointer-events-none">
          <div className="glass-panel rounded-2xl px-6 py-4 text-center animate-fadeIn">
            <p className="text-lg font-bold text-[#F5C76B]">ภารกิจสำเร็จครบทั้งหมด!</p>
            <p className="text-sm text-white/70 mt-1">
              {leaderboardMode === "cloud" && submitting ? "กำลังส่งคะแนน…" : "กำลังพาคุณชมเมืองที่คุณสร้างขึ้น..."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
