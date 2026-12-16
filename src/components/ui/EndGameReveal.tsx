import { useEffect, useRef, useState } from "react";
import { Trophy, BookOpen, ClipboardList, Home, Crown } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { subscribeRoomStatus, type RoomStatusInfo } from "../../services/roomService";
import { computeRevealTiming } from "../../systems/endGameReveal";
import { playSfx, playMusic } from "../../utils/audio";
import AvatarBadge from "./AvatarBadge";
import Confetti from "./Confetti";
import type { FinalRankingEntry } from "../../types";

const medalColors = ["#F5C76B", "#C7CEDA", "#D18A5B"];

function CountUp({ target, active }: { target: number; active: boolean }) {
  const [value, setValue] = useState(active ? 0 : target);
  useEffect(() => {
    if (!active) {
      setValue(target);
      return;
    }
    const start = performance.now();
    const duration = 450;
    let raf: number;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * p));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, target]);
  return <>{value}</>;
}

/**
 * Every player client listens to the room doc; once status flips to "ended"
 * App.tsx routes here regardless of what the player was doing (mission,
 * exploring the city, paused) so nobody is ever left stuck. The whole
 * sequence (splash -> drumroll -> reveal -> podium -> results hub) is driven
 * purely by elapsed time since room.endedAt via computeRevealTiming, so
 * /screen running the exact same function stays in step automatically.
 */
export default function EndGameReveal() {
  const roomCode = useGameStore((s) => s.roomCode);
  const playerId = useGameStore((s) => s.playerId);
  const nickname = useGameStore((s) => s.nickname);
  const muted = useGameStore((s) => s.muted);
  const musicMuted = useGameStore((s) => s.musicMuted);
  const setScreen = useGameStore((s) => s.setScreen);
  const setRoomEndedSeen = useGameStore((s) => s.setRoomEndedSeen);
  const leaveRoom = useGameStore((s) => s.leaveRoom);

  const [status, setStatus] = useState<RoomStatusInfo | null>(null);
  const [now, setNow] = useState(Date.now());
  const lastPhase = useRef<string | null>(null);
  const myRowRef = useRef<HTMLDivElement | null>(null);
  const scrolledToMe = useRef(false);

  useEffect(() => {
    setRoomEndedSeen(true);
  }, [setRoomEndedSeen]);

  useEffect(() => {
    if (!roomCode) return;
    const unsub = subscribeRoomStatus(roomCode, setStatus);
    return unsub;
  }, [roomCode]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, []);

  const ranking: FinalRankingEntry[] = status?.finalRanking ?? [];
  const total = ranking.length;
  const elapsed = status?.endedAt ? now - status.endedAt : 0;
  const { phase, revealedCount } = computeRevealTiming(elapsed, total);

  useEffect(() => {
    if (lastPhase.current === phase) return;
    lastPhase.current = phase;
    if (phase === "splash") {
      playSfx("complete", muted);
      playMusic("result", musicMuted);
    } else if (phase === "drumroll") {
      playSfx("shuffle", muted);
    } else if (phase === "podium") {
      playSfx("celebrate", muted);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const myIndex = ranking.findIndex((p) => p.playerId === playerId || p.nickname === nickname);
  const myRevealed = myIndex >= 0 && revealedCount >= total - myIndex;

  useEffect(() => {
    if (myRevealed && !scrolledToMe.current) {
      scrolledToMe.current = true;
      myRowRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [myRevealed]);

  const handleLeave = () => {
    if (!confirm("ออกจากห้องนี้หรือไม่?")) return;
    playSfx("click", muted);
    leaveRoom();
    setScreen("landing");
  };

  // Never show an empty screen while finalRanking hasn't arrived yet.
  if (!status?.endedAt || total === 0) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0b1226] flex flex-col items-center justify-center gap-3 text-white/60">
        <div className="w-10 h-10 border-2 border-white/20 border-t-[#39C6D8] rounded-full animate-spin" />
        <p className="text-sm">กำลังสรุปผล…</p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#101B35] via-[#16224a] to-[#0b1226] overflow-y-auto">
      {phase === "splash" && (
        <div className="fixed inset-0 flex items-center justify-center bg-[#0b1226]">
          <h1 className="text-6xl sm:text-7xl font-extrabold text-[#F5C76B] animate-popIn">จบเกม!</h1>
        </div>
      )}

      {phase === "drumroll" && (
        <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-[#0b1226]">
          <Trophy size={48} className="text-[#F5C76B] animate-floatUp" />
          <p className="text-2xl font-bold animate-pulse">กำลังประกาศผล…</p>
        </div>
      )}

      {(phase === "reveal" || phase === "podium" || phase === "hub") && (
        <div className="flex flex-col items-center px-4 py-8 min-h-full">
          <h1 className="text-2xl font-extrabold mb-1 bg-gradient-to-r from-[#39C6D8] to-[#F5C76B] bg-clip-text text-transparent">
            ผลการแข่งขัน
          </h1>
          {myIndex >= 0 && revealedCount > 0 && (
            <p className="text-sm text-white/70 mb-4">
              คุณได้อันดับที่ {myIndex + 1} จาก {total}
            </p>
          )}

          {phase === "podium" && (
            <>
              <Confetti />
              <div className="flex items-end gap-4 sm:gap-6 my-6 animate-popIn">
                {[1, 0, 2].map((rankIdx) => {
                  const p = ranking[rankIdx];
                  if (!p) return <div key={rankIdx} className="w-24 sm:w-32" />;
                  const height = rankIdx === 0 ? 150 : rankIdx === 1 ? 110 : 85;
                  return (
                    <div key={p.playerId} className="flex flex-col items-center gap-1.5">
                      <AvatarBadge avatar={p.avatar} size={48} />
                      <p className="font-bold text-sm truncate max-w-[90px]">{p.nickname}</p>
                      <p className="text-lg font-extrabold" style={{ color: medalColors[rankIdx] }}>
                        {p.score}
                      </p>
                      <div
                        className="w-20 sm:w-28 rounded-t-xl flex items-start justify-center pt-1.5 text-xl font-extrabold text-[#101B35]"
                        style={{ height, background: medalColors[rankIdx] }}
                      >
                        #{rankIdx + 1}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <div className="w-full max-w-md flex flex-col gap-2 pb-6">
            {ranking.map((p, i) => {
              const revealed = revealedCount >= total - i;
              const isMe = p.playerId === playerId || p.nickname === nickname;
              const isTop3 = i < 3;
              return (
                <div
                  key={p.playerId}
                  ref={isMe ? myRowRef : undefined}
                  className={`glass-panel rounded-xl px-4 py-2.5 flex items-center gap-3 transition-all duration-300 ${
                    revealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"
                  } ${isMe ? "ring-2 ring-[#39C6D8]" : ""}`}
                >
                  <span
                    className="w-7 text-center font-bold shrink-0"
                    style={{ color: isTop3 ? medalColors[i] : "rgba(255,255,255,0.6)" }}
                  >
                    {isTop3 ? <Crown size={16} className="inline" /> : i + 1}
                  </span>
                  <AvatarBadge avatar={p.avatar} size={30} />
                  <span className="flex-1 truncate text-sm font-medium">
                    {p.nickname} {isMe && <span className="text-[#39C6D8]">(คุณ)</span>}
                  </span>
                  <span className="font-bold text-[#F5C76B] tabular-nums">
                    <CountUp target={p.score} active={revealed} />
                  </span>
                </div>
              );
            })}
          </div>

          {phase !== "hub" && (
            <p className="text-xs text-white/30 mb-4">
              กำลังเปิดเผยอันดับ... {Math.min(revealedCount, total)}/{total}
            </p>
          )}

          {phase === "hub" && (
            <div className="w-full max-w-md grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              <button
                onClick={() => {
                  playSfx("click", muted);
                  setScreen("leaderboard");
                }}
                className="py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-semibold"
              >
                <Trophy size={16} /> ดู Leaderboard ทั้งหมด
              </button>
              <button
                onClick={() => {
                  playSfx("click", muted);
                  setScreen("codex");
                }}
                className="py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-semibold"
              >
                <BookOpen size={16} /> การ์ดความรู้ที่ได้รอบนี้
              </button>
              <button
                onClick={() => {
                  playSfx("click", muted);
                  setScreen("result");
                }}
                className="py-3 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center gap-2 text-sm font-semibold"
              >
                <ClipboardList size={16} /> สรุปผลของฉัน
              </button>
              <button
                onClick={handleLeave}
                className="py-3 rounded-xl bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-bold flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition"
              >
                <Home size={16} /> กลับหน้าหลัก
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
