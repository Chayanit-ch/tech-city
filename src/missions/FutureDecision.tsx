import { useState } from "react";
import { ArrowLeft, Sparkles, CheckCircle2, AlertTriangle, XCircle, Landmark } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { FUTURE_SCENARIO } from "../data/missions";
import { playSfx } from "../utils/audio";
import { MISSION_MAX } from "../systems/scoring";

const IMPACT_BY_QUALITY: Record<string, string[]> = {
  best: [
    "ศูนย์วัฒนธรรมดิจิทัลเปิดใช้งานอย่างเต็มรูปแบบ",
    "ชุมชนท้องถิ่นเข้ามามีส่วนร่วมตรวจสอบข้อมูล",
    "นักท่องเที่ยวเสมือนจริงเริ่มทยอยเข้าชม",
  ],
  mid: [
    "นิทรรศการออนไลน์เปิดตัว แต่เนื้อหายังขาดความร่วมมือจากชุมชน",
    "ยอดผู้เข้าชมเพิ่มขึ้น แต่ความยั่งยืนในระยะยาวยังไม่ชัดเจน",
  ],
  bad: [
    "มีการเผยแพร่ข้อมูลที่ยังไม่ผ่านการตรวจสอบจากชุมชน",
    "เกิดข้อกังขาด้านความถูกต้องทางวัฒนธรรม",
  ],
  poor: ["แผนดำเนินการยังไม่สมดุลระหว่างเทคโนโลยีและวัฒนธรรม"],
};

export default function FutureDecision() {
  const completed = useGameStore((s) => s.missions.future.completed);
  const score = useGameStore((s) => s.missions.future.score);
  const storedChoice = useGameStore((s) => s.missions.future.choice);
  const setFutureChoice = useGameStore((s) => s.setFutureChoice);
  const setActiveMission = useGameStore((s) => s.setActiveMission);
  const muted = useGameStore((s) => s.muted);

  const [introDone, setIntroDone] = useState(completed);
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(completed);

  const chosen = FUTURE_SCENARIO.options.find((o) => o.id === (storedChoice ?? selected));

  const handleSubmit = () => {
    if (!selected) return;
    const option = FUTURE_SCENARIO.options.find((o) => o.id === selected)!;
    playSfx(option.quality === "best" ? "success" : "fail", muted);
    setFutureChoice(option.id, option.quality);
    setShowResult(true);
  };

  if (!introDone) {
    return (
      <div className="absolute inset-0 z-30 bg-gradient-to-br from-[#101B35] via-[#1a2a4f] to-[#0b1226] flex flex-col items-center justify-center px-6 text-center">
        <Landmark size={40} className="text-[#91D9C1] mb-4 animate-floatUp" />
        <h2 className="text-xl font-bold mb-3">{FUTURE_SCENARIO.title}</h2>
        <p className="max-w-lg text-sm sm:text-base text-white/80 leading-relaxed mb-6">
          {FUTURE_SCENARIO.intro}
        </p>
        <button
          onClick={() => {
            playSfx("click", muted);
            setIntroDone(true);
          }}
          className="px-8 py-3 rounded-xl bg-gradient-to-r from-[#91D9C1] to-[#39C6D8] text-[#101B35] font-bold hover:brightness-110 active:scale-[0.98] transition"
        >
          เริ่มวางแผน
        </button>
      </div>
    );
  }

  if (showResult && chosen) {
    const Icon = chosen.quality === "best" ? CheckCircle2 : chosen.quality === "mid" ? AlertTriangle : XCircle;
    const color = chosen.quality === "best" ? "#91D9C1" : chosen.quality === "mid" ? "#F5C76B" : "#F08080";
    const impacts = IMPACT_BY_QUALITY[chosen.quality];
    return (
      <MissionShell title="ศูนย์วางแผนอนาคต" subtitle="สรุปผลภารกิจตัดสินใจอนาคต">
        <div className="flex flex-col items-center gap-3 py-6 px-4">
          <Icon size={48} style={{ color }} />
          <p className="text-3xl font-extrabold text-[#F5C76B]">
            {score}/{MISSION_MAX.future}
          </p>
          <div className="glass-panel rounded-xl p-4 max-w-md">
            <p className="text-sm text-white/80 leading-relaxed">{chosen.feedback}</p>
          </div>
          <div className="w-full max-w-md flex flex-col gap-2 mt-2">
            <p className="text-xs text-white/50">การเปลี่ยนแปลงที่เกิดขึ้นในเมือง</p>
            {impacts.map((impact, i) => (
              <div key={i} className="glass-panel rounded-lg px-3 py-2 text-sm flex items-center gap-2">
                <Sparkles size={14} className="text-[#91D9C1] shrink-0" /> {impact}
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
    <MissionShell title="ศูนย์วางแผนอนาคต" subtitle="เลือกแนวทางเผยแพร่วัฒนธรรมสู่โลกดิจิทัล">
      <div className="px-4 sm:px-6 pb-4 flex flex-col gap-3">
        <div className="glass-panel rounded-xl p-4">
          <p className="text-sm text-white/80 leading-relaxed">{FUTURE_SCENARIO.intro}</p>
        </div>
        <div className="flex flex-col gap-2">
          {FUTURE_SCENARIO.options.map((opt) => (
            <button
              key={opt.id}
              onClick={() => {
                playSfx("click", muted);
                setSelected(opt.id);
              }}
              className={`text-left rounded-xl p-4 border transition ${
                selected === opt.id
                  ? "border-[#91D9C1] bg-[#91D9C1]/15"
                  : "border-white/15 bg-white/[0.03] hover:bg-white/[0.06]"
              }`}
            >
              <p className="text-sm">{opt.label}</p>
            </button>
          ))}
        </div>
        <button
          onClick={handleSubmit}
          disabled={!selected}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#91D9C1] to-[#39C6D8] text-[#101B35] font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.98] transition"
        >
          ยืนยันแผนพัฒนา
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
