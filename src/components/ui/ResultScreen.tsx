import { useEffect, useState } from "react";
import { Trophy, RotateCcw, Home, Building2, BookOpen, AlertCircle, RefreshCw, Clock } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { getGrade, MISSION_MAX, TOTAL_MAX, totalScore } from "../../systems/scoring";
import { KNOWLEDGE_CARDS } from "../../systems/codex";
import { buildReview } from "../../systems/review";
import { playSfx, playMusic } from "../../utils/audio";
import { subscribeRoomStatus, subscribeRoomPlayers, rankedPlayers } from "../../services/roomService";
import type { RoomPlayerRecord, RoomStatusId } from "../../types";

const MISSION_LABELS: { key: "planner" | "puzzle" | "detective" | "future" | "rush"; label: string }[] = [
  { key: "planner", label: "นักวางผังเมือง" },
  { key: "puzzle", label: "ปริศนาเทคโนโลยี" },
  { key: "detective", label: "นักสืบวิกฤต" },
  { key: "future", label: "ตัดสินใจอนาคต" },
  { key: "rush", label: "ทบทวนความรู้" },
];

export default function ResultScreen() {
  const missions = useGameStore((s) => s.missions);
  const runContent = useGameStore((s) => s.runContent);
  const nickname = useGameStore((s) => s.nickname);
  const roomCode = useGameStore((s) => s.roomCode);
  const totalMissionTimeSec = useGameStore((s) => s.totalMissionTimeSec());
  const setScreen = useGameStore((s) => s.setScreen);
  const startSoloRun = useGameStore((s) => s.startSoloRun);
  const startRoomGame = useGameStore((s) => s.startRoomGame);
  const retryPendingSubmit = useGameStore((s) => s.retryPendingSubmit);
  const muted = useGameStore((s) => s.muted);
  const musicMuted = useGameStore((s) => s.musicMuted);
  const justUnlockedCardIds = useGameStore((s) => s.justUnlockedCardIds);
  const finalScore = useGameStore((s) => s.finalScore);
  const finalRank = useGameStore((s) => s.finalRank);
  const finalTotal = useGameStore((s) => s.finalTotal);
  const submitError = useGameStore((s) => s.submitError);
  const leaderboardMode = useGameStore((s) => s.leaderboardMode);

  const score = finalScore ?? totalScore(missions);
  const grade = getGrade(score);
  const time = totalMissionTimeSec;
  const [displayScore, setDisplayScore] = useState(0);
  const [restarting, setRestarting] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [roomStatus, setRoomStatus] = useState<RoomStatusId | null>(null);
  const [roomTestMode, setRoomTestMode] = useState(true);
  const [topPlayers, setTopPlayers] = useState<RoomPlayerRecord[]>([]);

  const isRoomMode = leaderboardMode === "cloud" && Boolean(roomCode);

  const learnedThisRun = KNOWLEDGE_CARDS.filter((c) => justUnlockedCardIds.includes(c.id));
  const reviewItems = runContent ? buildReview(runContent, missions) : [];

  useEffect(() => {
    playSfx("celebrate", muted);
    playMusic("result", musicMuted);
    const duration = 1200;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setDisplayScore(Math.round(score * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isRoomMode || !roomCode) return;
    const unsub1 = subscribeRoomStatus(roomCode, (status) => {
      setRoomStatus(status?.status ?? null);
      setRoomTestMode(status?.testMode !== false);
    });
    const unsub2 = subscribeRoomPlayers(roomCode, (players) => setTopPlayers(rankedPlayers(players).slice(0, 5)));
    return () => {
      unsub1();
      unsub2();
    };
  }, [isRoomMode, roomCode]);

  const mm = Math.floor(time / 60);
  const ss = time % 60;

  const handleReplay = async () => {
    playSfx("click", muted);
    setRestarting(true);
    if (isRoomMode) await startRoomGame();
    else startSoloRun();
    setRestarting(false);
    setScreen("game");
  };

  const handleRetrySubmit = async () => {
    setRetrying(true);
    await retryPendingSubmit();
    setRetrying(false);
  };

  const canReplayInRoom = isRoomMode && roomStatus === "playing" && !roomTestMode;
  const waitingTestModeResult = isRoomMode && roomStatus === "playing" && roomTestMode;
  const roomEnded = isRoomMode && (roomStatus === "ended" || roomStatus === "closed");

  return (
    <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#101B35] via-[#16224a] to-[#101B35] flex flex-col items-center justify-start px-4 py-8 overflow-y-auto">
      {submitError && (
        <div className="w-full max-w-md mb-4 glass-panel rounded-xl px-4 py-3 bg-red-500/15 border border-red-400/30 flex items-center gap-3">
          <AlertCircle size={18} className="text-red-300 shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-red-200 font-medium">ส่งคะแนนไม่สำเร็จ: {submitError}</p>
            <p className="text-xs text-red-200/60">คะแนนของคุณถูกเก็บไว้แล้ว ลองส่งใหม่ได้</p>
          </div>
          <button
            onClick={handleRetrySubmit}
            disabled={retrying}
            className="shrink-0 px-3 py-2 rounded-lg bg-red-400/20 hover:bg-red-400/30 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw size={14} className={retrying ? "animate-spin" : ""} /> ลองใหม่
          </button>
        </div>
      )}

      <div className="flex flex-col items-center animate-popIn">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#F5C76B] to-[#39C6D8] flex items-center justify-center shadow-lg shadow-cyan-500/30 mb-3">
          <Trophy size={36} className="text-[#101B35]" />
        </div>
        <p className="text-white/60 text-sm">{nickname}</p>
        <h2 className="text-xl font-bold text-[#F5C76B] tracking-wide mt-1">{grade.titleTh}</h2>
        <p className="text-white/40 text-xs uppercase tracking-[0.2em]">{grade.title}</p>
      </div>

      <div className="mt-6 flex flex-col items-center">
        <div className="text-6xl sm:text-7xl font-extrabold tabular-nums bg-gradient-to-r from-[#39C6D8] to-[#8875E8] bg-clip-text text-transparent">
          {displayScore}
        </div>
        <p className="text-white/50 text-sm mt-1">
          จาก {TOTAL_MAX} คะแนน · เวลาภารกิจ {mm}:{ss.toString().padStart(2, "0")}
        </p>
        {roomCode && (
          <p className="text-xs text-white/40 mt-1">
            ห้อง {roomCode}{" "}
            {finalRank ? `· อันดับของคุณ #${finalRank}${finalTotal ? ` จาก ${finalTotal}` : ""}` : ""} ·{" "}
            {isRoomMode ? "บันทึกแบบ LIVE" : "บันทึกแบบ LOCAL"}
          </p>
        )}
      </div>

      <p className="max-w-md text-center text-sm text-white/75 mt-4 leading-relaxed glass-panel rounded-xl px-4 py-3">
        {grade.message}
      </p>

      <div className="w-full max-w-md mt-6 flex flex-col gap-2">
        {MISSION_LABELS.map(({ key, label }) => {
          const m = missions[key];
          const max = MISSION_MAX[key];
          const pct = Math.round((m.score / max) * 100);
          return (
            <div key={key} className="glass-panel rounded-lg px-4 py-2.5">
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium">{label}</span>
                <span className="text-[#91D9C1] font-semibold">
                  {m.score}/{max}
                </span>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#39C6D8] to-[#8875E8] transition-all duration-700"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {isRoomMode && topPlayers.length > 0 && (
        <div className="w-full max-w-md mt-6">
          <p className="text-sm font-semibold text-[#F5C76B] mb-2 flex items-center gap-2">
            <Trophy size={16} /> อันดับในห้องตอนนี้
          </p>
          <div className="flex flex-col gap-1.5">
            {topPlayers.map((p, i) => (
              <div
                key={p.id}
                className={`glass-panel rounded-lg px-3 py-2 flex items-center justify-between text-sm ${
                  p.nickname === nickname ? "ring-1 ring-[#39C6D8]" : ""
                }`}
              >
                <span className="truncate">
                  #{i + 1} {p.nickname}
                </span>
                <span className="font-bold text-[#F5C76B]">{p.bestScore}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {learnedThisRun.length > 0 && (
        <div className="w-full max-w-md mt-6">
          <p className="text-sm font-semibold text-[#91D9C1] mb-2 flex items-center gap-2">
            <BookOpen size={16} /> สิ่งที่คุณได้เรียนรู้รอบนี้
          </p>
          <div className="flex flex-col gap-2">
            {learnedThisRun.map((c) => (
              <div key={c.id} className="glass-panel rounded-lg px-3 py-2">
                <p className="text-sm font-medium">{c.title}</p>
                <p className="text-xs text-white/60 leading-relaxed">{c.fact}</p>
                <p className="text-[10px] text-white/35 mt-1">📘 รายงาน {c.reportRef}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {reviewItems.length > 0 && (
        <div className="w-full max-w-md mt-6">
          <p className="text-sm font-semibold text-[#F5C76B] mb-2 flex items-center gap-2">
            <AlertCircle size={16} /> จุดที่ควรทบทวน
          </p>
          <div className="flex flex-col gap-2">
            {reviewItems.map((item, i) => (
              <div key={i} className="glass-panel rounded-lg px-3 py-2">
                <p className="text-sm font-medium">{item.title}</p>
                <p className="text-xs text-white/60 leading-relaxed">{item.detail}</p>
                {item.reportRef && <p className="text-[10px] text-white/35 mt-1">📘 รายงาน {item.reportRef}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="w-full max-w-md mt-6 flex flex-col sm:flex-row gap-2">
        <button
          onClick={() => {
            playSfx("click", muted);
            setScreen("game");
          }}
          className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
        >
          <Building2 size={16} /> ดูเมืองของฉัน
        </button>
        <button
          onClick={() => {
            playSfx("click", muted);
            setScreen("leaderboard");
          }}
          className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
        >
          <Trophy size={16} /> ดู Leaderboard
        </button>
      </div>
      <div className="w-full max-w-md mt-2 flex flex-col sm:flex-row gap-2 pb-8">
        {(!isRoomMode || canReplayInRoom) && (
          <button
            onClick={handleReplay}
            disabled={restarting}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-semibold flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
          >
            <RotateCcw size={16} /> {restarting ? "กำลังสุ่มเมืองใหม่..." : "เล่นอีกครั้ง"}
          </button>
        )}
        {roomEnded && (
          <div className="flex-1 py-3 rounded-xl bg-white/5 flex items-center justify-center gap-2 text-sm text-white/60">
            <Clock size={16} /> รอผลประกาศบนจอ
          </div>
        )}
        {waitingTestModeResult && (
          <div className="flex-1 py-3 rounded-xl bg-white/5 flex items-center justify-center gap-2 text-sm text-white/60">
            <Clock size={16} /> ส่งคำตอบแล้ว รอประกาศผล
          </div>
        )}
        <button
          onClick={() => {
            playSfx("click", muted);
            // Reached from the post-game results hub too — if the room has
            // already ended, go back there instead of stranding the player
            // on landing (RoomStatusWatcher won't re-fire once roomEndedSeen
            // is true).
            const s = useGameStore.getState();
            setScreen(s.roomCode && s.roomEndedSeen ? "ended" : "landing");
          }}
          className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-medium"
        >
          <Home size={16} /> {roomEnded ? "กลับไปหน้าผลคะแนน" : "กลับหน้าหลัก"}
        </button>
      </div>
    </div>
  );
}
