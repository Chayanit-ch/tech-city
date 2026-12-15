import { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Crown, Users } from "lucide-react";
import { subscribeLeaderboard } from "../services/leaderboardService";
import { subscribeRoomStats } from "../services/roomService";
import type { LeaderboardEntry } from "../types";

const medalColors = ["#F5C76B", "#C7CEDA", "#D18A5B"];

export default function ScreenPage() {
  const roomCode = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get("room") || "").trim().toUpperCase();
  }, []);

  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [playerCount, setPlayerCount] = useState(0);
  const prevRanks = useRef<Record<string, number>>({});
  const [movement, setMovement] = useState<Record<string, "up" | "down" | null>>({});

  const joinUrl = `${window.location.origin}/?room=${roomCode}`;

  useEffect(() => {
    if (!roomCode) return;
    const unsub1 = subscribeLeaderboard(roomCode, (data) => {
      const moves: Record<string, "up" | "down" | null> = {};
      data.forEach((entry, idx) => {
        const prev = prevRanks.current[entry.id];
        if (prev !== undefined) {
          if (idx < prev) moves[entry.id] = "up";
          else if (idx > prev) moves[entry.id] = "down";
        }
        prevRanks.current[entry.id] = idx;
      });
      setMovement(moves);
      setEntries(data);
      const t = setTimeout(() => setMovement({}), 1500);
      return () => clearTimeout(t);
    }, 10);
    const unsub2 = subscribeRoomStats(roomCode, (stats) => setPlayerCount(stats.count));
    return () => {
      unsub1();
      unsub2();
    };
  }, [roomCode]);

  if (!roomCode) {
    return (
      <div className="w-full h-full bg-[#101B35] flex items-center justify-center text-white/60">
        เพิ่ม ?room=รหัสห้อง ต่อท้าย URL เช่น /screen?room=TC7K
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-[#101B35] via-[#16224a] to-[#0b1226] flex p-8 gap-8 overflow-hidden">
      <div className="w-[340px] shrink-0 flex flex-col items-center gap-5">
        <div>
          <p className="text-sm text-white/50 text-center mb-1">สแกนเพื่อเข้าร่วม</p>
          <div className="bg-white p-4 rounded-2xl">
            <QRCodeSVG value={joinUrl} size={260} />
          </div>
        </div>
        <div className="text-center">
          <p className="text-sm text-white/50">รหัสห้อง</p>
          <p className="text-6xl font-extrabold tracking-[0.2em] text-[#F5C76B]">{roomCode}</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-full glass-panel">
          <Users size={18} className="text-[#39C6D8]" />
          <span className="text-lg font-semibold">{playerCount} คน</span>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0">
        <h1 className="text-3xl font-extrabold mb-4 bg-gradient-to-r from-[#39C6D8] to-[#8875E8] bg-clip-text text-transparent">
          TECH CITY — CITY RANKING
        </h1>
        <div className="flex-1 flex flex-col gap-2 overflow-y-auto pr-2">
          {entries.length === 0 && (
            <p className="text-white/40 text-xl mt-10 text-center">รอผู้เล่นคนแรก...</p>
          )}
          {entries.map((entry, i) => {
            const isTop3 = i < 3;
            const move = movement[entry.id];
            return (
              <div
                key={entry.id}
                className={`rounded-2xl px-6 py-4 flex items-center gap-4 glass-panel transition-all duration-500 ${
                  move === "up" ? "ring-2 ring-emerald-400" : ""
                }`}
              >
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-xl shrink-0"
                  style={{
                    background: isTop3 ? medalColors[i] : "rgba(255,255,255,0.08)",
                    color: isTop3 ? "#101B35" : "#fff",
                  }}
                >
                  {isTop3 ? <Crown size={22} /> : i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-2xl truncate">{entry.nickname}</p>
                  <p className="text-sm text-white/40">
                    เวลาภารกิจ {Math.floor(entry.timeSeconds / 60)}:{(entry.timeSeconds % 60).toString().padStart(2, "0")}
                    {entry.runs && entry.runs > 1 ? ` · เล่น ${entry.runs} รอบ` : ""}
                  </p>
                </div>
                <div className="text-4xl font-extrabold text-[#F5C76B] tabular-nums">{entry.score}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
