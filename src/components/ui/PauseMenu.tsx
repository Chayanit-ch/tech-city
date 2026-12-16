import { Play, Home, RotateCcw, Volume2, VolumeX, Music, Music2, Zap, ZapOff } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { setMusicMuted, playSfx } from "../../utils/audio";

export default function PauseMenu() {
  const setPaused = useGameStore((s) => s.setPaused);
  const setScreen = useGameStore((s) => s.setScreen);
  const startSoloRun = useGameStore((s) => s.startSoloRun);
  const leaderboardMode = useGameStore((s) => s.leaderboardMode);
  const muted = useGameStore((s) => s.muted);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const musicMuted = useGameStore((s) => s.musicMuted);
  const toggleMusicMuted = useGameStore((s) => s.toggleMusicMuted);
  const lowPerfMode = useGameStore((s) => s.lowPerfMode);
  const setLowPerfMode = useGameStore((s) => s.setLowPerfMode);

  return (
    <div className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-4">
      <div className="glass-panel rounded-2xl p-6 w-full max-w-xs flex flex-col gap-3 animate-popIn">
        <h2 className="text-center text-xl font-bold mb-2">หยุดชั่วคราว</h2>
        <button
          onClick={() => {
            playSfx("click", muted);
            setPaused(false);
          }}
          className="py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-semibold flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition"
        >
          <Play size={18} fill="white" /> เล่นต่อ
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              toggleMusicMuted();
              setMusicMuted(!musicMuted);
            }}
            className="py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
          >
            {musicMuted ? <Music2 size={16} className="opacity-40" /> : <Music size={16} />}
            เพลง
          </button>
          <button
            onClick={toggleMuted}
            className="py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            เอฟเฟกต์
          </button>
        </div>
        <button
          onClick={() => {
            playSfx("click", muted);
            setLowPerfMode(!lowPerfMode);
          }}
          className="py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
        >
          {lowPerfMode ? <ZapOff size={16} /> : <Zap size={16} />}
          {lowPerfMode ? "ปิดโหมดประหยัดพลังงาน" : "เปิดโหมดประหยัดพลังงาน"}
        </button>
        {leaderboardMode !== "cloud" && (
          <button
            onClick={() => {
              playSfx("click", muted);
              startSoloRun();
              setPaused(false);
            }}
            className="py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
          >
            <RotateCcw size={16} /> เริ่มใหม่
          </button>
        )}
        <button
          onClick={() => {
            playSfx("click", muted);
            setPaused(false);
            setScreen("landing");
          }}
          className="py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
        >
          <Home size={16} /> กลับหน้าหลัก
        </button>
      </div>
    </div>
  );
}
