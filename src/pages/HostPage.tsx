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
import { subscribeRoomStatus, subscribeRoomPlayers, isPlayerOnline, type RoomStatusInfo } from "../services/roomService";
import AvatarBadge from "../components/ui/AvatarBadge";
import type { MissionId, RoomPlayerRecord, RoomRecord } from "../types";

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
};

function downloadCsv(players: RoomPlayerRecord[], roomCode: string) {
  const header = ["อันดับ", "ชื่อเล่น", "คะแนนรวม", "เวลา(วิ)", "จำนวนรอบ", ...Object.values(MISSION_LABELS)];
  const ranked = [...players].filter((p) => p.runs > 0).sort((a, b) => b.bestScore - a.bestScore);
  const rows = ranked.map((p, i) => [
    i + 1,
    p.nickname,
    p.bestScore,
    p.bestTimeSec,
    p.runs,
    ...(["planner", "puzzle", "detective", "future"] as MissionId[]).map((m) => p.bestMissionScores?.[m] ?? ""),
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
    return () => {
      unsub1();
      unsub2();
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

  const handleCreate = async () => {
    setBusy(true);
    setError("");
    try {
      const data = await callAdmin(pin, "createRoom", {
        roomCode: newRoomInput.trim() || undefined,
        roomName: newRoomName.trim() || undefined,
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
                {r.status}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const ranked = [...players].sort((a, b) => b.bestScore - a.bestScore || a.bestTimeSec - b.bestTimeSec);
  const finishedPlayers = players.filter((p) => p.runs > 0);
  const avgScore = finishedPlayers.length
    ? Math.round(finishedPlayers.reduce((sum, p) => sum + p.bestScore, 0) / finishedPlayers.length)
    : 0;
  const highest = finishedPlayers.length ? Math.max(...finishedPlayers.map((p) => p.bestScore)) : 0;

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
            <span className="text-sm font-normal text-white/40">({roomCode})</span>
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
            {status?.status ?? "..."}
          </span>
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
            onClick={() => run("endGame", {}, "จบเกมตอนนี้เลยหรือไม่?")}
            disabled={busy}
            className="flex-1 py-2.5 rounded-lg bg-red-500/20 text-red-200 hover:bg-red-500/30 font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Square size={16} /> จบเกม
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
                    {p.state === "finished" ? `จบแล้ว · ${p.bestScore} คะแนน` : p.state === "playing" ? `กำลังเล่น ${p.missionsDone}/4` : "รออยู่"}
                    {!isPlayerOnline(p) && " · หลุดการเชื่อมต่อ"}
                  </p>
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
            {ranked.filter((p) => p.runs > 0).length === 0 && (
              <p className="text-white/30 text-sm text-center py-8">ยังไม่มีผู้เล่นจบเกม</p>
            )}
            {ranked
              .filter((p) => p.runs > 0)
              .map((p, i) => (
                <div key={p.id} className="glass-panel rounded-xl px-4 py-2.5 flex items-center gap-3">
                  <span className="w-6 text-center font-bold text-white/60">{i + 1}</span>
                  <AvatarBadge avatar={p.avatar} size={32} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{p.nickname}</p>
                    <p className="text-xs text-white/40">
                      {Math.floor(p.bestTimeSec / 60)}:{(p.bestTimeSec % 60).toString().padStart(2, "0")} · เล่น {p.runs} รอบ
                    </p>
                  </div>
                  <span className="font-bold text-[#F5C76B]">{p.bestScore}</span>
                </div>
              ))}
          </div>
        )}

        {tab === "summary" && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-3">
              <StatCard icon={Users} label="ผู้เล่นทั้งหมด" value={players.length} />
              <StatCard icon={Trophy} label="คะแนนเฉลี่ย" value={avgScore} />
              <StatCard icon={BarChart3} label="คะแนนสูงสุด" value={highest} />
            </div>
            <div className="glass-panel rounded-xl p-4">
              <p className="text-sm font-semibold text-white/70 mb-3">คะแนนเฉลี่ยต่อภารกิจ</p>
              <div className="flex flex-col gap-2">
                {(["planner", "puzzle", "detective", "future"] as MissionId[]).map((m) => {
                  const scores = finishedPlayers.map((p) => p.bestMissionScores?.[m] ?? 0).filter((s) => s > 0);
                  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
                  return (
                    <div key={m} className="flex items-center justify-between text-sm">
                      <span className="text-white/70">{MISSION_LABELS[m]}</span>
                      <span className="font-semibold text-[#91D9C1]">{avg}</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-white/30 mt-3">
                ใช้คะแนนเฉลี่ยต่อภารกิจเพื่อดูว่าภารกิจไหนที่นักเรียนส่วนใหญ่ยังทำได้ไม่ดี แล้วนำไปทบทวนในห้องเรียนได้
              </p>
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
