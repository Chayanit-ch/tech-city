import { useMemo } from "react";
import {
  ArrowLeft,
  Lock,
  Sparkles,
  Cpu,
  Briefcase,
  Users,
  Landmark,
  ThumbsUp,
  AlertTriangle,
  Scale,
  Compass,
  type LucideIcon,
} from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { KNOWLEDGE_CARDS, TOTAL_KNOWLEDGE_CARDS } from "../../systems/codex";
import type { KnowledgeCard } from "../../types";
import { playSfx } from "../../utils/audio";

interface CategoryMeta {
  label: string;
  icon: LucideIcon;
  color: string;
  glow: string;
}

const CATEGORIES: CategoryMeta[] = [
  { label: "เทคโนโลยี", icon: Cpu, color: "#39C6D8", glow: "rgba(57,198,216,0.35)" },
  { label: "อาชีพและทักษะ", icon: Briefcase, color: "#8875E8", glow: "rgba(136,117,232,0.35)" },
  { label: "สังคม", icon: Users, color: "#F5C76B", glow: "rgba(245,199,107,0.35)" },
  { label: "วัฒนธรรม", icon: Landmark, color: "#91D9C1", glow: "rgba(145,217,193,0.35)" },
  { label: "ประโยชน์", icon: ThumbsUp, color: "#4ADE80", glow: "rgba(74,222,128,0.35)" },
  { label: "ผลกระทบ", icon: AlertTriangle, color: "#F87171", glow: "rgba(248,113,113,0.35)" },
  { label: "จริยธรรม", icon: Scale, color: "#FACC15", glow: "rgba(250,204,21,0.35)" },
  { label: "แนวทางปฏิบัติ", icon: Compass, color: "#60A5FA", glow: "rgba(96,165,250,0.35)" },
];

function categoryOf(reportRef: string): CategoryMeta {
  if (reportRef.startsWith("2.1")) return CATEGORIES[0];
  if (reportRef.startsWith("2.2")) return CATEGORIES[1];
  if (reportRef.startsWith("2.3")) return CATEGORIES[2];
  if (reportRef.startsWith("2.4")) return CATEGORIES[3];
  if (reportRef.startsWith("2.5.1")) return CATEGORIES[4];
  if (reportRef.startsWith("2.5.2")) return CATEGORIES[5];
  if (reportRef.startsWith("2.5.3")) return CATEGORIES[6];
  return CATEGORIES[7];
}

function Card({ card, unlocked, cat }: { card: KnowledgeCard; unlocked: boolean; cat: CategoryMeta }) {
  const Icon = cat.icon;
  if (!unlocked) {
    return (
      <div className="relative aspect-[3/4] rounded-2xl border border-white/10 bg-white/[0.02] flex flex-col items-center justify-center gap-2 px-3 overflow-hidden">
        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
          <Lock size={16} className="text-white/25" />
        </div>
        <p className="text-[11px] text-white/25 text-center leading-snug">???</p>
        <span className="absolute bottom-2 left-2 right-2 text-[9px] text-white/15 text-center truncate">
          หมวด{cat.label}
        </span>
      </div>
    );
  }

  return (
    <div
      className="group relative aspect-[3/4] rounded-2xl p-3.5 flex flex-col overflow-hidden border transition hover:-translate-y-1 hover:shadow-xl"
      style={{
        borderColor: `${cat.color}55`,
        background: `linear-gradient(160deg, ${cat.color}22 0%, #101B35 65%)`,
        boxShadow: `0 0 0 1px ${cat.color}22, 0 8px 20px -10px ${cat.glow}`,
      }}
    >
      <div
        className="absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-40 pointer-events-none"
        style={{ background: cat.color }}
      />
      <div className="flex items-center justify-between mb-2">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: `${cat.color}26`, color: cat.color }}
        >
          <Icon size={17} />
        </div>
        <span
          className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full"
          style={{ background: `${cat.color}1f`, color: cat.color }}
        >
          {cat.label}
        </span>
      </div>
      <p className="text-[13px] font-bold leading-snug mb-1.5" style={{ color: cat.color }}>
        {card.title}
      </p>
      <p className="text-[11px] text-white/75 leading-relaxed flex-1 overflow-hidden">{card.fact}</p>
      <p className="text-[9px] text-white/35 mt-2 pt-1.5 border-t border-white/10">📘 รายงาน {card.reportRef}</p>
    </div>
  );
}

export default function CodexScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const unlockedTags = useGameStore((s) => s.unlockedTags);
  const muted = useGameStore((s) => s.muted);
  const unlockedSet = new Set(unlockedTags);
  const unlockedCount = KNOWLEDGE_CARDS.filter((c) => unlockedSet.has(c.tag)).length;

  const sections = useMemo(() => {
    const groups = new Map<string, { meta: CategoryMeta; cards: KnowledgeCard[] }>();
    for (const card of KNOWLEDGE_CARDS) {
      const meta = categoryOf(card.reportRef);
      if (!groups.has(meta.label)) groups.set(meta.label, { meta, cards: [] });
      groups.get(meta.label)!.cards.push(card);
    }
    return CATEGORIES.map((meta) => groups.get(meta.label)).filter((g): g is NonNullable<typeof g> => Boolean(g));
  }, []);

  // Reached from the post-game results hub as well as the plain landing
  // page — going "back" must return to wherever we actually came from, or a
  // player opening this from their results hub gets stranded on landing
  // (RoomStatusWatcher won't re-fire setScreen("ended") since roomEndedSeen
  // is already true by that point).
  const goBack = () => {
    playSfx("click", muted);
    const s = useGameStore.getState();
    if (s.roomCode && s.roomEndedSeen) setScreen("ended");
    else if (s.finalScore !== null) setScreen("result");
    else if (s.nickname && s.runContent) setScreen("game");
    else setScreen("landing");
  };

  return (
    <div className="w-full h-full bg-gradient-to-b from-[#101B35] to-[#16224a] flex flex-col items-center px-4 py-6 overflow-y-auto">
      <div className="w-full max-w-4xl flex items-center gap-3 mb-2">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-white/10 shrink-0"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Sparkles size={18} className="text-[#91D9C1]" /> การ์ดความรู้
          </h2>
          <p className="text-xs text-white/50">สะสมแล้ว {unlockedCount}/{TOTAL_KNOWLEDGE_CARDS} ใบ — เล่นซ้ำเพื่อปลดการ์ดที่เหลือ</p>
        </div>
      </div>

      <div className="w-full max-w-4xl h-1.5 rounded-full bg-white/5 overflow-hidden mb-6">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#39C6D8] via-[#8875E8] to-[#91D9C1] transition-all duration-700"
          style={{ width: `${(unlockedCount / TOTAL_KNOWLEDGE_CARDS) * 100}%` }}
        />
      </div>

      <div className="w-full max-w-4xl flex flex-col gap-7 pb-8">
        {sections.map(({ meta, cards }) => {
          const sectionUnlocked = cards.filter((c) => unlockedSet.has(c.tag)).length;
          const Icon = meta.icon;
          return (
            <div key={meta.label}>
              <div className="flex items-center gap-2 mb-2.5">
                <div
                  className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: `${meta.color}26`, color: meta.color }}
                >
                  <Icon size={13} />
                </div>
                <h3 className="text-sm font-semibold text-white/85">{meta.label}</h3>
                <span className="text-[11px] text-white/35">
                  {sectionUnlocked}/{cards.length}
                </span>
                <div className="flex-1 h-px bg-white/10" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {cards.map((card) => (
                  <Card key={card.id} card={card} unlocked={unlockedSet.has(card.tag)} cat={meta} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
