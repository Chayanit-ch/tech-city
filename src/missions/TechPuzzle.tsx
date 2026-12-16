import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Sparkles as SparklesIcon, Puzzle, Lock } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { playSfx } from "../utils/audio";
import { MISSION_MAX } from "../systems/scoring";
import { useDragDrop } from "../hooks/useDragDrop";
import MissionShell from "./MissionShell";
import MissionIntro from "./MissionIntro";

const MAX_ATTEMPTS = 2;
const CHIP_W = 96;
const CHIP_H = 80;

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

  const [shake, setShake] = useState<string | null>(null);
  const [selectedChipId, setSelectedChipId] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(completed);
  const [introDone, setIntroDone] = useState(completed);
  const [targetOrder] = useState(() => {
    if (!runContent) return [];
    return [...runContent.techPairs].sort(() => Math.random() - 0.5);
  });
  const scrollRef = useRef<HTMLDivElement>(null);

  const techPairs = runContent?.techPairs ?? [];

  const correctTechIds = new Set(Object.entries(matches).filter(([, v]) => v.correct).map(([k]) => k));
  const lockedTechIds = new Set(
    Object.entries(matches)
      .filter(([, v]) => !v.correct && v.attempts >= MAX_ATTEMPTS)
      .map(([k]) => k)
  );
  const resolvedTechIds = new Set([...correctTechIds, ...lockedTechIds]);
  const pool = techPairs.filter((p) => !resolvedTechIds.has(p.techId));
  const allResolved = techPairs.length > 0 && techPairs.every((p) => resolvedTechIds.has(p.techId));

  const attemptMatch = (chipId: string, zoneTechId: string) => {
    const targetPair = techPairs.find((t) => t.techId === zoneTechId);
    if (!targetPair) return;
    const correct = setPuzzleGuess(chipId, targetPair.application.id);
    if (correct) {
      playSfx("success", muted);
    } else {
      playSfx("fail", muted);
      setShake(zoneTechId);
      setTimeout(() => setShake(null), 400);
    }
    setSelectedChipId(null);
  };

  const { draggingId, hoverZoneId, ghostRef, startDrag } = useDragDrop({
    onDrop: (chipId, zoneEl) => {
      const zoneTechId = zoneEl.dataset.dropzone;
      if (zoneTechId) attemptMatch(chipId, zoneTechId);
    },
    onTap: (chipId) => {
      setSelectedChipId((prev) => (prev === chipId ? null : chipId));
    },
    scrollContainerRef: scrollRef,
    ghostOffset: { x: CHIP_W / 2, y: CHIP_H / 2 },
  });

  const handleZoneTap = (zoneTechId: string) => {
    if (selectedChipId) attemptMatch(selectedChipId, zoneTechId);
  };

  const finish = () => {
    playSfx("complete", muted);
    pauseMissionTimer("puzzle");
    confirmPuzzle();
    setShowResult(true);
  };

  if (!runContent) return null;

  if (!introDone) {
    return (
      <MissionIntro
        missionId="puzzle"
        icon={Puzzle}
        title="ศูนย์นวัตกรรมเทคโนโลยี"
        line="ลาก (หรือแตะเลือกแล้วแตะอีกที) ชิปเทคโนโลยีด้านล่างไปวางบนการ์ดการใช้งานที่ตรงกันด้านบน จับคู่ให้ครบ 5 คู่"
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
      <div className="flex-1 flex flex-col min-h-0">
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-6 pb-4 select-none">
        {selectedChipId && (
          <p className="text-center text-xs text-[#39C6D8] mb-2 animate-pulse">เลือกชิปแล้ว — แตะการ์ดที่ต้องการวาง</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {targetOrder.map((pair) => {
            const matched = matches[pair.techId];
            const isCorrect = Boolean(matched?.correct);
            const isLocked = lockedTechIds.has(pair.techId);
            const isResolved = isCorrect || isLocked;
            const isHover = hoverZoneId === pair.techId || (selectedChipId && !isResolved);
            return (
              <div
                key={pair.techId}
                data-dropzone={pair.techId}
                onClick={() => !isResolved && handleZoneTap(pair.techId)}
                className={`rounded-xl border-2 border-dashed p-4 flex flex-col items-center justify-center text-center gap-2 min-h-[110px] transition ${
                  isCorrect
                    ? "border-[#91D9C1] bg-[#91D9C1]/15"
                    : isLocked
                    ? "border-yellow-400/60 bg-yellow-400/10"
                    : shake === pair.techId
                    ? "border-red-400 bg-red-400/10"
                    : isHover
                    ? "border-[#39C6D8] bg-[#39C6D8]/10 scale-[1.02]"
                    : "border-white/20 bg-white/[0.03]"
                }`}
              >
                {isCorrect && (
                  <span className="px-2 py-0.5 rounded-full bg-[#91D9C1] text-[#101B35] text-xs font-bold">
                    {pair.label}
                  </span>
                )}
                {isLocked && (
                  <span className="px-2 py-0.5 rounded-full bg-yellow-400/80 text-[#101B35] text-xs font-bold flex items-center gap-1">
                    <Lock size={10} /> {pair.label} · 0 คะแนน
                  </span>
                )}
                <p className="text-xs sm:text-sm text-white/80">{pair.application.text}</p>
                {isResolved && <p className="text-[10px] text-white/50 leading-relaxed">{pair.application.explanation}</p>}
              </div>
            );
          })}
        </div>

        <button
          onClick={finish}
          disabled={!allResolved}
          className="hidden sm:flex mt-6 w-full py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.98] transition items-center justify-center"
        >
          ยืนยันคำตอบ
        </button>
      </div>

      {/* Mobile chip tray: a normal (non-scrolling) flex sibling below the
          scrollable zone list, not an overlay inside or on top of it — the
          scroll area's own height is therefore always exactly "available
          space minus tray height", so a fully-scrolled-into-view zone can
          never end up physically underneath the tray. */}
      <div className="sm:hidden shrink-0 bg-[#0b1226] border-t border-white/10 px-3 py-3 flex flex-col gap-2">
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {pool.map((pair) => (
            <div
              key={pair.techId}
              onPointerDown={(e) => startDrag(e, pair.techId)}
              className={`w-20 h-16 shrink-0 rounded-xl bg-gradient-to-br from-[#8875E8] to-[#4169E1] flex flex-col items-center justify-center font-bold cursor-grab active:cursor-grabbing shadow-lg touch-none text-center px-1 text-[11px] ${
                selectedChipId === pair.techId ? "ring-2 ring-white" : ""
              }`}
              style={draggingId === pair.techId ? { opacity: 0.3 } : undefined}
            >
              <SparklesIcon size={13} className="mb-0.5" />
              {pair.label}
            </div>
          ))}
          {pool.length === 0 && <p className="text-white/40 text-xs flex items-center py-4">จับคู่ครบทุกใบแล้ว!</p>}
        </div>
        <button
          onClick={finish}
          disabled={!allResolved}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold disabled:opacity-30 disabled:cursor-not-allowed active:scale-[0.98] transition"
        >
          ยืนยันคำตอบ
        </button>
      </div>
      </div>

      {/* Desktop chip tray (no sticky overlay needed — plenty of vertical room). */}
      <div className="hidden sm:flex flex-wrap gap-3 justify-center px-6 pb-4 min-h-[88px]">
        {pool.map((pair) => (
          <div
            key={pair.techId}
            onPointerDown={(e) => startDrag(e, pair.techId)}
            className={`w-24 h-20 rounded-xl bg-gradient-to-br from-[#8875E8] to-[#4169E1] flex flex-col items-center justify-center font-bold cursor-grab active:cursor-grabbing shadow-lg touch-none text-center px-1 ${
              selectedChipId === pair.techId ? "ring-2 ring-white" : ""
            }`}
            style={draggingId === pair.techId ? { opacity: 0.3 } : undefined}
          >
            <SparklesIcon size={16} className="mb-1" />
            {pair.label}
          </div>
        ))}
        {pool.length === 0 && <p className="text-white/40 text-sm flex items-center">จับคู่ครบทุกใบแล้ว!</p>}
      </div>

      {draggingId &&
        createPortal(
          <div
            ref={ghostRef}
            className="fixed top-0 left-0 pointer-events-none flex flex-col items-center justify-center font-bold shadow-2xl z-50 text-center px-1 rounded-xl bg-gradient-to-br from-[#8875E8] to-[#4169E1]"
            style={{ width: CHIP_W, height: CHIP_H }}
          >
            <SparklesIcon size={16} className="mb-1" />
            {techPairs.find((t) => t.techId === draggingId)?.label}
          </div>,
          document.body
        )}
    </MissionShell>
  );
}
