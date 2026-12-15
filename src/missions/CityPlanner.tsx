import { useState } from "react";
import { Check, Coins, Building2 } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { BUILDINGS, STARTING_BUDGET } from "../data/buildings";
import { playSfx } from "../utils/audio";
import { MISSION_MAX } from "../systems/scoring";
import MissionShell from "./MissionShell";
import MissionIntro from "./MissionIntro";

export default function CityPlanner() {
  const runContent = useGameStore((s) => s.runContent);
  const budget = useGameStore((s) => s.budget);
  const builtTypes = useGameStore((s) => s.missions.planner.answer.builtTypes);
  const completed = useGameStore((s) => s.missions.planner.completed);
  const score = useGameStore((s) => s.missions.planner.score);
  const toggleBuilding = useGameStore((s) => s.toggleBuilding);
  const confirmPlanner = useGameStore((s) => s.confirmPlanner);
  const setActiveMission = useGameStore((s) => s.setActiveMission);
  const startMissionTimer = useGameStore((s) => s.startMissionTimer);
  const pauseMissionTimer = useGameStore((s) => s.pauseMissionTimer);
  const muted = useGameStore((s) => s.muted);

  const [showResult, setShowResult] = useState(completed);
  const [introDone, setIntroDone] = useState(completed);

  const brief = runContent?.cityBrief;
  if (!brief) return null;

  const handleToggle = (id: (typeof BUILDINGS)[number]["id"]) => {
    const def = BUILDINGS.find((b) => b.id === id)!;
    const isBuilt = builtTypes.includes(id);
    if (!isBuilt && def.cost > budget) {
      playSfx("fail", muted);
      return;
    }
    playSfx(isBuilt ? "click" : "build", muted);
    toggleBuilding(id);
  };

  const handleConfirm = () => {
    playSfx("complete", muted);
    pauseMissionTimer("planner");
    confirmPlanner();
    setShowResult(true);
  };

  if (!introDone) {
    return (
      <MissionIntro
        missionId="planner"
        icon={Building2}
        title="ศูนย์พัฒนาเมืองกลาง"
        line="เมืองมี 3 ปัญหาที่ต้องแก้ เลือกเทคโนโลยีและงบ 100 TP ให้คุ้มค่าที่สุด ครอบคลุมทั้งอาชีพ สังคม และวัฒนธรรม"
        onDone={() => {
          startMissionTimer();
          setIntroDone(true);
        }}
      />
    );
  }

  if (showResult) {
    return (
      <MissionShell title="ศูนย์พัฒนาเมืองกลาง" subtitle="สรุปผลภารกิจนักวางผังเมือง">
        <div className="flex flex-col items-center gap-3 py-6">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#39C6D8] to-[#8875E8] flex items-center justify-center">
            <Check size={28} />
          </div>
          <p className="text-3xl font-extrabold text-[#F5C76B]">
            {score}/{MISSION_MAX.planner}
          </p>
          <p className="text-sm text-white/70 text-center max-w-md leading-relaxed px-4">
            คะแนนพิจารณาจากการแก้ปัญหาของเมือง ({brief.name}) ความครอบคลุมทั้ง 3 มิติ (อาชีพ สังคม วัฒนธรรม)
            และการใช้งบประมาณอย่างคุ้มค่า ไม่ได้วัดจากจำนวนอาคารที่มากที่สุดเพียงอย่างเดียว
          </p>
          <button
            onClick={() => setActiveMission(null)}
            className="mt-2 px-8 py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#8875E8] font-bold hover:brightness-110 active:scale-[0.98] transition"
          >
            กลับสู่เมือง
          </button>
        </div>
      </MissionShell>
    );
  }

  return (
    <MissionShell title="ศูนย์พัฒนาเมืองกลาง" subtitle={`แก้ปัญหาให้ ${brief.name}`}>
      <div className="px-4 sm:px-6 pt-3 pb-2">
        <p className="text-xs text-white/50 mb-1.5">ปัญหาที่ต้องแก้ไข</p>
        <div className="flex flex-col gap-1.5">
          {brief.problems.map((p) => {
            const solved = p.solvedBy.some((type) => builtTypes.includes(type));
            return (
              <div
                key={p.id}
                className={`text-xs px-3 py-2 rounded-lg flex items-center gap-2 ${
                  solved ? "bg-[#91D9C1]/15 text-[#91D9C1]" : "bg-white/5 text-white/70"
                }`}
              >
                {solved ? <Check size={14} /> : <span className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0" />}
                {p.text}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between px-4 sm:px-6 py-3 glass-panel mx-4 rounded-xl mb-3">
        <div className="flex items-center gap-2">
          <Coins className="text-[#F5C76B]" size={20} />
          <span className="font-bold text-lg tabular-nums">{budget}</span>
          <span className="text-white/50 text-sm">/ {STARTING_BUDGET} TP</span>
        </div>
        <span className="text-xs text-white/50">สร้างแล้ว {builtTypes.length}/4</span>
      </div>

      <p className="text-center text-xs text-white/50 mb-2 px-4">แตะการ์ดเพื่อสร้าง หรือแตะอีกครั้งเพื่อรื้อถอน</p>

      <div className="px-4 sm:px-6 grid grid-cols-2 gap-3 mb-4">
        {BUILDINGS.map((b) => {
          const isBuilt = builtTypes.includes(b.id);
          const affordable = isBuilt || b.cost <= budget;
          return (
            <button
              key={b.id}
              disabled={!affordable}
              onClick={() => handleToggle(b.id)}
              className={`relative text-left rounded-xl p-3 border transition ${
                isBuilt
                  ? "border-[#91D9C1] bg-[#91D9C1]/15"
                  : affordable
                  ? "border-white/10 bg-white/5 hover:bg-white/10"
                  : "border-white/5 bg-white/[0.02] opacity-40 cursor-not-allowed"
              }`}
            >
              {isBuilt && (
                <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#91D9C1] text-[#101B35] flex items-center justify-center">
                  <Check size={12} />
                </span>
              )}
              <div
                className="w-8 h-8 rounded-lg mb-2 flex items-center justify-center text-xs font-bold"
                style={{ background: b.color, color: "#101B35" }}
              >
                {b.nameEn.charAt(0)}
              </div>
              <p className="font-semibold text-sm leading-tight">{b.name}</p>
              <p className="text-[10px] text-white/50 mb-1">{b.nameEn}</p>
              <p className="text-[11px] text-[#91D9C1] mb-1">{b.tech}</p>
              <p className="text-[10px] text-white/60 leading-snug line-clamp-2">{b.description}</p>
              <p className="text-right font-bold text-[#F5C76B] text-sm mt-1">{b.cost} TP</p>
            </button>
          );
        })}
      </div>

      <div className="px-4 sm:px-6 pb-4">
        <button
          onClick={handleConfirm}
          disabled={builtTypes.length === 0}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#8875E8] font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.98] transition"
        >
          ยืนยันการก่อสร้าง
        </button>
      </div>
    </MissionShell>
  );
}
