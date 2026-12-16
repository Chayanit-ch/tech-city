import { useState } from "react";
import { Menu, X, Volume2, VolumeX, Music, Music2, Trophy, BookOpen, LogOut } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { setMusicMuted, playSfx } from "../../utils/audio";

/**
 * A player must never be stuck with no way out, regardless of what's on
 * screen — this button is always present in every room-mode state (lobby,
 * exploring the city, inside a mission, results) and never requires closing
 * anything else first.
 */
export default function RoomMenu() {
  const [open, setOpen] = useState(false);
  const muted = useGameStore((s) => s.muted);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const musicMuted = useGameStore((s) => s.musicMuted);
  const toggleMusicMuted = useGameStore((s) => s.toggleMusicMuted);
  const setScreen = useGameStore((s) => s.setScreen);
  const leaveRoom = useGameStore((s) => s.leaveRoom);

  const go = (screen: "leaderboard" | "codex") => {
    playSfx("click", muted);
    setOpen(false);
    setScreen(screen);
  };

  const handleLeave = () => {
    if (!confirm("ออกจากห้องนี้หรือไม่?")) return;
    playSfx("click", muted);
    setOpen(false);
    leaveRoom();
    setScreen("landing");
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed top-3 left-3 z-[70] w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-white/10"
        aria-label="เมนู"
      >
        <Menu size={18} />
      </button>

      {open && (
        <div className="fixed inset-0 z-[75] bg-black/60 flex items-start justify-start p-3" onClick={() => setOpen(false)}>
          <div
            className="glass-panel rounded-2xl p-3 w-56 flex flex-col gap-1.5 mt-14 animate-popIn"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1 mb-1">
              <p className="text-xs font-semibold text-white/50">เมนู</p>
              <button onClick={() => setOpen(false)} className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center">
                <X size={14} />
              </button>
            </div>
            <button
              onClick={() => {
                toggleMusicMuted();
                setMusicMuted(!musicMuted);
              }}
              className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 flex items-center gap-2.5 text-sm font-medium text-left"
            >
              {musicMuted ? <Music2 size={16} className="opacity-40" /> : <Music size={16} />} เพลง: {musicMuted ? "ปิด" : "เปิด"}
            </button>
            <button
              onClick={toggleMuted}
              className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 flex items-center gap-2.5 text-sm font-medium text-left"
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />} เอฟเฟกต์: {muted ? "ปิด" : "เปิด"}
            </button>
            <button
              onClick={() => go("leaderboard")}
              className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 flex items-center gap-2.5 text-sm font-medium text-left"
            >
              <Trophy size={16} className="text-[#F5C76B]" /> Leaderboard
            </button>
            <button
              onClick={() => go("codex")}
              className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 flex items-center gap-2.5 text-sm font-medium text-left"
            >
              <BookOpen size={16} className="text-[#91D9C1]" /> การ์ดความรู้
            </button>
            <button
              onClick={handleLeave}
              className="px-3 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 flex items-center gap-2.5 text-sm font-medium text-left text-red-300"
            >
              <LogOut size={16} /> ออกจากห้อง
            </button>
          </div>
        </div>
      )}
    </>
  );
}
