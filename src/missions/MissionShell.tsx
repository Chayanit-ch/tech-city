import { ArrowLeft } from "lucide-react";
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
