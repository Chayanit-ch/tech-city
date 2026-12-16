import { useEffect, useState } from "react";
import { ArrowLeft, Crown, Medal, Info } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { subscribeRoomPlayers, rankedPlayers, displayScore } from "../../services/roomService";
import { getLocalLeaderboard } from "../../services/storageService";
import { isFirebaseConfigured } from "../../services/firebase";
import type { LeaderboardEntry } from "../../types";
import { playSfx } from "../../utils/audio";

const medalColors = ["#F5C76B", "#C7CEDA", "#D18A5B"];

export default function LeaderboardScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const nickname = useGameStore((s) => s.nickname);
  const roomCode = useGameStore((s) => s.roomCode);
  const muted = useGameStore((s) => s.muted);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [connError, setConnError] = useState(false);

  const isLive = Boolean(roomCode) && isFirebaseConfigured;

  useEffect(() => {
    if (!roomCode || !isFirebaseConfigured) {
      setEntries(getLocalLeaderboard());
      setLoading(false);
      return;
    }
    const unsub = subscribeRoomPlayers(roomCode, (players, error) => {
      setConnError(Boolean(error));
      setEntries(
        rankedPlayers(players).map((p) => ({
          id: p.id,
          nickname: p.nickname,
          score: displayScore(p),
          timeSeconds: p.bestTimeSec,
          createdAt: 0,
          runs: p.runs,
        }))
      );
      setLoading(false);
    });
    return () => unsub();
  }, [roomCode]);

  const goBack = () => {
    playSfx("click", muted);
    const s = useGameStore.getState();
    if (s.roomCode && s.roomEndedSeen) setScreen("ended");
    else if (s.finalScore !== null) setScreen("result");
    else if (s.nickname && s.runContent) setScreen("game");
    else setScreen("landing");
  };

  return (
    <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#101B35] to-[#16224a] flex flex-col items-center px-4 py-6 overflow-y-auto">
      <div className="w-full max-w-lg flex items-center gap-3 mb-2">
        <button onClick={goBack} className="w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-white/10">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 className="text-lg font-bold">TECH CITY — CITY RANKING</h2>
          <p className="text-xs text-white/50">{roomCode ? `ห้อง ${roomCode}` : "อันดับนักพัฒนาเมืองที่เก่งที่สุด"}</p>
        </div>
      </div>

      {connError ? (
        <div className="w-full max-w-lg mb-3 rounded-lg px-3 py-2 text-xs flex items-center gap-2 bg-red-500/15 text-red-200 animate-pulse">
          <Info size={14} />
          กำลังเชื่อมต่อใหม่...
        </div>
      ) : (
        <div
          className={`w-full max-w-lg mb-3 rounded-lg px-3 py-2 text-xs flex items-center gap-2 ${
            isLive ? "bg-emerald-500/15 text-emerald-200" : "bg-yellow-500/15 text-yellow-200"
          }`}
        >
          <Info size={14} />
          {isLive
            ? "เชื่อมต่อ Cloud Leaderboard แล้ว — อันดับอัปเดตแบบเรียลไทม์จากผู้เล่นทุกคนในห้องนี้"
            : "โหมดสาธิต: อันดับนี้บันทึกเฉพาะในเบราว์เซอร์นี้เท่านั้น (ยังไม่ได้เชื่อมต่อห้อง/Cloud)"}
        </div>
      )}

      <div className="w-full max-w-lg flex flex-col gap-2 pb-6">
        {loading && <p className="text-center text-white/40 text-sm mt-10">กำลังโหลดอันดับ...</p>}
        {!loading && entries.length === 0 && (
          <p className="text-center text-white/40 text-sm mt-10">ยังไม่มีผู้เล่นในตารางอันดับ มาเป็นคนแรกกันเลย!</p>
        )}
        {entries.map((entry, i) => {
          const isMe = entry.nickname === nickname;
          const mm = Math.floor(entry.timeSeconds / 60);
          const ss = entry.timeSeconds % 60;
          const isTop3 = i < 3;
          return (
            <div
              key={entry.id}
              className={`rounded-xl px-4 py-3 flex items-center gap-3 glass-panel animate-popIn ${
                isMe ? "ring-2 ring-[#39C6D8]" : ""
              }`}
              style={{ animationDelay: `${Math.min(i, 8) * 0.04}s` }}
            >
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
                style={{
                  background: isTop3 ? medalColors[i] : "rgba(255,255,255,0.08)",
                  color: isTop3 ? "#101B35" : "#fff",
                }}
              >
                {isTop3 ? <Crown size={16} /> : i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate text-sm">
                  {entry.nickname} {isMe && <span className="text-[#39C6D8] text-xs">(คุณ)</span>}
                  {entry.runs && entry.runs > 1 ? <span className="text-white/30 text-xs"> · เล่น {entry.runs} รอบ</span> : null}
                </p>
                <p className="text-xs text-white/40">
                  เวลาภารกิจ {mm}:{ss.toString().padStart(2, "0")}
                </p>
              </div>
              <div className="text-lg font-bold text-[#F5C76B] tabular-nums">{entry.score}</div>
              {isTop3 && <Medal size={16} style={{ color: medalColors[i] }} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
