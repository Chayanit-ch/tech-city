import { useState } from "react";
import { ArrowLeft, Check, X, Coins } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { BUILDINGS, BUILDING_PLOTS, STARTING_BUDGET } from "../data/buildings";
import type { BuildingType } from "../types";
import { playSfx } from "../utils/audio";
import { MISSION_MAX } from "../systems/scoring";

export default function CityPlanner() {
  const budget = useGameStore((s) => s.budget);
  const buildings = useGameStore((s) => s.missions.planner.buildings);
  const completed = useGameStore((s) => s.missions.planner.completed);
  const score = useGameStore((s) => s.missions.planner.score);
  const placeBuilding = useGameStore((s) => s.placeBuilding);
  const removeBuilding = useGameStore((s) => s.removeBuilding);
  const confirmPlanner = useGameStore((s) => s.confirmPlanner);
  const setActiveMission = useGameStore((s) => s.setActiveMission);
  const muted = useGameStore((s) => s.muted);

  const [selected, setSelected] = useState<BuildingType | null>(null);
  const [showResult, setShowResult] = useState(completed);

  const uniqueTypes = new Set(buildings.map((b) => b.type)).size;

  const handlePlaceOrRemove = (plotId: string) => {
    const existing = buildings.find((b) => b.plotId === plotId);
    if (existing) {
      playSfx("click", muted);
      removeBuilding(plotId);
      return;
    }
    if (!selected) return;
    const def = BUILDINGS.find((b) => b.id === selected)!;
    if (def.cost > budget) {
      playSfx("fail", muted);
      return;
    }
    playSfx("build", muted);
    placeBuilding(plotId, selected);
  };

  const handleConfirm = () => {
    playSfx("complete", muted);
    confirmPlanner();
    setShowResult(true);
  };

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
            คะแนนพิจารณาจากความครอบคลุมทั้ง 3 มิติ (สุขภาพ การศึกษา อุตสาหกรรม/วัฒนธรรม) การใช้งบประมาณอย่างคุ้มค่า
            และความสมดุลของเมือง ไม่ได้วัดจากจำนวนอาคารที่มากที่สุดเพียงอย่างเดียว
          </p>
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
    <MissionShell title="ศูนย์พัฒนาเมืองกลาง" subtitle="เลือกเทคโนโลยีและสร้างอาคารให้เมืองสมดุล">
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 glass-panel mx-4 rounded-xl mb-3">
        <div className="flex items-center gap-2">
          <Coins className="text-[#F5C76B]" size={20} />
          <span className="font-bold text-lg tabular-nums">{budget}</span>
          <span className="text-white/50 text-sm">/ {STARTING_BUDGET} TP</span>
        </div>
        <span className="text-xs text-white/50">ครอบคลุมแล้ว {uniqueTypes}/4 ด้าน</span>
      </div>

      <div className="px-4 sm:px-6 grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        {BUILDINGS.map((b) => {
          const affordable = b.cost <= budget;
          const isSelected = selected === b.id;
          return (
            <button
              key={b.id}
              disabled={!affordable}
              onClick={() => {
                playSfx("click", muted);
                setSelected(b.id);
              }}
              className={`text-left rounded-xl p-3 border transition ${
                isSelected
                  ? "border-[#39C6D8] bg-[#39C6D8]/15"
                  : affordable
                  ? "border-white/10 bg-white/5 hover:bg-white/10"
                  : "border-white/5 bg-white/[0.02] opacity-40 cursor-not-allowed"
              }`}
            >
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

      <p className="text-center text-xs text-white/50 mb-2 px-4">
        {selected ? "แตะพื้นที่ว่างเพื่อสร้างอาคาร" : "เลือกเทคโนโลยีด้านบน แล้วแตะพื้นที่ว่างด้านล่างเพื่อก่อสร้าง"}
      </p>

      <div className="px-4 sm:px-6 grid grid-cols-3 gap-3 mb-4">
        {BUILDING_PLOTS.map((plot) => {
          const placed = buildings.find((b) => b.plotId === plot.id);
          const def = placed ? BUILDINGS.find((b) => b.id === placed.type) : null;
          return (
            <button
              key={plot.id}
              onClick={() => handlePlaceOrRemove(plot.id)}
              className={`aspect-square rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 transition relative ${
                def ? "border-solid" : "border-white/15 hover:border-[#39C6D8]/60 bg-white/[0.03]"
              }`}
              style={def ? { borderColor: def.color, background: `${def.color}22` } : {}}
            >
              {def ? (
                <>
                  <div
                    className="w-7 h-7 rounded-md flex items-center justify-center text-[10px] font-bold"
                    style={{ background: def.color, color: "#101B35" }}
                  >
                    {def.nameEn.charAt(0)}
                  </div>
                  <span className="text-[10px] text-center px-1">{def.name}</span>
                  <X size={12} className="absolute top-1 right-1 text-white/50" />
                </>
              ) : (
                <span className="text-white/25 text-2xl">+</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="px-4 sm:px-6 pb-4">
        <button
          onClick={handleConfirm}
          disabled={buildings.length === 0}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:brightness-110 active:scale-[0.98] transition"
        >
          ยืนยันการก่อสร้าง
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
