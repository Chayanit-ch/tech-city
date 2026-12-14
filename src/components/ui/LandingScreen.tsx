import { useState } from "react";
import { Volume2, VolumeX, Trophy, HelpCircle, Play } from "lucide-react";
import AnimatedBackdrop from "./AnimatedBackdrop";
import { useGameStore } from "../../store/gameStore";
import { playSfx, resumeAudio, setMusicMuted, startAmbientMusic } from "../../utils/audio";

export default function LandingScreen() {
  const nickname = useGameStore((s) => s.nickname);
  const setNickname = useGameStore((s) => s.setNickname);
  const setScreen = useGameStore((s) => s.setScreen);
  const muted = useGameStore((s) => s.muted);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const tutorialSeen = useGameStore((s) => s.tutorialSeen);
  const resetGame = useGameStore((s) => s.resetGame);
  const [error, setError] = useState("");

  const handleStart = () => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      setError("กรุณาใส่ชื่อเล่นก่อนเริ่มเกม");
      return;
    }
    if (trimmed.length > 16) {
      setError("ชื่อเล่นต้องไม่เกิน 16 ตัวอักษร");
      return;
    }
    resumeAudio();
    startAmbientMusic(muted);
    playSfx("click", muted);
    resetGame();
    setNickname(trimmed);
    setScreen(tutorialSeen ? "game" : "tutorial");
  };

  const handleMute = () => {
    resumeAudio();
    toggleMuted();
    setMusicMuted(!muted);
  };

  return (
    <div className="w-full h-full relative flex flex-col items-center justify-center px-4 overflow-y-auto py-8">
      <AnimatedBackdrop />

      <button
        onClick={handleMute}
        className="absolute top-4 right-4 w-11 h-11 rounded-full glass-panel flex items-center justify-center hover:bg-white/10 transition"
        aria-label="เปิด/ปิดเสียง"
      >
        {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
      </button>

      <div className="flex flex-col items-center gap-2 mb-6 animate-fadeIn">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-400 to-indigo-500 flex items-center justify-center shadow-lg shadow-cyan-500/30 animate-floatUp">
            <span className="text-2xl">🏙️</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-shadow bg-gradient-to-r from-[#39C6D8] via-[#8875E8] to-[#F5C76B] bg-clip-text text-transparent">
            TECH CITY
          </h1>
        </div>
        <p className="text-sm sm:text-base tracking-[0.3em] text-[#91D9C1] font-medium uppercase">
          Build a Smarter Future
        </p>
      </div>

      <p className="max-w-md text-center text-sm sm:text-base text-white/80 mb-6 leading-relaxed">
        ก้าวสู่บทบาท <span className="text-[#F5C76B] font-semibold">นักพัฒนาเมืองแห่งอนาคต</span>{" "}
        ใช้เทคโนโลยีเปลี่ยนเมืองที่ยังไม่พัฒนาให้กลายเป็นเมืองอัจฉริยะที่สมดุลทั้งอาชีพ สังคม และวัฒนธรรม
      </p>

      <div className="glass-panel rounded-2xl p-5 w-full max-w-sm flex flex-col gap-3 animate-popIn">
        <label className="text-xs text-white/60 font-medium" htmlFor="nickname">
          ใส่ชื่อเล่นของคุณ
        </label>
        <input
          id="nickname"
          value={nickname}
          onChange={(e) => {
            setNickname(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => e.key === "Enter" && handleStart()}
          maxLength={16}
          placeholder="เช่น นักพัฒนาเมือง99"
          className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none focus:border-[#39C6D8] placeholder:text-white/30 text-white"
        />
        {error && <p className="text-red-300 text-xs">{error}</p>}

        <button
          onClick={handleStart}
          className="w-full mt-1 py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold text-lg flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 hover:brightness-110 active:scale-[0.98] transition"
        >
          <Play size={20} fill="white" /> เริ่มเกม
        </button>

        <div className="flex gap-2">
          <button
            onClick={() => {
              playSfx("click", muted);
              setScreen("leaderboard");
            }}
            className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
          >
            <Trophy size={16} className="text-[#F5C76B]" /> Leaderboard
          </button>
          <button
            onClick={() => {
              playSfx("click", muted);
              setScreen("tutorial");
            }}
            className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
          >
            <HelpCircle size={16} className="text-[#39C6D8]" /> วิธีเล่น
          </button>
        </div>
      </div>

      <p className="text-white/35 text-xs mt-6 max-w-sm text-center">
        ไม่ต้องสมัครสมาชิก ใช้เวลาเล่นประมาณ 3-5 นาที เหมาะกับทุกอุปกรณ์
      </p>
    </div>
  );
}
