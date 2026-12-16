import { ArrowLeft, Loader2, AlertCircle } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import { playSfx } from "../utils/audio";

export default function MissionShell({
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
  const missionSaving = useGameStore((s) => s.missionSaving);
  const progressError = useGameStore((s) => s.progressError);
  const retryPendingProgress = useGameStore((s) => s.retryPendingProgress);
  return (
    <div className="absolute inset-0 z-30 bg-[#0b1226]/98 flex flex-col overflow-y-auto">
      <div className="flex items-center gap-3 px-4 sm:px-6 py-4 sticky top-0 bg-[#0b1226] z-10">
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
      {missionSaving && (
        <div className="px-4 sm:px-6 py-1.5 text-xs text-[#39C6D8] bg-[#39C6D8]/10 flex items-center gap-2 sticky top-[60px] z-10">
          <Loader2 size={12} className="animate-spin" /> กำลังบันทึก...
        </div>
      )}
      {progressError && (
        <div className="px-4 sm:px-6 py-2 text-xs text-red-200 bg-red-500/15 flex items-center justify-between gap-2 sticky top-[60px] z-10">
          <span className="flex items-center gap-1.5">
            <AlertCircle size={13} /> บันทึกคะแนนไม่สำเร็จ — ลองใหม่
          </span>
          <button onClick={() => void retryPendingProgress()} className="underline font-semibold shrink-0">
            ลองใหม่
          </button>
        </div>
      )}
      {children}
    </div>
  );
}
