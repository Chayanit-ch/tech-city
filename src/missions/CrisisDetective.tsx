import { useMemo, useState } from "react";
import { FileSearch, CheckCircle2, AlertTriangle, XCircle, Search } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { playSfx } from "../utils/audio";
import { MISSION_MAX } from "../systems/scoring";
import { shuffleForPlayer } from "../systems/rng";
import MissionShell from "./MissionShell";
import MissionIntro from "./MissionIntro";

export default function CrisisDetective() {
  const runContent = useGameStore((s) => s.runContent);
  const completed = useGameStore((s) => s.missions.detective.completed);
  const score = useGameStore((s) => s.missions.detective.score);
  const answer = useGameStore((s) => s.missions.detective.answer);
  const sessionId = useGameStore((s) => s.sessionId);
  const setDetectiveIrrelevant = useGameStore((s) => s.setDetectiveIrrelevant);
  const setDetectiveCause = useGameStore((s) => s.setDetectiveCause);
  const setDetectiveSolution = useGameStore((s) => s.setDetectiveSolution);
  const confirmDetective = useGameStore((s) => s.confirmDetective);
  const setActiveMission = useGameStore((s) => s.setActiveMission);
  const startMissionTimer = useGameStore((s) => s.startMissionTimer);
  const pauseMissionTimer = useGameStore((s) => s.pauseMissionTimer);
  const muted = useGameStore((s) => s.muted);

  const [inspected, setInspected] = useState<Set<string>>(new Set());
  const [showResult, setShowResult] = useState(completed);
  const [introDone, setIntroDone] = useState(completed);

  const crisisCase = runContent?.crisisCase;
  const shuffleKey = sessionId ?? String(runContent?.seed ?? "solo");
  // Shuffled per player (deterministically from sessionId) so a neighbour's
  // screen can't be copied card-for-card in test mode — scoring matches by
  // id, so display order never affects correctness.
  const clues = useMemo(() => (crisisCase ? shuffleForPlayer(crisisCase.clues, shuffleKey, "detective-clues") : []), [crisisCase, shuffleKey]);
  const causes = useMemo(() => (crisisCase ? shuffleForPlayer(crisisCase.causes, shuffleKey, "detective-causes") : []), [crisisCase, shuffleKey]);
  const solutions = useMemo(
    () => (crisisCase ? shuffleForPlayer(crisisCase.solutions, shuffleKey, "detective-solutions") : []),
    [crisisCase, shuffleKey]
  );
  if (!crisisCase) return null;

  const allInspected = inspected.size >= 3;

  const toggleInspect = (id: string) => {
    playSfx("click", muted);
    setInspected((prev) => new Set(prev).add(id));
  };

  const handleSubmit = () => {
    playSfx(answer.solutionId && crisisCase.solutions.find((s) => s.id === answer.solutionId)?.quality === "best" ? "success" : "fail", muted);
    pauseMissionTimer("detective");
    confirmDetective();
    setShowResult(true);
  };

  if (!introDone) {
    return (
      <MissionIntro
        missionId="detective"
        icon={Search}
        title="ศูนย์ข่าวกรองเมือง"
        line="ตรวจสอบหลักฐานอย่างน้อย 3 ชิ้น ลากหลักฐานที่ไม่เกี่ยวข้องทิ้ง แล้วเลือกสาเหตุและทางแก้ที่ดีที่สุด"
        onDone={() => {
          startMissionTimer();
          setIntroDone(true);
        }}
      />
    );
  }

  if (showResult) {
    const solution = crisisCase.solutions.find((s) => s.id === answer.solutionId);
    const quality = solution?.quality ?? "harmful";
    const Icon = quality === "best" ? CheckCircle2 : quality === "partial" ? AlertTriangle : XCircle;
    const color = quality === "best" ? "#91D9C1" : quality === "partial" ? "#F5C76B" : "#F08080";
    return (
      <MissionShell title="ศูนย์ข่าวกรองเมือง" subtitle="สรุปผลภารกิจนักสืบวิกฤต">
        <div className="flex flex-col items-center gap-3 py-6 px-4">
          <Icon size={48} style={{ color }} />
          <p className="text-3xl font-extrabold text-[#F5C76B]">
            {score}/{MISSION_MAX.detective}
          </p>
          <div className="glass-panel rounded-xl p-4 max-w-md">
            <p className="text-sm text-white/80 leading-relaxed">{solution?.feedback}</p>
            <p className="text-[10px] text-white/35 mt-2">📘 รายงาน {crisisCase.reportRef}</p>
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
          <p className="text-xs text-[#F5C76B] font-semibold mb-1">{crisisCase.title}</p>
          <p className="text-sm text-white/80 leading-relaxed">{crisisCase.situation}</p>
        </div>

        <div>
          <p className="text-xs text-white/50 mb-2 flex items-center gap-1">
            <FileSearch size={14} /> แตะเพื่อตรวจสอบหลักฐาน แล้วแตะหลักฐานที่ "ไม่เกี่ยวข้อง" อีกครั้งเพื่อทำเครื่องหมาย
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {clues.map((clue) => {
              const open = inspected.has(clue.id);
              const marked = answer.irrelevantClueId === clue.id;
              return (
                <button
                  key={clue.id}
                  onClick={() => {
                    if (!open) {
                      toggleInspect(clue.id);
                      return;
                    }
                    playSfx("click", muted);
                    setDetectiveIrrelevant(clue.id);
                  }}
                  className={`rounded-xl p-4 text-left min-h-[90px] transition-all border relative ${
                    marked
                      ? "border-red-400 bg-red-400/10"
                      : open
                      ? "border-[#39C6D8] bg-[#39C6D8]/10"
                      : "border-white/15 bg-white/[0.04] hover:bg-white/[0.08]"
                  }`}
                >
                  <p className="text-xs font-semibold text-[#39C6D8] mb-1">หลักฐาน</p>
                  <p className="text-sm text-white/80 leading-relaxed">{open ? clue.text : "แตะเพื่อเปิดดูหลักฐาน..."}</p>
                  {marked && (
                    <span className="absolute top-2 right-2 text-[10px] px-2 py-0.5 rounded-full bg-red-400 text-[#101B35] font-bold">
                      ไม่เกี่ยวข้อง
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className={allInspected ? "" : "opacity-40 pointer-events-none"}>
          <p className="text-xs text-white/50 mb-2">สาเหตุที่แท้จริงของปัญหาคืออะไร?</p>
          <div className="flex flex-col gap-2 mb-4">
            {causes.map((cause) => (
              <button
                key={cause.id}
                onClick={() => {
                  playSfx("click", muted);
                  setDetectiveCause(cause.id);
                }}
                className={`text-left rounded-xl p-3 border transition text-sm ${
                  answer.causeId === cause.id
                    ? "border-[#39C6D8] bg-[#39C6D8]/15"
                    : "border-white/15 bg-white/[0.03] hover:bg-white/[0.06]"
                }`}
              >
                {cause.text}
              </button>
            ))}
          </div>

          <p className="text-xs text-white/50 mb-2">เลือกแนวทางพัฒนาที่เหมาะสมที่สุด</p>
          <div className="flex flex-col gap-2">
            {solutions.map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  playSfx("click", muted);
                  setDetectiveSolution(opt.id);
                }}
                className={`text-left rounded-xl p-4 border transition ${
                  answer.solutionId === opt.id
                    ? "border-[#39C6D8] bg-[#39C6D8]/15"
                    : "border-white/15 bg-white/[0.03] hover:bg-white/[0.06]"
                }`}
              >
                <p className="text-sm">{opt.text}</p>
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={!allInspected || !answer.causeId || !answer.solutionId}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.98] transition"
        >
          ยืนยันการตัดสินใจ
        </button>
      </div>
    </MissionShell>
  );
}
