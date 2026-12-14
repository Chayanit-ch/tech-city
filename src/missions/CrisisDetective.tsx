import { useState } from "react";
import { ArrowLeft, FileSearch, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { DETECTIVE_CASE } from "../data/missions";
import { playSfx } from "../utils/audio";
import { MISSION_MAX } from "../systems/scoring";

export default function CrisisDetective() {
  const completed = useGameStore((s) => s.missions.detective.completed);
  const score = useGameStore((s) => s.missions.detective.score);
  const storedChoice = useGameStore((s) => s.missions.detective.choice);
  const setDetectiveChoice = useGameStore((s) => s.setDetectiveChoice);
  const setActiveMission = useGameStore((s) => s.setActiveMission);
  const muted = useGameStore((s) => s.muted);

  const [inspected, setInspected] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(completed);

  const allInspected = inspected.size === DETECTIVE_CASE.clues.length;
  const chosen = DETECTIVE_CASE.options.find((o) => o.id === (storedChoice ?? selected));

  const toggleInspect = (id: string) => {
    playSfx("click", muted);
    setInspected((prev) => new Set(prev).add(id));
  };

  const handleSubmit = () => {
    if (!selected) return;
    const option = DETECTIVE_CASE.options.find((o) => o.id === selected)!;
    playSfx(option.quality === "best" ? "success" : "fail", muted);
    setDetectiveChoice(option.id, option.quality);
    setShowResult(true);
  };

  if (showResult && chosen) {
    const Icon = chosen.quality === "best" ? CheckCircle2 : chosen.quality === "poor" ? AlertTriangle : XCircle;
    const color = chosen.quality === "best" ? "#91D9C1" : chosen.quality === "poor" ? "#F5C76B" : "#F08080";
    return (
      <MissionShell title="ศูนย์ข่าวกรองเมือง" subtitle="สรุปผลภารกิจนักสืบวิกฤต">
        <div className="flex flex-col items-center gap-3 py-6 px-4">
          <Icon size={48} style={{ color }} />
          <p className="text-3xl font-extrabold text-[#F5C76B]">
            {score}/{MISSION_MAX.detective}
          </p>
          <div className="glass-panel rounded-xl p-4 max-w-md">
            <p className="text-sm text-white/80 leading-relaxed">{chosen.feedback}</p>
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
    <MissionShell title="ศูนย์ข่าวกรองเมือง" subtitle="สืบสวนปัญหาและเลือกแนวทางที่เหมาะสม">
      <div className="px-4 sm:px-6 pb-4 flex flex-col gap-4">
        <div className="glass-panel rounded-xl p-4">
          <p className="text-xs text-[#F5C76B] font-semibold mb-1">{DETECTIVE_CASE.title}</p>
          <p className="text-sm text-white/80 leading-relaxed">{DETECTIVE_CASE.scenario}</p>
        </div>

        <div>
          <p className="text-xs text-white/50 mb-2 flex items-center gap-1">
            <FileSearch size={14} /> แตะเพื่อตรวจสอบหลักฐานทั้งหมดก่อนตัดสินใจ
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {DETECTIVE_CASE.clues.map((clue) => {
              const open = inspected.has(clue.id);
              return (
                <button
                  key={clue.id}
                  onClick={() => toggleInspect(clue.id)}
                  className={`rounded-xl p-4 text-left min-h-[110px] transition-all border ${
                    open
                      ? "border-[#39C6D8] bg-[#39C6D8]/10"
                      : "border-white/15 bg-white/[0.04] hover:bg-white/[0.08]"
                  }`}
                >
                  <p className="text-xs font-semibold text-[#39C6D8] mb-1">{clue.title}</p>
                  <p className="text-sm text-white/80 leading-relaxed">
                    {open ? clue.text : "แตะเพื่อเปิดดูหลักฐาน..."}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className={allInspected ? "" : "opacity-40 pointer-events-none"}>
          <p className="text-xs text-white/50 mb-2">เลือกแนวทางพัฒนาที่เหมาะสมที่สุด</p>
          <div className="flex flex-col gap-2">
            {DETECTIVE_CASE.options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  playSfx("click", muted);
                  setSelected(opt.id);
                }}
                className={`text-left rounded-xl p-4 border transition ${
                  selected === opt.id
                    ? "border-[#39C6D8] bg-[#39C6D8]/15"
                    : "border-white/15 bg-white/[0.03] hover:bg-white/[0.06]"
                }`}
              >
                <p className="text-sm">{opt.label}</p>
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={!allInspected || !selected}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.98] transition"
        >
          ยืนยันการตัดสินใจ
        </button>
      </div>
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
