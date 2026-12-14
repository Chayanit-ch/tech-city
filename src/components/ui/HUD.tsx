import { useEffect, useState } from "react";
import { Pause, RotateCw, Volume2, VolumeX, Coins } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { MISSION_ZONES } from "../../systems/missionManager";
import { requestCameraReset } from "../../components/camera/CameraRig";
import { STARTING_BUDGET } from "../../data/buildings";
import { totalScore } from "../../systems/scoring";
import { setMusicMuted } from "../../utils/audio";

const MISSION_LABELS: Record<string, string> = {
  planner: "นักวางผังเมือง",
  puzzle: "ปริศนาเทคโนโลยี",
  detective: "นักสืบวิกฤต",
  future: "ตัดสินใจอนาคต",
};

export default function HUD() {
  const missions = useGameStore((s) => s.missions);
  const budget = useGameStore((s) => s.budget);
  const nearbyZoneId = useGameStore((s) => s.nearbyZoneId);
  const activeMission = useGameStore((s) => s.activeMission);
  const setPaused = useGameStore((s) => s.setPaused);
  const muted = useGameStore((s) => s.muted);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const startTime = useGameStore((s) => s.startTime);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  const elapsed = startTime ? Math.round((now - startTime) / 1000) : 0;
  const mm = Math.floor(elapsed / 60);
  const ss = elapsed % 60;
  const score = totalScore(missions);
  const completedCount = [missions.planner, missions.puzzle, missions.detective, missions.future].filter(
    (m) => m.completed
  ).length;

  const showBudget = !missions.planner.completed && (budget < STARTING_BUDGET || nearbyZoneId === "planner");
  const isMobile = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

  if (activeMission) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-20">
      {/* top bar */}
      <div className="absolute top-0 left-0 right-0 flex items-start justify-between p-3 sm:p-4 gap-2">
        <div className="glass-panel rounded-xl px-3 py-2 flex items-center gap-3 pointer-events-auto">
          <div className="flex flex-col">
            <span className="text-[10px] text-white/50 leading-none">คะแนนรวม</span>
            <span className="text-lg font-bold text-[#F5C76B] leading-tight tabular-nums">{score}/500</span>
          </div>
          <div className="w-px h-8 bg-white/15" />
          <div className="flex flex-col">
            <span className="text-[10px] text-white/50 leading-none">เวลา</span>
            <span className="text-sm font-semibold tabular-nums">
              {mm}:{ss.toString().padStart(2, "0")}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={() => {
              toggleMuted();
              setMusicMuted(!muted);
            }}
            className="w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-white/10"
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button
            onClick={requestCameraReset}
            className="w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-white/10"
            aria-label="รีเซ็ตกล้อง"
          >
            <RotateCw size={18} />
          </button>
          <button
            onClick={() => setPaused(true)}
            className="w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-white/10"
            aria-label="หยุดชั่วคราว"
          >
            <Pause size={18} />
          </button>
        </div>
      </div>

      {/* mission progress dots */}
      <div className="absolute top-20 sm:top-[4.5rem] left-1/2 -translate-x-1/2 glass-panel rounded-full px-4 py-2 flex items-center gap-2 pointer-events-auto">
        {(Object.keys(MISSION_LABELS) as (keyof typeof missions)[]).map((key) => {
          const m = missions[key];
          const zone = MISSION_ZONES.find((z) => z.id === key);
          return (
            <div
              key={key}
              className="w-3 h-3 rounded-full transition-all"
              style={{
                background: m.completed ? "#91D9C1" : nearbyZoneId === key ? zone?.color : "rgba(255,255,255,0.25)",
                boxShadow: nearbyZoneId === key && !m.completed ? `0 0 8px ${zone?.color}` : "none",
              }}
              title={MISSION_LABELS[key]}
            />
          );
        })}
        <span className="text-xs text-white/60 ml-1">{completedCount}/4 ภารกิจ</span>
      </div>

      {showBudget && (
        <div className="absolute top-36 sm:top-32 left-1/2 -translate-x-1/2 glass-panel rounded-full px-4 py-1.5 flex items-center gap-2 pointer-events-auto">
          <Coins size={16} className="text-[#F5C76B]" />
          <span className="text-sm font-semibold">{budget} TP</span>
        </div>
      )}

      {isMobile && <p className="sr-only">Mobile controls active</p>}
    </div>
  );
}
