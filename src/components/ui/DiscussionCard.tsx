import { CheckCircle2, BookOpen } from "lucide-react";
import { lookupItem } from "../../systems/itemCatalog";
import type { ItemStatsEntry } from "../../services/roomService";

/** Big projector-facing discussion card for one gradable item — question, answer distribution, correct answer, explanation, report section. Shown on /screen, driven by room.reviewItemId (set from the host's "สรุป" tab). */
export default function DiscussionCard({ itemId, stats }: { itemId: string; stats: ItemStatsEntry | null }) {
  const item = lookupItem(itemId);
  if (!item) return null;

  const options = Object.entries(stats?.optionCounts ?? {}).sort((a, b) => b[1] - a[1]);
  const totalShown = stats?.shown ?? 0;
  const pctCorrect = totalShown > 0 ? Math.round((100 * (stats?.correct ?? 0)) / totalShown) : 0;

  return (
    <div className="w-full max-w-3xl glass-panel rounded-3xl p-8 flex flex-col gap-5 animate-popIn">
      <p className="text-2xl font-bold leading-relaxed">{item.label}</p>

      <div className="flex flex-col gap-2">
        {options.map(([optId, count]) => {
          const pct = totalShown > 0 ? Math.round((100 * count) / totalShown) : 0;
          const isCorrect = optId === item.correctOptionId;
          return (
            <div key={optId} className="flex items-center gap-3">
              <span className={`w-40 truncate text-sm ${isCorrect ? "text-emerald-300 font-semibold" : "text-white/60"}`}>
                {isCorrect && <CheckCircle2 size={14} className="inline mr-1 -mt-0.5" />}
                {optId}
              </span>
              <div className="flex-1 h-5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${isCorrect ? "bg-emerald-400" : "bg-white/30"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="w-16 text-right text-sm tabular-nums text-white/70">
                {count} ({pct}%)
              </span>
            </div>
          );
        })}
        {options.length === 0 && <p className="text-white/30 text-sm">ยังไม่มีข้อมูลคำตอบ</p>}
      </div>

      <div className="rounded-xl bg-white/5 p-4">
        <p className="text-sm font-semibold text-emerald-300 mb-1">คำตอบที่ถูกต้อง: {item.correctAnswer}</p>
        <p className="text-sm text-white/80 leading-relaxed mb-2">{item.explain}</p>
        <p className="text-xs text-white/40 flex items-center gap-1">
          <BookOpen size={12} /> รายงาน {item.reportRef}
        </p>
      </div>

      {totalShown > 0 && (
        <p className="text-center text-sm text-white/50">
          ห้องนี้ตอบถูก {pctCorrect}% ({stats?.correct ?? 0}/{totalShown} คน)
        </p>
      )}
    </div>
  );
}
