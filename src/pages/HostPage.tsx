import { useEffect, useState } from "react";
import {
  Lock,
  Plus,
  Square,
  RotateCcw,
  Users,
  Trophy,
  BarChart3,
  ExternalLink,
  Copy,
  UserX,
  DoorClosed,
  Rocket,
  ArrowLeft,
  Download,
} from "lucide-react";
import {
  subscribeRoomStatus,
  subscribeRoomPlayers,
  subscribeItemStats,
  isPlayerOnline,
  compareByScore,
  displayScore,
  type RoomStatusInfo,
  type ItemStatsEntry,
} from "../services/roomService";
import AvatarBadge from "../components/ui/AvatarBadge";
import type { Dim, MissionId, RoomPlayerRecord, RoomRecord } from "../types";
import { MISSION_ORDER } from "../types";
import { lookupItem } from "../systems/itemCatalog";

const DIM_LABELS: Record<Dim, string> = { career: "อาชีพ", society: "สังคม", culture: "วัฒนธรรม", ethics: "จริยธรรม" };

async function callAdmin(pin: string, action: string, extra: Record<string, unknown> = {}) {
  const res = await fetch("/api/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin, action, ...extra }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "เกิดข้อผิดพลาด");
  return data;
}

const MISSION_LABELS: Record<MissionId, string> = {
  planner: "วางผังเมือง",
  puzzle: "ปริศนาเทคโนโลยี",
  detective: "นักสืบวิกฤต",
  future: "ตัดสินใจอนาคต",
  rush: "ทบทวนความรู้",
};

const ROOM_STATUS_LABELS: Record<string, string> = {
  lobby: "ห้องรอ",
  playing: "กำลังเล่น",
  ended: "จบแล้ว",
  closed: "ปิด",
};

function statusLabel(p: RoomPlayerRecord): string {
  if (p.state === "finished") return `จบแล้ว · ${displayScore(p)} คะแนน`;
  if (p.state === "incomplete") return `ยังไม่จบ ${p.missionsDone}/${MISSION_ORDER.length}`;
  if (p.state === "playing") return `กำลังเล่น ด่าน ${p.missionsDone}/${MISSION_ORDER.length}`;
  return "รออยู่";
}

const DIM_ORDER: Dim[] = ["career", "society", "culture", "ethics"];

function downloadCsv(players: RoomPlayerRecord[], roomCode: string) {
  const header = [
    "อันดับ",
    "ชื่อเล่น",
    "สถานะ",
    "คะแนน",
    "เวลา(วิ)",
    "จำนวนรอบ",
    ...Object.values(MISSION_LABELS),
    ...DIM_ORDER.map((d) => `${DIM_LABELS[d]}%`),
  ];
  // Same data every other view uses — the leaderboard tab, /screen, and this
  // CSV must never disagree about who's included or how they're ordered.
  const ranked = [...players].sort(compareByScore);
  const rows = ranked.map((p, i) => [
    i + 1,
    p.nickname,
    statusLabel(p),
    displayScore(p),
    p.bestTimeSec,
    p.runs,
    ...MISSION_ORDER.map((m) => p.bestMissionScores?.[m] ?? ""),
    ...DIM_ORDER.map((d) => p.bestDimPct?.[d] ?? ""),
  ]);
  const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `techcity-${roomCode}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

type Tab = "players" | "leaderboard" | "summary";

export default function HostPage() {
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState("");

  const [rooms, setRooms] = useState<RoomRecord[]>([]);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [newRoomInput, setNewRoomInput] = useState("");
  const [newRoomName, setNewRoomName] = useState("");

  const [status, setStatus] = useState<RoomStatusInfo | null>(null);
  const [players, setPlayers] = useState<RoomPlayerRecord[]>([]);
  const [itemStats, setItemStats] = useState<ItemStatsEntry[]>([]);
  const [tab, setTab] = useState<Tab>("players");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refreshRooms = async () => {
    try {
      const data = await callAdmin(pin, "listRooms");
      setRooms(data.rooms ?? []);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    if (authed && !roomCode) void refreshRooms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed, roomCode]);

  useEffect(() => {
    if (!roomCode) return;
    const unsub1 = subscribeRoomStatus(roomCode, setStatus);
    const unsub2 = subscribeRoomPlayers(roomCode, setPlayers);
    const unsub3 = subscribeItemStats(roomCode, setItemStats);
    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, [roomCode]);

  const handleLogin = async () => {
    setAuthError("");
    try {
      await callAdmin(pin, "verifyPin");
      setAuthed(true);
    } catch (err) {
      setAuthError((err as Error).message);
    }
  };

  const [newRoomTestMode, setNewRoomTestMode] = useState(true);

  const handleCreate = async () => {
    setBusy(true);
    setError("");
    try {
      const data = await callAdmin(pin, "createRoom", {
        roomCode: newRoomInput.trim() || undefined,
        roomName: newRoomName.trim() || undefined,
        testMode: newRoomTestMode,
      });
      setRoomCode(data.roomCode);
      setNewRoomInput("");
      setNewRoomName("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const run = async (action: string, extra: Record<string, unknown> = {}, confirmMsg?: string) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setBusy(true);
    setError("");
    try {
      await callAdmin(pin, action, { roomCode, ...extra });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!authed) {
    return (
      <div className="w-full h-full bg-linear-to-b from-[#101B35] to-[#16224a] flex items-center justify-center px-4">
        <div className="glass-panel rounded-2xl p-6 max-w-sm w-full flex flex-col gap-3 items-center">
          <Lock size={28} className="text-cyan" />
          <h1 className="font-bold text-lg">TECH CITY Host</h1>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            placeholder="PIN ผู้ดูแล"
            className="w-full px-4 py-2.5 rounded-lg bg-white/10 border border-white/15 outline-none focus:border-cyan text-center"
          />
          {authError && <p className="text-red-300 text-xs">{authError}</p>}
          <button onClick={handleLogin} className="w-full py-2.5 rounded-lg bg-linear-to-r from-cyan to-blue font-semibold">
            เข้าสู่ระบบ
          </button>
        </div>
      </div>
    );
  }

  if (!roomCode) {
    return (
      <div className="w-full h-full bg-linear-to-b from-[#101B35] to-[#16224a] overflow-y-auto px-4 py-8 flex flex-col items-center">
        <h1 className="font-bold text-xl mb-6">TECH CITY — Host Dashboard</h1>
        <div className="glass-panel rounded-xl p-6 max-w-sm w-full flex flex-col gap-3 mb-6">
          <p className="text-sm text-white/70">สร้างห้องใหม่สำหรับคาบเรียนนี้</p>
          <input
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            placeholder="ชื่อห้อง (ถ้ามี)"
            className="w-full px-4 py-2.5 rounded-lg bg-white/10 border border-white/15 outline-none focus:border-cyan"
          />
          <input
            value={newRoomInput}
            onChange={(e) => setNewRoomInput(e.target.value.toUpperCase())}
            placeholder="รหัสห้อง (เว้นว่างเพื่อสุ่ม)"
            maxLength={8}
            className="w-full px-4 py-2.5 rounded-lg bg-white/10 border border-white/15 outline-none focus:border-cyan text-center tracking-widest"
          />
          <div className="flex rounded-lg bg-white/5 p-1 gap-1">
            <button
              onClick={() => setNewRoomTestMode(true)}
              className={`flex-1 py-2 rounded-md text-xs font-semibold transition ${
                newRoomTestMode ? "bg-cyan text-navy" : "text-white/50 hover:bg-white/10"
              }`}
            >
              โหมดทดสอบ — ทุกคนได้โจทย์ชุดเดียวกัน
            </button>
            <button
              onClick={() => setNewRoomTestMode(false)}
              className={`flex-1 py-2 rounded-md text-xs font-semibold transition ${
                !newRoomTestMode ? "bg-cyan text-navy" : "text-white/50 hover:bg-white/10"
              }`}
            >
              โหมดฝึก — สุ่มโจทย์รายคน
            </button>
          </div>
          <button
            onClick={handleCreate}
            disabled={busy}
            className="w-full py-2.5 rounded-lg bg-linear-to-r from-cyan to-blue font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Plus size={16} /> สร้างห้อง
          </button>
          {error && <p className="text-red-300 text-xs">{error}</p>}
        </div>

        <div className="w-full max-w-sm flex flex-col gap-2">
          <p className="text-xs text-white/50">ห้องล่าสุด</p>
          {rooms.map((r) => (
            <button
              key={r.code}
              onClick={() => setRoomCode(r.code)}
              className="w-full px-4 py-3 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-between text-left"
            >
              <span>
                <span className="font-semibold">{r.name}</span>{" "}
                <span className="text-white/40 text-xs">({r.code})</span>
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  r.status === "lobby"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : r.status === "playing"
                    ? "bg-yellow-500/20 text-yellow-200"
                    : "bg-white/10 text-white/50"
                }`}
              >
                {ROOM_STATUS_LABELS[r.status] ?? r.status}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const ranked = [...players].sort(compareByScore);
  const finishedPlayers = players.filter((p) => p.runs > 0);
  const avgScore = finishedPlayers.length
    ? Math.round(finishedPlayers.reduce((sum, p) => sum + p.bestScore, 0) / finishedPlayers.length)
    : 0;
  const highest = finishedPlayers.length ? Math.max(...finishedPlayers.map((p) => p.bestScore)) : 0;

  const topMissed = [...itemStats]
    .filter((s) => s.shown > 0)
    .map((s) => ({ ...s, pctCorrect: Math.round((100 * s.correct) / s.shown) }))
    .sort((a, b) => a.pctCorrect - b.pctCorrect)
    .slice(0, 5);

  const dimAgg: Record<Dim, { shown: number; correct: number }> = {
    career: { shown: 0, correct: 0 },
    society: { shown: 0, correct: 0 },
    culture: { shown: 0, correct: 0 },
    ethics: { shown: 0, correct: 0 },
  };
  for (const s of itemStats) {
    dimAgg[s.dim].shown += s.shown;
    dimAgg[s.dim].correct += s.correct;
  }

  return (
    <div className="w-full h-full bg-linear-to-b from-[#101B35] to-[#16224a] overflow-y-auto px-4 py-6 flex flex-col items-center">
      <div className="w-full max-w-2xl flex items-center gap-3 mb-4">
        <button
          onClick={() => setRoomCode(null)}
          className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="flex-1">
          <p className="font-bold text-lg flex items-center gap-2">
            {status?.name ?? roomCode}
            {status?.name && status.name !== roomCode && (
              <span className="text-sm font-normal text-white/40">({roomCode})</span>
            )}
            <button
              onClick={() => navigator.clipboard?.writeText(roomCode)}
              className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
            >
              <Copy size={12} />
            </button>
          </p>
          <span
            className={`text-xs px-2 py-0.5 rounded-full ${
              status?.status === "lobby"
                ? "bg-emerald-500/20 text-emerald-300"
                : status?.status === "playing"
                ? "bg-yellow-500/20 text-yellow-200"
                : "bg-red-500/20 text-red-300"
            }`}
          >
            {status?.status ? ROOM_STATUS_LABELS[status.status] ?? status.status : "..."}
          </span>
          {status && (
            <span
              className={`text-xs px-2 py-0.5 rounded-full ml-1.5 ${
                status.testMode !== false ? "bg-cyan/20 text-cyan" : "bg-white/10 text-white/60"
              }`}
            >
              {status.testMode !== false ? "โหมดทดสอบ" : "โหมดฝึก"}
            </span>
          )}
        </div>
        <a
          href={`/screen?room=${roomCode}`}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-cyan flex items-center gap-1 hover:underline shrink-0"
        >
          จอโปรเจกเตอร์ <ExternalLink size={14} />
        </a>
      </div>

      {status?.status === "lobby" && (
        <div className="w-full max-w-2xl flex rounded-lg bg-white/5 p-1 gap-1 mb-2">
          <button
            onClick={() => run("setTestMode", { testMode: true })}
            disabled={busy}
            className={`flex-1 py-2 rounded-md text-xs font-semibold transition ${
              status.testMode !== false ? "bg-cyan text-navy" : "text-white/50 hover:bg-white/10"
            }`}
          >
            โหมดทดสอบ — ทุกคนได้โจทย์ชุดเดียวกัน
          </button>
          <button
            onClick={() => run("setTestMode", { testMode: false })}
            disabled={busy}
            className={`flex-1 py-2 rounded-md text-xs font-semibold transition ${
              status.testMode === false ? "bg-cyan text-navy" : "text-white/50 hover:bg-white/10"
            }`}
          >
            โหมดฝึก — สุ่มโจทย์รายคน
          </button>
        </div>
      )}

      <div className="w-full max-w-2xl flex flex-wrap gap-2 mb-5">
        {status?.status === "lobby" && (
          <button
            onClick={() => run("startGame")}
            disabled={busy || players.length === 0}
            className="flex-1 py-2.5 rounded-lg bg-linear-to-r from-cyan to-blue font-semibold flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <Rocket size={16} /> เริ่มเกม ({players.length})
          </button>
        )}
        {status?.status === "playing" && (
          <button
            onClick={() =>
              run(
                "endGame",
                {},
                `เล่นจบแล้ว ${players.filter((p) => p.missionsDone >= 4).length}/${players.length} คน — จบเกมตอนนี้เลยหรือไม่?`
              )
            }
            disabled={busy}
            className="flex-1 py-3.5 rounded-xl bg-red-500/90 hover:bg-red-500 text-white font-bold text-base flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-red-500/30 animate-pulse"
          >
            <Square size={18} /> จบเกม
          </button>
        )}
        {status?.status === "ended" && (
          <button
            onClick={() => run("reopenLobby")}
            disabled={busy}
            className="flex-1 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <RotateCcw size={16} /> กลับไปห้องรอ (รอบใหม่)
          </button>
        )}
        <button
          onClick={() => run("setLateJoin", { allowLateJoin: !status?.allowLateJoin })}
          disabled={busy}
          className={`py-2.5 px-4 rounded-lg font-medium text-sm ${
            status?.allowLateJoin ? "bg-emerald-500/20 text-emerald-200" : "bg-white/10 text-white/70"
          }`}
        >
          รับคนเข้าเพิ่ม: {status?.allowLateJoin ? "เปิด" : "ปิด"}
        </button>
        <button
          onClick={() => run("closeRoom", {}, "ปิดห้องนี้หรือไม่?")}
          disabled={busy}
          className="py-2.5 px-4 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-medium flex items-center gap-2"
        >
          <DoorClosed size={14} /> ปิดห้อง
        </button>
        <button
          onClick={() => run("resetRoom", {}, `ล้างข้อมูลผู้เล่นทั้งหมดในห้อง ${roomCode} หรือไม่? การกระทำนี้ย้อนกลับไม่ได้`)}
          disabled={busy}
          className="py-2.5 px-4 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25 text-sm font-medium flex items-center gap-2"
        >
          <RotateCcw size={14} /> ล้างห้องทั้งหมด
        </button>
      </div>

      {error && <p className="text-red-300 text-xs mb-3">{error}</p>}

      <div className="w-full max-w-2xl flex gap-2 mb-4">
        {([
          ["players", "ผู้เล่น", Users],
          ["leaderboard", "Leaderboard", Trophy],
          ["summary", "สรุป", BarChart3],
        ] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 ${
              tab === id ? "bg-white/15" : "bg-white/5 hover:bg-white/10 text-white/60"
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <div className="w-full max-w-2xl pb-10">
        {tab === "players" && (
          <div className="flex flex-col gap-2">
            {players.length === 0 && <p className="text-white/30 text-sm text-center py-8">ยังไม่มีผู้เล่นเข้าร่วม</p>}
            {players.map((p) => (
              <div key={p.id} className="glass-panel rounded-xl px-4 py-2.5 flex items-center gap-3">
                <AvatarBadge avatar={p.avatar} size={36} />
                <span className={`w-2 h-2 rounded-full shrink-0 ${isPlayerOnline(p) ? "bg-emerald-400" : "bg-white/20"}`} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{p.nickname}</p>
                  <p className="text-xs text-white/40">
                    {statusLabel(p)}
                    {!isPlayerOnline(p) && " · หลุดการเชื่อมต่อ"}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0" aria-label={`ความคืบหน้า ${p.missionsDone}/${MISSION_ORDER.length}`}>
                  {Array.from({ length: MISSION_ORDER.length }).map((_, i) => (
                    <span key={i} className={`w-2 h-2 rounded-full ${i < p.missionsDone ? "bg-cyan" : "bg-white/15"}`} />
                  ))}
                </div>
                <button
                  onClick={() => run("kickPlayer", { playerId: p.id }, `เตะ ${p.nickname} ออกจากห้องหรือไม่?`)}
                  className="w-8 h-8 rounded-full bg-red-500/10 hover:bg-red-500/25 text-red-300 flex items-center justify-center shrink-0"
                >
                  <UserX size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "leaderboard" && (
          <div className="flex flex-col gap-2">
            <button
              onClick={() => downloadCsv(players, roomCode)}
              className="self-end mb-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium flex items-center gap-1.5"
            >
              <Download size={13} /> ดาวน์โหลด CSV
            </button>
            {ranked.length === 0 && <p className="text-white/30 text-sm text-center py-8">ยังไม่มีผู้เล่นเข้าร่วม</p>}
            {ranked.map((p, i) => (
              <div key={p.id} className="glass-panel rounded-xl px-4 py-2.5 flex items-center gap-3">
                <span className="w-6 text-center font-bold text-white/60">{i + 1}</span>
                <AvatarBadge avatar={p.avatar} size={32} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{p.nickname}</p>
                  <p className="text-xs text-white/40">
                    {statusLabel(p)}
                    {p.state === "finished" &&
                      ` · ${Math.floor(p.bestTimeSec / 60)}:${(p.bestTimeSec % 60).toString().padStart(2, "0")} · เล่น ${p.runs} รอบ`}
                  </p>
                </div>
                <span className="font-bold text-yellow">{displayScore(p)}</span>
              </div>
            ))}
          </div>
        )}

        {tab === "summary" && (
          <div className="flex flex-col gap-4">
            {status?.reviewItemId &&
              (() => {
                const idx = topMissed.findIndex((s) => s.itemId === status.reviewItemId);
                const goTo = (i: number) => run("setReviewItem", { itemId: topMissed[(i + topMissed.length) % topMissed.length].itemId });
                return (
                  <div className="glass-panel rounded-xl p-3 flex items-center justify-between gap-2 text-sm">
                    <span className="text-cyan truncate flex-1">
                      กำลังแสดงการ์ดบนจอ: {lookupItem(status.reviewItemId)?.label ?? status.reviewItemId}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {idx >= 0 && topMissed.length > 1 && (
                        <>
                          <button
                            onClick={() => goTo(idx - 1)}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium"
                          >
                            ◀ ก่อนหน้า
                          </button>
                          <button
                            onClick={() => goTo(idx + 1)}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium"
                          >
                            ถัดไป ▶
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => run("setReviewItem", { itemId: null })}
                        className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium"
                      >
                        ปิดการ์ด
                      </button>
                    </div>
                  </div>
                );
              })()}
            <div className="grid grid-cols-3 gap-3">
              <StatCard icon={Users} label="ผู้เล่นทั้งหมด" value={players.length} />
              <StatCard icon={Trophy} label="คะแนนเฉลี่ย" value={avgScore} />
              <StatCard icon={BarChart3} label="คะแนนสูงสุด" value={highest} />
            </div>
            <div className="glass-panel rounded-xl p-4">
              <p className="text-sm font-semibold text-white/70 mb-3">คะแนนเฉลี่ยต่อภารกิจ</p>
              <div className="flex flex-col gap-2">
                {MISSION_ORDER.map((m) => {
                  const scores = finishedPlayers.map((p) => p.bestMissionScores?.[m] ?? 0).filter((s) => s > 0);
                  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
                  return (
                    <div key={m} className="flex items-center justify-between text-sm">
                      <span className="text-white/70">{MISSION_LABELS[m]}</span>
                      <span className="font-semibold text-mint">{avg}</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-white/30 mt-3">
                ใช้คะแนนเฉลี่ยต่อภารกิจเพื่อดูว่าภารกิจไหนที่นักเรียนส่วนใหญ่ยังทำได้ไม่ดี แล้วนำไปทบทวนในห้องเรียนได้
              </p>
            </div>

            <div className="glass-panel rounded-xl p-4">
              <p className="text-sm font-semibold text-white/70 mb-3">% ถูกต้องแยกตามมิติ</p>
              <div className="flex flex-col gap-2">
                {DIM_ORDER.map((d) => {
                  const agg = dimAgg[d];
                  const pct = agg.shown > 0 ? Math.round((100 * agg.correct) / agg.shown) : 0;
                  return (
                    <div key={d} className="flex items-center gap-2 text-sm">
                      <span className="w-20 text-white/70 shrink-0">{DIM_LABELS[d]}</span>
                      <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-linear-to-r from-[#39C6D8] to-[#8875E8]" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-10 text-right font-semibold text-mint shrink-0">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="glass-panel rounded-xl p-4">
              <p className="text-sm font-semibold text-white/70 mb-3">5 ข้อที่ห้องเราพลาดมากที่สุด</p>
              {topMissed.length === 0 && <p className="text-white/30 text-sm text-center py-4">ยังไม่มีข้อมูล</p>}
              <div className="flex flex-col gap-3">
                {topMissed.map((s) => {
                  const item = lookupItem(s.itemId);
                  const wrongEntries = Object.entries(s.optionCounts).filter(([optId]) => optId !== item?.correctOptionId);
                  const mostCommonWrong = wrongEntries.sort((a, b) => b[1] - a[1])[0];
                  return (
                    <div key={s.itemId} className="rounded-lg bg-white/5 p-3">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <p className="text-sm font-medium flex-1">{item?.label ?? s.itemId}</p>
                        <span className="text-xs font-bold text-red-300 shrink-0">{s.pctCorrect}% ถูก</span>
                      </div>
                      {mostCommonWrong && (
                        <p className="text-xs text-white/50 mb-1">
                          คำตอบผิดที่เลือกมากที่สุด: {mostCommonWrong[0]} ({mostCommonWrong[1]} คน)
                        </p>
                      )}
                      <p className="text-xs text-emerald-300/80 mb-1">คำตอบที่ถูกต้อง: {item?.correctAnswer}</p>
                      <p className="text-xs text-white/60 mb-1">{item?.explain}</p>
                      <div className="flex items-center justify-between gap-2 mt-2">
                        <p className="text-[10px] text-white/30">📘 {item?.reportRef}</p>
                        <button
                          onClick={() => run("setReviewItem", { itemId: s.itemId })}
                          disabled={busy}
                          className="px-2.5 py-1 rounded-lg bg-cyan/20 text-cyan text-[11px] font-semibold hover:bg-cyan/30"
                        >
                          แสดงข้อนี้บนจอ
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: number }) {
  return (
    <div className="glass-panel rounded-xl p-4 flex flex-col items-center gap-1">
      <Icon size={18} className="text-cyan" />
      <span className="text-xl font-bold">{value}</span>
      <span className="text-[10px] text-white/50 text-center">{label}</span>
    </div>
  );
}
