import { ArrowLeft, Lock, Sparkles } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { KNOWLEDGE_CARDS, TOTAL_KNOWLEDGE_CARDS } from "../../systems/codex";
import { playSfx } from "../../utils/audio";

export default function CodexScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const unlockedTags = useGameStore((s) => s.unlockedTags);
  const muted = useGameStore((s) => s.muted);
  const unlockedSet = new Set(unlockedTags);
  const unlockedCount = KNOWLEDGE_CARDS.filter((c) => unlockedSet.has(c.tag)).length;

  return (
    <div className="w-full h-full bg-gradient-to-b from-[#101B35] to-[#16224a] flex flex-col items-center px-4 py-6 overflow-y-auto">
      <div className="w-full max-w-2xl flex items-center gap-3 mb-4">
        <button
          onClick={() => {
            playSfx("click", muted);
            setScreen("landing");
          }}
          className="w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-white/10"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Sparkles size={18} className="text-[#91D9C1]" /> การ์ดความรู้
          </h2>
          <p className="text-xs text-white/50">
            สะสมแล้ว {unlockedCount}/{TOTAL_KNOWLEDGE_CARDS} ใบ — เล่นซ้ำเพื่อปลดการ์ดที่เหลือ
          </p>
        </div>
      </div>

      <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3 pb-8">
        {KNOWLEDGE_CARDS.map((card) => {
          const unlocked = unlockedSet.has(card.tag);
          return (
            <div
              key={card.id}
              className={`rounded-xl p-4 border transition ${
                unlocked ? "border-[#91D9C1]/40 bg-[#91D9C1]/10" : "border-white/10 bg-white/[0.03]"
              }`}
            >
              {unlocked ? (
                <>
                  <p className="text-sm font-semibold text-[#91D9C1] mb-1">{card.title}</p>
                  <p className="text-xs text-white/75 leading-relaxed mb-1">{card.fact}</p>
                  <p className="text-[10px] text-white/40">📘 รายงาน {card.reportRef}</p>
                </>
              ) : (
                <div className="flex items-center gap-2 text-white/30 py-2">
                  <Lock size={14} />
                  <span className="text-sm">??? การ์ดที่ยังไม่ปลดล็อก</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
