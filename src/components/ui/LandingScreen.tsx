import { useState } from "react";
import {
  Volume2,
  VolumeX,
  Trophy,
  HelpCircle,
  Play,
  Sparkles,
  Loader2,
  User,
  Users,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import AnimatedBackdrop from "./AnimatedBackdrop";
import CodeBoxInput from "./CodeBoxInput";
import AvatarCustomizer from "./AvatarCustomizer";
import { useGameStore } from "../../store/gameStore";
import { playSfx, resumeAudio, setMusicMuted, startAmbientMusic } from "../../utils/audio";
import { validateNickname } from "../../systems/validation";
import { unlockedCards, TOTAL_KNOWLEDGE_CARDS } from "../../systems/codex";

type Mode = "choose" | "solo" | "join-code" | "join-profile";

export default function LandingScreen() {
  const nickname = useGameStore((s) => s.nickname);
  const setNickname = useGameStore((s) => s.setNickname);
  const roomCode = useGameStore((s) => s.roomCode);
  const setRoomCode = useGameStore((s) => s.setRoomCode);
  const avatar = useGameStore((s) => s.avatar);
  const setAvatar = useGameStore((s) => s.setAvatar);
  const setScreen = useGameStore((s) => s.setScreen);
  const muted = useGameStore((s) => s.muted);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const startSoloRun = useGameStore((s) => s.startSoloRun);
  const checkRoomCode = useGameStore((s) => s.checkRoomCode);
  const joinRoomWithProfile = useGameStore((s) => s.joinRoomWithProfile);
  const joinBusy = useGameStore((s) => s.joinBusy);
  const joinError = useGameStore((s) => s.joinError);
  const unlockedTags = useGameStore((s) => s.unlockedTags);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [codeInput, setCodeInput] = useState(roomCode ?? "");
  const [roomName, setRoomName] = useState<string | null>(null);
  // A room code already set when this component first mounts means it came
  // from a ?room= share link — skip straight to the profile step for it.
  const [codeLocked] = useState(() => Boolean(useGameStore.getState().roomCode));
  const [mode, setMode] = useState<Mode>(() => (useGameStore.getState().roomCode ? "join-profile" : "choose"));

  const codexCount = unlockedCards(unlockedTags).length;

  const chooseMode = (next: Mode) => {
    playSfx("click", muted);
    setError("");
    if (next === "solo") setRoomCode(null);
    setMode(next);
  };

  const handleStartSolo = async () => {
    const check = validateNickname(nickname);
    if (!check.ok) {
      setError(check.reason ?? "ชื่อเล่นไม่ถูกต้อง");
      return;
    }
    resumeAudio();
    startAmbientMusic(muted);
    playSfx("click", muted);
    setNickname(check.clean);
    setLoading(true);
    startSoloRun();
    setLoading(false);
    setScreen("game");
  };

  const handleCheckCode = async () => {
    setError("");
    if (codeInput.length !== 4) {
      setError("กรอกรหัสห้องให้ครบ 4 ตัว");
      return;
    }
    setLoading(true);
    const result = await checkRoomCode(codeInput);
    setLoading(false);
    if (!result) {
      setError(useGameStore.getState().joinError ?? "เชื่อมต่อไม่ได้");
      return;
    }
    if (!result.exists) {
      setError("ไม่พบห้องนี้");
      return;
    }
    if (result.status === "closed") {
      setError("ห้องปิดแล้ว");
      return;
    }
    if (result.status === "ended") {
      setError("เกมจบแล้ว");
      return;
    }
    if (result.status === "playing" && !result.allowLateJoin) {
      setError("เกมเริ่มไปแล้ว");
      return;
    }
    setRoomCode(codeInput);
    setRoomName(result.name ?? codeInput);
    setMode("join-profile");
  };

  const handleJoin = async () => {
    const check = validateNickname(nickname);
    if (!check.ok) {
      setError(check.reason ?? "ชื่อเล่นไม่ถูกต้อง");
      return;
    }
    setError("");
    resumeAudio();
    startAmbientMusic(muted);
    playSfx("click", muted);
    const ok = await joinRoomWithProfile(check.clean, avatar);
    if (ok) {
      setScreen("lobby");
    } else {
      setError(useGameStore.getState().joinError ?? "เข้าร่วมห้องไม่สำเร็จ");
    }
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

        <p className="max-w-md text-center text-sm sm:text-base text-white/80 mb-6 leading-relaxed">
          ก้าวสู่บทบาท <span className="text-[#F5C76B] font-semibold">นักพัฒนาเมืองแห่งอนาคต</span>{" "}
          ใช้เทคโนโลยีเปลี่ยนเมืองที่ยังไม่พัฒนาให้กลายเป็นเมืองอัจฉริยะที่สมดุลทั้งอาชีพ สังคม และวัฒนธรรม
        </p>

        {mode === "choose" && (
          <div className="glass-panel rounded-2xl p-5 w-full max-w-sm flex flex-col gap-3 animate-popIn">
            <p className="text-xs text-white/60 font-medium text-center mb-1">เลือกรูปแบบการเล่น</p>
            <button
              onClick={() => chooseMode("solo")}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold text-lg flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 hover:brightness-110 active:scale-[0.98] transition"
            >
              <User size={20} /> เล่นคนเดียว
            </button>
            <button
              onClick={() => chooseMode("join-code")}
              className="w-full py-4 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-lg flex items-center justify-center gap-2 transition active:scale-[0.98]"
            >
              <Users size={20} /> เข้าร่วมห้องเรียน
            </button>

            <div className="flex gap-2 mt-1">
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
        )}

        {mode === "join-code" && (
          <div className="glass-panel rounded-2xl p-5 w-full max-w-sm flex flex-col gap-4 animate-popIn">
            <div className="flex items-center gap-2">
              <button
                onClick={() => chooseMode("choose")}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 shrink-0"
              >
                <ArrowLeft size={14} />
              </button>
              <p className="text-xs text-white/60 font-medium">ใส่รหัสห้องจากแอดมิน</p>
            </div>
            <CodeBoxInput value={codeInput} onChange={setCodeInput} />
            {error && <p className="text-red-300 text-xs text-center">{error}</p>}
            <button
              onClick={handleCheckCode}
              disabled={loading || codeInput.length !== 4}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold text-lg flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 hover:brightness-110 active:scale-[0.98] transition disabled:opacity-40"
            >
              {loading ? <Loader2 size={20} className="animate-spin" /> : <ArrowRight size={20} />}
              ถัดไป
            </button>
          </div>
        )}

        {mode === "join-profile" && (
          <div className="glass-panel rounded-2xl p-5 w-full max-w-sm flex flex-col gap-3 animate-popIn">
            <div className="flex items-center gap-2 mb-1">
              {!codeLocked && (
                <button
                  onClick={() => chooseMode("join-code")}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 shrink-0"
                >
                  <ArrowLeft size={14} />
                </button>
              )}
              <div>
                <p className="text-xs text-white/60 font-medium">เข้าร่วมห้องเรียน</p>
                {(roomName || roomCode) && (
                  <p className="text-sm font-bold text-emerald-300">
                    ห้อง {roomName ?? roomCode} ({roomCode})
                  </p>
                )}
              </div>
            </div>

            <input
              id="nickname"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                setError("");
              }}
              maxLength={16}
              placeholder="ใส่ชื่อเล่นของคุณ"
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none focus:border-[#39C6D8] placeholder:text-white/30 text-white"
            />

            <AvatarCustomizer avatar={avatar} onChange={setAvatar} />

            {(error || joinError) && <p className="text-red-300 text-xs">{error || joinError}</p>}

            <button
              onClick={handleJoin}
              disabled={joinBusy}
              className="w-full mt-1 py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold text-lg flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
            >
              {joinBusy ? <Loader2 size={20} className="animate-spin" /> : <Play size={20} fill="white" />}
              {joinBusy ? "กำลังเข้าร่วม..." : "เข้าร่วมห้อง"}
            </button>
          </div>
        )}

        {mode === "solo" && (
          <div className="glass-panel rounded-2xl p-5 w-full max-w-sm flex flex-col gap-3 animate-popIn">
            <div className="flex items-center gap-2 mb-1">
              <button
                onClick={() => chooseMode("choose")}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 shrink-0"
              >
                <ArrowLeft size={14} />
              </button>
              <p className="text-xs text-white/60 font-medium">เล่นคนเดียว</p>
            </div>

            <input
              id="nickname-solo"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && handleStartSolo()}
              maxLength={16}
              placeholder="เช่น นักพัฒนาเมือง99"
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/15 outline-none focus:border-[#39C6D8] placeholder:text-white/30 text-white"
            />

            <AvatarCustomizer avatar={avatar} onChange={setAvatar} />

            {error && <p className="text-red-300 text-xs">{error}</p>}

            <button
              onClick={handleStartSolo}
              disabled={loading}
              className="w-full mt-1 py-3.5 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold text-lg flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
            >
              {loading ? <Loader2 size={20} className="animate-spin" /> : <Play size={20} fill="white" />}
              {loading ? "กำลังเตรียมเมือง..." : "เริ่มเกม"}
            </button>
          </div>
        )}

        <p className="text-white/35 text-xs mt-6 max-w-sm text-center">
          ไม่ต้องสมัครสมาชิก ใช้เวลาเล่นประมาณ 3-5 นาที เหมาะกับทุกอุปกรณ์ · เล่นซ้ำได้เรื่อย ๆ เนื้อหาจะสุ่มใหม่ทุกครั้ง
        </p>
      </div>
    </div>
  );
}
