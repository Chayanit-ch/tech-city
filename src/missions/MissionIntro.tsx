import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { useGameStore } from "../store/gameStore";
import type { MissionId } from "../types";
import { playSfx } from "../utils/audio";

interface Props {
  missionId: MissionId;
  icon: LucideIcon;
  title: string;
  line: string;
  onDone: () => void;
}

/** Shown once per mission, ever (persisted in localStorage). Skipped silently on later runs. */
export default function MissionIntro({ missionId, icon: Icon, title, line, onDone }: Props) {
  const seenTutorials = useGameStore((s) => s.seenTutorials);
  const markTutorialSeen = useGameStore((s) => s.markTutorialSeen);
  const muted = useGameStore((s) => s.muted);
  const alreadySeen = seenTutorials.includes(missionId);
  const started = useRef(false);

  useEffect(() => {
    if (alreadySeen && !started.current) {
      started.current = true;
      onDone();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alreadySeen]);

  if (alreadySeen) return null;

  return (
    <div className="absolute inset-0 z-40 bg-[#0b1226]/95 backdrop-blur-md flex flex-col items-center justify-center px-6 text-center animate-fadeIn">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#39C6D8] to-[#8875E8] flex items-center justify-center mb-4 animate-floatUp">
        <Icon size={28} />
      </div>
      <h2 className="text-lg font-bold mb-2">{title}</h2>
      <p className="text-sm text-white/70 max-w-xs leading-relaxed mb-6">{line}</p>
      <button
        onClick={() => {
          playSfx("click", muted);
          markTutorialSeen(missionId);
          if (!started.current) {
            started.current = true;
            onDone();
          }
        }}
        className="px-8 py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold hover:brightness-110 active:scale-[0.98] transition"
      >
        เข้าใจแล้ว
      </button>
    </div>
  );
}
