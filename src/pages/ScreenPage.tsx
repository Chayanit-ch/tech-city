import { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Crown, Users, AlertCircle, CheckCircle2 } from "lucide-react";
import {
  subscribeRoomPlayers,
  subscribeRoomStatus,
  subscribeItemStats,
  isPlayerOnline,
  displayScore,
  compareByScore,
  type RoomStatusInfo,
  type ItemStatsEntry,
} from "../services/roomService";
import AvatarBadge from "../components/ui/AvatarBadge";
import Confetti from "../components/ui/Confetti";
import DiscussionCard from "../components/ui/DiscussionCard";
import { playSfx, resumeAudio } from "../utils/audio";
import { computeRevealTiming, hubStartMs } from "../systems/endGameReveal";
import type { RoomPlayerRecord } from "../types";
import { MISSION_ORDER } from "../types";

const SLIDE_MS = 8000;

const medalColors = ["#F5C76B", "#C7CEDA", "#D18A5B"];
const MISSION_COUNT = MISSION_ORDER.length;

function useElapsed(startedAt: number | null) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!startedAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [startedAt]);
  if (!startedAt) return "0:00";
  const sec = Math.max(0, Math.floor((now - startedAt) / 1000));
  return `${Math.floor(sec / 60)}:${(sec % 60).toString().padStart(2, "0")}`;
}

export default function ScreenPage() {
  const roomCode = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get("room") || "").trim().toUpperCase();
  }, []);

  const [players, setPlayers] = useState<RoomPlayerRecord[]>([]);
  const [roomInfo, setRoomInfo] = useState<RoomStatusInfo | null>(null);
  const [itemStats, setItemStats] = useState<ItemStatsEntry[]>([]);
  const [connError, setConnError] = useState(false);
  const prevRanks = useRef<Record<string, number>>({});
  const [movement, setMovement] = useState<Record<string, "up" | "down" | null>>({});
  const [now, setNow] = useState(Date.now());
  const status = roomInfo?.status ?? null;

  const joinUrl = `${window.location.origin}/?room=${roomCode}`;
  const elapsed = useElapsed(roomInfo?.startedAt ?? null);

  useEffect(() => {
    if (status !== "ended") return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [status]);

  useEffect(() => {
    if (!roomCode) return;
    const unsub1 = subscribeRoomPlayers(roomCode, (data, error) => {
      setConnError(Boolean(error));
      const ranked = [...data].sort(compareByScore);
      const moves: Record<string, "up" | "down" | null> = {};
      ranked.forEach((entry, idx) => {
        const prev = prevRanks.current[entry.id];
        if (prev !== undefined) {
          if (idx < prev) moves[entry.id] = "up";
          else if (idx > prev) moves[entry.id] = "down";
        }
        prevRanks.current[entry.id] = idx;
      });
      setMovement(moves);
      setPlayers(data);
      if (Object.values(moves).some((m) => m === "up")) playSfx("rankUp", false);
      const t = setTimeout(() => setMovement({}), 1500);
      return () => clearTimeout(t);
    });
    const unsub2 = subscribeRoomStatus(roomCode, (info, error) => {
      setRoomInfo(info);
      setConnError((prev) => prev || Boolean(error));
    });
    const unsub3 = subscribeItemStats(roomCode, setItemStats);
    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, [roomCode]);

  if (!roomCode) {
    return (
      <div className="w-full h-full bg-[#101B35] flex items-center justify-center text-white/60">
        เพิ่ม ?room=รหัสห้อง ต่อท้าย URL เช่น /screen?room=TC7K
      </div>
    );
  }

  const ranked = [...players].sort(compareByScore);
  const finishedCount = players.filter((p) => p.state === "finished").length;

  return (
    <div
      onClick={resumeAudio}
      className="w-full h-full bg-gradient-to-br from-[#101B35] via-[#16224a] to-[#0b1226] flex flex-col p-8 overflow-hidden"
    >
      {connError && (
        <div className="mb-4 rounded-lg px-4 py-2 text-sm flex items-center gap-2 bg-red-500/15 text-red-200 animate-pulse">
          <AlertCircle size={16} /> กำลังเชื่อมต่อใหม่...
        </div>
      )}
      {roomInfo && (status === "lobby" || status === "playing") && (
        <div
          className={`fixed top-4 right-4 text-xs px-3 py-1.5 rounded-full font-semibold z-10 ${
            roomInfo.testMode !== false ? "bg-[#39C6D8]/20 text-[#39C6D8]" : "bg-white/10 text-white/60"
          }`}
        >
          {roomInfo.testMode !== false ? "โหมดทดสอบ" : "โหมดฝึก"}
        </div>
      )}

      {/* The host's "แสดงข้อนี้บนจอ" override works at any room status — a
          teacher may want to pull up a discussion card mid-session, not only
          after the podium — so this takes over the whole screen regardless
          of what the status-based views below would otherwise show. */}
      {roomInfo?.reviewItemId ? (
        <div className="flex-1 flex flex-col items-center justify-center overflow-y-auto">
          <DiscussionCard
            itemId={roomInfo.reviewItemId}
            stats={itemStats.find((s) => s.itemId === roomInfo.reviewItemId) ?? null}
          />
        </div>
      ) : (
        <>

      {status === "lobby" && (
        <div className="flex-1 flex gap-10 items-center">
          <div className="w-[320px] shrink-0 flex flex-col items-center gap-5">
            <p className="text-sm text-white/50">สแกนเพื่อเข้าร่วม</p>
            <div className="bg-white p-4 rounded-2xl">
              <QRCodeSVG value={joinUrl} size={240} />
            </div>
            <p className="text-6xl font-extrabold tracking-[0.2em] text-[#F5C76B]">{roomCode}</p>
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-extrabold mb-4 bg-gradient-to-r from-[#39C6D8] to-[#8875E8] bg-clip-text text-transparent">
              เข้าร่วมแล้ว {players.length} คน
            </h1>
            <div className="grid grid-cols-8 gap-4">
              {players.map((p, i) => (
                <div
                  key={p.id}
                  className="flex flex-col items-center gap-1 animate-popIn"
                  style={{ animationDelay: `${Math.min(i, 20) * 0.03}s` }}
                >
                  <AvatarBadge avatar={p.avatar} size={56} />
                  <span className="text-xs text-white/70 truncate max-w-[70px]">{p.nickname}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {status === "playing" && (
        <div className="flex-1 flex gap-8 min-h-0">
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-3xl font-extrabold bg-gradient-to-r from-[#39C6D8] to-[#8875E8] bg-clip-text text-transparent">
                TECH CITY — LIVE RANKING
              </h1>
              <div className="text-xl font-mono text-[#91D9C1]">{elapsed}</div>
            </div>
            <div className="flex-1 flex flex-col gap-2 overflow-y-auto pr-2">
              {ranked.slice(0, 10).map((entry, i) => {
                const isTop3 = i < 3;
                const move = movement[entry.id];
                return (
                  <div
                    key={entry.id}
                    className={`rounded-2xl px-5 py-3 flex items-center gap-4 glass-panel transition-all duration-500 ${
                      move === "up" ? "ring-2 ring-emerald-400" : ""
                    }`}
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-lg shrink-0"
                      style={{
                        background: isTop3 ? medalColors[i] : "rgba(255,255,255,0.08)",
                        color: isTop3 ? "#101B35" : "#fff",
                      }}
                    >
                      {isTop3 ? <Crown size={18} /> : i + 1}
                    </div>
                    <AvatarBadge avatar={entry.avatar} size={36} />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-lg truncate flex items-center gap-2">
                        {entry.nickname}
                        {entry.state === "finished" && <CheckCircle2 size={14} className="text-emerald-400" />}
                      </p>
                    </div>
                    <div className="text-3xl font-extrabold text-[#F5C76B] tabular-nums">{displayScore(entry)}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="w-[300px] shrink-0 flex flex-col min-h-0">
            <div className="glass-panel rounded-xl p-3 mb-3 text-center">
              <p className="text-2xl font-bold text-[#F5C76B]">
                {finishedCount} / {players.length}
              </p>
              <p className="text-xs text-white/50">จบภารกิจแล้ว</p>
            </div>
            <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 pr-1">
              {players.map((p) => (
                <div key={p.id} className="glass-panel rounded-lg px-3 py-2 flex items-center gap-2">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isPlayerOnline(p) ? "bg-emerald-400" : "bg-white/20"
                    }`}
                  />
                  <span className="text-xs truncate flex-1">{p.nickname}</span>
                  <div className="flex gap-0.5 shrink-0">
                    {Array.from({ length: MISSION_COUNT }).map((_, i) => (
                      <span
                        key={i}
                        className={`w-2 h-2 rounded-full ${
                          i < p.missionsDone ? "bg-[#39C6D8]" : "bg-white/10"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {status === "ended" && (() => {
        // finalRanking is written atomically with status:"ended" by
        // admin.endGame, so it should always be present — but fall back to
        // deriving from the live players so this is never an empty screen.
        const finalRanking =
          roomInfo?.finalRanking ??
          ranked.map((p) => ({ playerId: p.id, nickname: p.nickname, avatar: p.avatar, score: displayScore(p), timeSec: p.bestTimeSec }));
        const total = finalRanking.length;
        const elapsed = roomInfo?.endedAt ? now - roomInfo.endedAt : 0;
        // Same pure function the player's own screen uses, both fed off the
        // same room.endedAt, so the projector and every phone converge on
        // the same phase/row without any direct connection between them.
        const { phase, revealedCount } = computeRevealTiming(elapsed, total);

        if (total === 0) {
          return (
            <div className="flex-1 flex items-center justify-center text-white/40 text-xl">ยังไม่มีผู้เล่นในห้องนี้</div>
          );
        }

        // After the podium, lead into class discussion: auto-cycle the
        // room's 3 most-missed items (8s each, time-anchored off the same
        // elapsed clock everything else here uses) before settling back on
        // the final ranking list. (The host's manual "แสดงข้อนี้บนจอ"
        // override is handled globally above this whole status switch.)
        const topMissed3 = [...itemStats]
          .filter((s) => s.shown > 0)
          .sort((a, b) => a.correct / a.shown - b.correct / b.shown)
          .slice(0, 3);
        const hubElapsed = phase === "hub" ? elapsed - hubStartMs(total) : -1;
        const autoSlideIdx = Math.floor(hubElapsed / SLIDE_MS);
        const autoSlideItem = hubElapsed >= 0 && autoSlideIdx < topMissed3.length ? topMissed3[autoSlideIdx] : null;

        if (phase === "hub" && autoSlideItem) {
          return (
            <div className="flex-1 flex flex-col items-center justify-center overflow-y-auto">
              <DiscussionCard itemId={autoSlideItem.itemId} stats={autoSlideItem} />
            </div>
          );
        }

        return (
          <div className="flex-1 flex flex-col items-center overflow-y-auto">
            <h1 className="text-4xl font-extrabold mb-8 bg-gradient-to-r from-[#39C6D8] to-[#F5C76B] bg-clip-text text-transparent">
              🎉 ผลการแข่งขัน 🎉
            </h1>
            {phase === "podium" && (
              <>
                <Confetti />
                <div className="flex items-end gap-6 mb-10 animate-popIn">
                  {[1, 0, 2].map((rankIdx) => {
                    const p = finalRanking[rankIdx];
                    if (!p) return <div key={rankIdx} className="w-32" />;
                    const height = rankIdx === 0 ? 180 : rankIdx === 1 ? 130 : 100;
                    return (
                      <div key={p.playerId} className="flex flex-col items-center gap-2">
                        <AvatarBadge avatar={p.avatar} size={56} />
                        <p className="font-bold">{p.nickname}</p>
                        <p className="text-2xl font-extrabold" style={{ color: medalColors[rankIdx] }}>
                          {p.score}
                        </p>
                        <div
                          className="w-32 rounded-t-xl flex items-start justify-center pt-2 text-2xl font-extrabold text-[#101B35]"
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
            <div className="w-full max-w-2xl flex flex-col gap-2 pb-8">
              {finalRanking.map((p, i) => {
                const revealed = phase === "hub" || phase === "podium" || revealedCount >= total - i;
                return (
                  <div
                    key={p.playerId}
                    className={`glass-panel rounded-xl px-5 py-2.5 flex items-center gap-3 transition-all duration-300 ${
                      revealed ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <span className="w-6 text-center font-bold text-white/60">{i + 1}</span>
                    <AvatarBadge avatar={p.avatar} size={28} />
                    <span className="flex-1 truncate">{p.nickname}</span>
                    <span className="font-bold text-[#F5C76B]">{p.score}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {status === "closed" && (
        <div className="flex-1 flex items-center justify-center text-white/40 text-xl">
          <Users size={24} className="mr-2" /> ห้องนี้ปิดแล้ว
        </div>
      )}
        </>
      )}
    </div>
  );
}
