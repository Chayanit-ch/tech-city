import { useRef, useState } from "react";
import { ArrowLeft, Check, Sparkles as SparklesIcon } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { PUZZLE_ITEMS, PUZZLE_TARGETS } from "../data/missions";
import { playSfx } from "../utils/audio";
import { MISSION_MAX } from "../systems/scoring";

interface DragState {
  techId: string;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
}

export default function TechPuzzle() {
  const matches = useGameStore((s) => s.missions.puzzle.matches);
  const completed = useGameStore((s) => s.missions.puzzle.completed);
  const score = useGameStore((s) => s.missions.puzzle.score);
  const setPuzzleMatch = useGameStore((s) => s.setPuzzleMatch);
  const confirmPuzzle = useGameStore((s) => s.confirmPuzzle);
  const setActiveMission = useGameStore((s) => s.setActiveMission);
  const muted = useGameStore((s) => s.muted);

  const [drag, setDrag] = useState<DragState | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(completed);
  const containerRef = useRef<HTMLDivElement>(null);

  const placedTechIds = new Set(Object.values(matches));
  const pool = PUZZLE_ITEMS.filter((item) => !placedTechIds.has(item.id));
  const allCorrect = PUZZLE_TARGETS.every((t) => matches[t.id] === t.matchId);

  const finish = () => {
    playSfx("complete", muted);
    confirmPuzzle();
    setShowResult(true);
  };

  const handlePointerDown = (e: React.PointerEvent, techId: string) => {
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    setDrag({
      techId,
      x: e.clientX,
      y: e.clientY,
      offsetX: e.clientX - rect.left - rect.width / 2,
      offsetY: e.clientY - rect.top - rect.height / 2,
    });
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
    const targetId = zoneEl?.dataset.dropzone;
    const target = PUZZLE_TARGETS.find((t) => t.id === targetId);

    if (target) {
      if (target.matchId === drag.techId) {
        playSfx("success", muted);
        setPuzzleMatch(target.id, drag.techId);
      } else {
        playSfx("fail", muted);
        setShake(target.id);
        setTimeout(() => setShake(null), 400);
      }
    }
    setDrag(null);
  };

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
            {PUZZLE_TARGETS.map((t) => (
              <div key={t.id} className="glass-panel rounded-lg p-3">
                <p className="text-xs text-[#91D9C1] font-semibold mb-1">
                  {PUZZLE_ITEMS.find((i) => i.id === t.matchId)?.label}
                </p>
                <p className="text-xs text-white/70 leading-relaxed">{t.explanation}</p>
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
      <div ref={containerRef} className="flex-1 flex flex-col px-4 sm:px-6 pb-4 select-none">
        <div className="flex flex-wrap gap-3 justify-center mb-6 min-h-[88px]">
          {pool.map((item) => (
            <div
              key={item.id}
              onPointerDown={(e) => handlePointerDown(e, item.id)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className="w-24 h-20 rounded-xl bg-gradient-to-br from-[#8875E8] to-[#4169E1] flex flex-col items-center justify-center font-bold cursor-grab active:cursor-grabbing shadow-lg touch-none"
              style={
                drag?.techId === item.id
                  ? { opacity: 0.3 }
                  : undefined
              }
            >
              <SparklesIcon size={16} className="mb-1" />
              {item.label}
            </div>
          ))}
          {pool.length === 0 && (
            <p className="text-white/40 text-sm flex items-center">จับคู่ครบทุกใบแล้ว!</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
          {PUZZLE_TARGETS.map((target) => {
            const matchedTechId = matches[target.id];
            const isCorrect = matchedTechId === target.matchId;
            return (
              <div
                key={target.id}
                data-dropzone={target.id}
                className={`rounded-xl border-2 border-dashed p-4 flex flex-col items-center justify-center text-center gap-2 min-h-[110px] transition-all ${
                  isCorrect
                    ? "border-[#91D9C1] bg-[#91D9C1]/15"
                    : shake === target.id
                    ? "border-red-400 bg-red-400/10"
                    : "border-white/20 bg-white/[0.03]"
                }`}
              >
                {isCorrect && (
                  <span className="px-2 py-0.5 rounded-full bg-[#91D9C1] text-[#101B35] text-xs font-bold">
                    {PUZZLE_ITEMS.find((i) => i.id === matchedTechId)?.label}
                  </span>
                )}
                <p className="text-xs sm:text-sm text-white/80">{target.label}</p>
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
          className="fixed pointer-events-none w-24 h-20 rounded-xl bg-gradient-to-br from-[#8875E8] to-[#4169E1] flex flex-col items-center justify-center font-bold shadow-2xl z-50"
          style={{ left: drag.x - 48, top: drag.y - 40 }}
        >
          <SparklesIcon size={16} className="mb-1" />
          {PUZZLE_ITEMS.find((i) => i.id === drag.techId)?.label}
        </div>
      )}
    </MissionShell>
  );
}

function MissionShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const setActiveMission = useGameStore((s) => s.setActiveMission);
  const muted = useGameStore((s) => s.muted);
  return (
    <div className="absolute inset-0 z-30 bg-[#0b1226]/90 backdrop-blur-md flex flex-col overflow-y-auto">
      <div className="flex items-center gap-3 px-4 sm:px-6 py-4 sticky top-0 bg-[#0b1226]/70 backdrop-blur-sm z-10">
        <button
          onClick={() => {
            playSfx("click", muted);
            setActiveMission(null);
          }}
          className="w-9 h-9 rounded-full glass-panel flex items-center justify-center hover:bg-white/10"
        >
          <ArrowLeft size={16} />
        </button>
        <div>
          <h2 className="font-bold text-lg leading-tight">{title}</h2>
          <p className="text-xs text-white/50">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
