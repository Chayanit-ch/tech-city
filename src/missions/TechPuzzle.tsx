import { useState } from "react";
import { Check, Sparkles as SparklesIcon, Puzzle } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { playSfx } from "../utils/audio";
import { MISSION_MAX } from "../systems/scoring";
import MissionShell from "./MissionShell";
import MissionIntro from "./MissionIntro";

interface DragState {
  techId: string;
  x: number;
  y: number;
}

export default function TechPuzzle() {
  const runContent = useGameStore((s) => s.runContent);
  const matches = useGameStore((s) => s.missions.puzzle.answer.matches);
  const completed = useGameStore((s) => s.missions.puzzle.completed);
  const score = useGameStore((s) => s.missions.puzzle.score);
  const setPuzzleGuess = useGameStore((s) => s.setPuzzleGuess);
  const confirmPuzzle = useGameStore((s) => s.confirmPuzzle);
  const setActiveMission = useGameStore((s) => s.setActiveMission);
  const startMissionTimer = useGameStore((s) => s.startMissionTimer);
  const pauseMissionTimer = useGameStore((s) => s.pauseMissionTimer);
  const muted = useGameStore((s) => s.muted);

  const [drag, setDrag] = useState<DragState | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(completed);
  const [introDone, setIntroDone] = useState(completed);
  const [targetOrder] = useState(() => {
    if (!runContent) return [];
    return [...runContent.techPairs].sort(() => Math.random() - 0.5);
  });

  const techPairs = runContent?.techPairs ?? [];
  if (!runContent) return null;

  const correctTechIds = new Set(Object.entries(matches).filter(([, v]) => v.correct).map(([k]) => k));
  const pool = techPairs.filter((p) => !correctTechIds.has(p.techId));
  const allCorrect = techPairs.length > 0 && techPairs.every((p) => correctTechIds.has(p.techId));

  const finish = () => {
    playSfx("complete", muted);
    pauseMissionTimer("puzzle");
    confirmPuzzle();
    setShowResult(true);
  };

  const handlePointerDown = (e: React.PointerEvent, techId: string) => {
    setDrag({ techId, x: e.clientX, y: e.clientY });
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ ...drag, x: e.clientX, y: e.clientY });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!drag) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const zoneEl = el?.closest<HTMLElement>("[data-dropzone]");
    const targetTechId = zoneEl?.dataset.dropzone;
    const targetPair = techPairs.find((t) => t.techId === targetTechId);

    if (targetPair) {
      const correct = setPuzzleGuess(drag.techId, targetPair.application.id);
      if (correct) {
        playSfx("success", muted);
      } else {
        playSfx("fail", muted);
        setShake(targetPair.techId);
        setTimeout(() => setShake(null), 400);
      }
    }
    setDrag(null);
  };

  if (!introDone) {
    return (
      <MissionIntro
        missionId="puzzle"
        icon={Puzzle}
        title="ศูนย์นวัตกรรมเทคโนโลยี"
        line="ลากชิปเทคโนโลยีด้านล่างไปวางบนการ์ดการใช้งานที่ตรงกันด้านบน จับคู่ให้ครบ 5 คู่"
        onDone={() => {
          startMissionTimer();
          setIntroDone(true);
        }}
      />
    );
  }

  if (showResult) {
    return (
      <MissionShell title="ศูนย์นวัตกรรมเทคโนโลยี" subtitle="สรุปผลภารกิจปริศนาเทคโนโลยี">
        <div className="flex flex-col items-center gap-3 py-6 px-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#8875E8] to-[#39C6D8] flex items-center justify-center">
            <Check size={28} />
          </div>
          <p className="text-3xl font-extrabold text-[#F5C76B]">
            {score}/{MISSION_MAX.puzzle}
          </p>
          <div className="w-full max-w-md flex flex-col gap-2 mt-2">
            {techPairs.map((t) => (
              <div key={t.techId} className="glass-panel rounded-lg p-3">
                <p className="text-xs text-[#91D9C1] font-semibold mb-1">
                  {t.label} · 📘 {t.reportRef}
                </p>
                <p className="text-xs text-white/70 leading-relaxed">{t.application.explanation}</p>
              </div>
            ))}
          </div>
          <button
            onClick={() => setActiveMission(null)}
            className="mt-2 px-8 py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold hover:brightness-110 active:scale-[0.98] transition"
          >
            กลับสู่เมือง
          </button>
        </div>
      </MissionShell>
    );
  }

  return (
    <MissionShell title="ศูนย์นวัตกรรมเทคโนโลยี" subtitle="ลากเทคโนโลยีไปจับคู่กับการใช้งานที่ถูกต้อง">
      <div className="flex-1 flex flex-col px-4 sm:px-6 pb-4 select-none">
        <div className="flex flex-wrap gap-3 justify-center mb-6 min-h-[88px]">
          {pool.map((pair) => (
            <div
              key={pair.techId}
              onPointerDown={(e) => handlePointerDown(e, pair.techId)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className="w-24 h-20 rounded-xl bg-gradient-to-br from-[#8875E8] to-[#4169E1] flex flex-col items-center justify-center font-bold cursor-grab active:cursor-grabbing shadow-lg touch-none text-center px-1"
              style={drag?.techId === pair.techId ? { opacity: 0.3 } : undefined}
            >
              <SparklesIcon size={16} className="mb-1" />
              {pair.label}
            </div>
          ))}
          {pool.length === 0 && <p className="text-white/40 text-sm flex items-center">จับคู่ครบทุกใบแล้ว!</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
          {targetOrder.map((pair) => {
            const matched = matches[pair.techId];
            const isCorrect = Boolean(matched?.correct);
            return (
              <div
                key={pair.techId}
                data-dropzone={pair.techId}
                className={`rounded-xl border-2 border-dashed p-4 flex flex-col items-center justify-center text-center gap-2 min-h-[110px] transition-all ${
                  isCorrect
                    ? "border-[#91D9C1] bg-[#91D9C1]/15"
                    : shake === pair.techId
                    ? "border-red-400 bg-red-400/10"
                    : "border-white/20 bg-white/[0.03]"
                }`}
              >
                {isCorrect && (
                  <span className="px-2 py-0.5 rounded-full bg-[#91D9C1] text-[#101B35] text-xs font-bold">
                    {pair.label}
                  </span>
                )}
                <p className="text-xs sm:text-sm text-white/80">{pair.application.text}</p>
              </div>
            );
          })}
        </div>

        <button
          onClick={finish}
          disabled={!allCorrect}
          className="mt-6 w-full py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.98] transition"
        >
          ยืนยันคำตอบ
        </button>
      </div>

      {drag && (
        <div
          className="fixed pointer-events-none w-24 h-20 rounded-xl bg-gradient-to-br from-[#8875E8] to-[#4169E1] flex flex-col items-center justify-center font-bold shadow-2xl z-50 text-center px-1"
          style={{ left: drag.x - 48, top: drag.y - 40 }}
        >
          <SparklesIcon size={16} className="mb-1" />
          {techPairs.find((t) => t.techId === drag.techId)?.label}
        </div>
      )}
    </MissionShell>
  );
}
