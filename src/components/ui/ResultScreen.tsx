import { useEffect, useState } from "react";
import { Trophy, RotateCcw, Home, Building2 } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { getGrade, MISSION_MAX, TOTAL_MAX, totalScore } from "../../systems/scoring";
import { submitScore } from "../../services/leaderboardService";
import { playSfx } from "../../utils/audio";

const MISSION_LABELS: { key: "planner" | "puzzle" | "detective" | "future"; label: string }[] = [
  { key: "planner", label: "นักวางผังเมือง" },
  { key: "puzzle", label: "ปริศนาเทคโนโลยี" },
  { key: "detective", label: "นักสืบวิกฤต" },
  { key: "future", label: "ตัดสินใจอนาคต" },
];

export default function ResultScreen() {
  const missions = useGameStore((s) => s.missions);
  const nickname = useGameStore((s) => s.nickname);
  const elapsedSeconds = useGameStore((s) => s.elapsedSeconds);
  const setScreen = useGameStore((s) => s.setScreen);
  const resetGame = useGameStore((s) => s.resetGame);
  const setLastLeaderboardRank = useGameStore((s) => s.setLastLeaderboardRank);
  const muted = useGameStore((s) => s.muted);

  const score = totalScore(missions);
  const grade = getGrade(score);
  const time = elapsedSeconds();
  const [displayScore, setDisplayScore] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    playSfx("celebrate", muted);
    const duration = 1200;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setDisplayScore(Math.round(score * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (submitted) return;
    setSubmitted(true);
    submitScore({
      nickname: nickname || "ผู้เล่นนิรนาม",
      score,
      timeSeconds: time,
      missionScores: {
        planner: missions.planner.score,
        puzzle: missions.puzzle.score,
        detective: missions.detective.score,
        future: missions.future.score,
      },
    }).then(({ rank }) => setLastLeaderboardRank(rank));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mm = Math.floor(time / 60);
  const ss = time % 60;

  return (
    <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#101B35] via-[#16224a] to-[#101B35] flex flex-col items-center justify-start px-4 py-8 overflow-y-auto">
      <div className="flex flex-col items-center animate-popIn">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#F5C76B] to-[#39C6D8] flex items-center justify-center shadow-lg shadow-cyan-500/30 mb-3">
          <Trophy size={36} className="text-[#101B35]" />
        </div>
        <p className="text-white/60 text-sm">{nickname}</p>
        <h2 className="text-xl font-bold text-[#F5C76B] tracking-wide mt-1">{grade.titleTh}</h2>
        <p className="text-white/40 text-xs uppercase tracking-[0.2em]">{grade.title}</p>
      </div>

      <div className="mt-6 flex flex-col items-center">
        <div className="text-6xl sm:text-7xl font-extrabold tabular-nums bg-gradient-to-r from-[#39C6D8] to-[#8875E8] bg-clip-text text-transparent">
          {displayScore}
        </div>
        <p className="text-white/50 text-sm mt-1">จาก {TOTAL_MAX} คะแนน · เวลา {mm}:{ss.toString().padStart(2, "0")}</p>
      </div>

      <p className="max-w-md text-center text-sm text-white/75 mt-4 leading-relaxed glass-panel rounded-xl px-4 py-3">
        {grade.message}
      </p>

      <div className="w-full max-w-md mt-6 flex flex-col gap-2">
        {MISSION_LABELS.map(({ key, label }) => {
          const m = missions[key];
          const max = MISSION_MAX[key];
          const pct = Math.round((m.score / max) * 100);
          return (
            <div key={key} className="glass-panel rounded-lg px-4 py-2.5">
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium">{label}</span>
                <span className="text-[#91D9C1] font-semibold">
                  {m.score}/{max}
                </span>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#39C6D8] to-[#8875E8] transition-all duration-700"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="w-full max-w-md mt-6 flex flex-col sm:flex-row gap-2">
        <button
          onClick={() => {
            playSfx("click", muted);
            setScreen("game");
          }}
          className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
        >
          <Building2 size={16} /> ดูเมืองของฉัน
        </button>
        <button
          onClick={() => {
            playSfx("click", muted);
            setScreen("leaderboard");
          }}
          className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
        >
          <Trophy size={16} /> ดู Leaderboard
        </button>
      </div>
      <div className="w-full max-w-md mt-2 flex flex-col sm:flex-row gap-2">
        <button
          onClick={() => {
            playSfx("click", muted);
            resetGame();
            setScreen("game");
          }}
          className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-semibold flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition"
        >
          <RotateCcw size={16} /> เล่นอีกครั้ง
        </button>
        <button
          onClick={() => {
            playSfx("click", muted);
            resetGame();
            setScreen("landing");
          }}
          className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
        >
          <Home size={16} /> กลับหน้าหลัก
        </button>
      </div>
    </div>
  );
}
