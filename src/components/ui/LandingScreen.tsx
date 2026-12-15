import { useState } from "react";
import { Volume2, VolumeX, Trophy, HelpCircle, Play, Sparkles, Loader2 } from "lucide-react";
import AnimatedBackdrop from "./AnimatedBackdrop";
import { useGameStore } from "../../store/gameStore";
import { playSfx, resumeAudio, setMusicMuted, startAmbientMusic } from "../../utils/audio";
import { validateNickname, validateRoomCode, normalizeRoomCode } from "../../systems/validation";
import { cloudIntended } from "../../services/leaderboardService";
import { unlockedCards, TOTAL_KNOWLEDGE_CARDS } from "../../systems/codex";

export default function LandingScreen() {
  const nickname = useGameStore((s) => s.nickname);
  const setNickname = useGameStore((s) => s.setNickname);
  const roomCode = useGameStore((s) => s.roomCode);
  const setRoomCode = useGameStore((s) => s.setRoomCode);
  const setScreen = useGameStore((s) => s.setScreen);
  const muted = useGameStore((s) => s.muted);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const startNewRun = useGameStore((s) => s.startNewRun);
  const unlockedTags = useGameStore((s) => s.unlockedTags);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const codexCount = unlockedCards(unlockedTags).length;

  const handleStart = async () => {
    const check = validateNickname(nickname);
    if (!check.ok) {
      setError(check.reason ?? "ชื่อเล่นไม่ถูกต้อง");
      return;
    }
    if (roomCode && !validateRoomCode(roomCode)) {
      setError("รหัสห้องไม่ถูกต้อง (ตัวอักษร/ตัวเลข 4-8 ตัว)");
      return;
    }
    resumeAudio();
    startAmbientMusic(muted);
    playSfx("click", muted);
    setNickname(check.clean);
    setLoading(true);
    await startNewRun();
    setLoading(false);
    setScreen("game");
  };

  const handleMute = () => {
    resumeAudio();
    toggleMuted();
    setMusicMuted(!muted);
  };

  const showLiveBadge = cloudIntended && Boolean(roomCode);

  return (
    <div className="w-full h-full relative flex flex-col items-center justify-center px-4 overflow-y-auto py-8">
      <AnimatedBackdrop />

      <button
        onClick={handleMute}
        className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full glass-panel flex items-center justify-center hover:bg-white/10 transition"
        aria-label="เปิด/ปิดเสียง"
      >
        {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
      </button>

      <div className="relative z-10 flex flex-col items-center w-full">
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

      <p className="max-w-md text-center text-sm sm:text-base text-white/80 mb-4 leading-relaxed">
        ก้าวสู่บทบาท <span className="text-[#F5C76B] font-semibold">นักพัฒนาเมืองแห่งอนาคต</span>{" "}
        ใช้เทคโนโลยีเปลี่ยนเมืองที่ยังไม่พัฒนาให้กลายเป็นเมืองอัจฉริยะที่สมดุลทั้งอาชีพ สังคม และวัฒนธรรม
      </p>

      {roomCode && (
        <div
          className={`mb-4 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 ${
            showLiveBadge ? "bg-emerald-500/20 text-emerald-300" : "bg-yellow-500/20 text-yellow-200"
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${showLiveBadge ? "bg-emerald-400" : "bg-yellow-400"}`} />
          ห้อง {roomCode} · {showLiveBadge ? "LIVE" : "LOCAL"}
        </div>
      )}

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

        {!roomCode && (
          <input
            value={roomCode ?? ""}
            onChange={(e) => setRoomCode(e.target.value ? normalizeRoomCode(e.target.value) : null)}
            maxLength={8}
            placeholder="รหัสห้อง (ถ้ามี) — เว้นว่างเพื่อเล่นเดี่ยว"
            className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 outline-none focus:border-[#39C6D8] placeholder:text-white/25 text-white text-sm tracking-widest text-center"
          />
        )}

        {error && <p className="text-red-300 text-xs">{error}</p>}

        <button
          onClick={handleStart}
          disabled={loading}
          className="w-full mt-1 py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold text-lg flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
        >
          {loading ? <Loader2 size={20} className="animate-spin" /> : <Play size={20} fill="white" />}
          {loading ? "กำลังเตรียมเมือง..." : "เริ่มเกม"}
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

        <button
          onClick={() => {
            playSfx("click", muted);
            setScreen("codex");
          }}
          className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 transition flex items-center justify-center gap-2 text-xs font-medium text-white/70"
        >
          <Sparkles size={14} className="text-[#91D9C1]" /> การ์ดความรู้ที่สะสมแล้ว {codexCount}/{TOTAL_KNOWLEDGE_CARDS}
        </button>
      </div>

      <p className="text-white/35 text-xs mt-6 max-w-sm text-center">
        ไม่ต้องสมัครสมาชิก ใช้เวลาเล่นประมาณ 3-5 นาที เหมาะกับทุกอุปกรณ์ · เล่นซ้ำได้เรื่อย ๆ เนื้อหาจะสุ่มใหม่ทุกครั้ง
      </p>
      </div>
    </div>
  );
}
