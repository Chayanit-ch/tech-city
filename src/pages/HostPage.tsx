import { useEffect, useState } from "react";
import { Lock, Plus, Play, Pause, RotateCcw, Users, TrendingUp, Award, ExternalLink, Copy } from "lucide-react";
import { subscribeRoomStats, subscribeRoomStatus, type RoomStats, type RoomStatus } from "../services/roomService";

async function callAdmin(pin: string, action: string, roomCode?: string) {
  const res = await fetch("/api/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin, action, roomCode }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "เกิดข้อผิดพลาด");
  return data;
}

export default function HostPage() {
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState("");
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [newRoomInput, setNewRoomInput] = useState("");
  const [status, setStatus] = useState<RoomStatus | null>(null);
  const [stats, setStats] = useState<RoomStats>({ count: 0, average: 0, highest: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!roomCode) return;
    const unsub1 = subscribeRoomStatus(roomCode, setStatus);
    const unsub2 = subscribeRoomStats(roomCode, setStats);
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
      const data = await callAdmin(pin, "createRoom", newRoomInput.trim() || undefined);
      setRoomCode(data.roomCode);
      setNewRoomInput("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async () => {
    if (!roomCode || !status) return;
    setBusy(true);
    setError("");
    try {
      await callAdmin(pin, status.status === "open" ? "closeRoom" : "openRoom", roomCode);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (!roomCode) return;
    if (!confirm(`ล้างคะแนนทั้งหมดในห้อง ${roomCode} หรือไม่? การกระทำนี้ย้อนกลับไม่ได้`)) return;
    setBusy(true);
    setError("");
    try {
      await callAdmin(pin, "resetRoom", roomCode);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!authed) {
    return (
      <div className="w-full h-full bg-gradient-to-b from-[#101B35] to-[#16224a] flex items-center justify-center px-4">
        <div className="glass-panel rounded-2xl p-6 max-w-sm w-full flex flex-col gap-3 items-center">
          <Lock size={28} className="text-[#39C6D8]" />
          <h1 className="font-bold text-lg">TECH CITY Host</h1>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            placeholder="PIN ผู้ดูแล"
            className="w-full px-4 py-2.5 rounded-lg bg-white/10 border border-white/15 outline-none focus:border-[#39C6D8] text-center"
          />
          {authError && <p className="text-red-300 text-xs">{authError}</p>}
          <button onClick={handleLogin} className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-semibold">
            เข้าสู่ระบบ
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-b from-[#101B35] to-[#16224a] overflow-y-auto px-4 py-8 flex flex-col items-center">
      <h1 className="font-bold text-xl mb-6">TECH CITY — Host Dashboard</h1>

      {!roomCode ? (
        <div className="glass-panel rounded-xl p-6 max-w-sm w-full flex flex-col gap-3">
          <p className="text-sm text-white/70">สร้างห้องใหม่สำหรับคาบเรียนนี้</p>
          <input
            value={newRoomInput}
            onChange={(e) => setNewRoomInput(e.target.value.toUpperCase())}
            placeholder="รหัสห้อง (เว้นว่างเพื่อสุ่ม)"
            maxLength={8}
            className="w-full px-4 py-2.5 rounded-lg bg-white/10 border border-white/15 outline-none focus:border-[#39C6D8] text-center tracking-widest"
          />
          <button
            onClick={handleCreate}
            disabled={busy}
            className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Plus size={16} /> สร้างห้อง
          </button>
          {error && <p className="text-red-300 text-xs">{error}</p>}
        </div>
      ) : (
        <div className="w-full max-w-lg flex flex-col gap-4">
          <div className="glass-panel rounded-xl p-6 flex flex-col items-center gap-2">
            <p className="text-xs text-white/50">รหัสห้อง</p>
            <div className="flex items-center gap-2">
              <p className="text-4xl font-extrabold tracking-[0.3em] text-[#F5C76B]">{roomCode}</p>
              <button
                onClick={() => navigator.clipboard?.writeText(roomCode)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
              >
                <Copy size={14} />
              </button>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                status?.status === "open" ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"
              }`}
            >
              {status?.status === "open" ? "เปิดรับผู้เล่น" : "ปิดแล้ว"}
            </span>
            <a
              href={`/screen?room=${roomCode}`}
              target="_blank"
              rel="noreferrer"
              className="mt-2 text-sm text-[#39C6D8] flex items-center gap-1 hover:underline"
            >
              เปิดจอโปรเจกเตอร์ <ExternalLink size={14} />
            </a>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <StatCard icon={Users} label="ผู้เล่นทั้งหมด" value={stats.count} />
            <StatCard icon={TrendingUp} label="คะแนนเฉลี่ย" value={stats.average} />
            <StatCard icon={Award} label="คะแนนสูงสุด" value={stats.highest} />
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleToggle}
              disabled={busy}
              className="flex-1 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {status?.status === "open" ? <Pause size={16} /> : <Play size={16} />}
              {status?.status === "open" ? "ปิดห้อง" : "เปิดห้อง"}
            </button>
            <button
              onClick={handleReset}
              disabled={busy}
              className="flex-1 py-2.5 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25 font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <RotateCcw size={16} /> ล้างคะแนน
            </button>
          </div>
          <button onClick={() => setRoomCode(null)} className="text-xs text-white/40 hover:text-white/70">
            ← สร้าง/เลือกห้องอื่น
          </button>
          {error && <p className="text-red-300 text-xs text-center">{error}</p>}
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: number }) {
  return (
    <div className="glass-panel rounded-xl p-4 flex flex-col items-center gap-1">
      <Icon size={18} className="text-[#39C6D8]" />
      <span className="text-xl font-bold">{value}</span>
      <span className="text-[10px] text-white/50 text-center">{label}</span>
    </div>
  );
}
