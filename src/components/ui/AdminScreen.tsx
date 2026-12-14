import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Lock, ShieldAlert, Trash2, Users, TrendingUp, Award } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { getLocalLeaderboard } from "../../services/storageService";
import type { LeaderboardEntry } from "../../types";

const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD as string | undefined;

export default function AdminScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const [input, setInput] = useState("");
  const [authed, setAuthed] = useState(false);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    if (authed) setEntries(getLocalLeaderboard());
  }, [authed]);

  const stats = useMemo(() => {
    if (entries.length === 0) return { total: 0, avg: 0, max: 0 };
    const total = entries.length;
    const avg = Math.round(entries.reduce((s, e) => s + e.score, 0) / total);
    const max = Math.max(...entries.map((e) => e.score));
    return { total, avg, max };
  }, [entries]);

  const configured = Boolean(ADMIN_PASSWORD);

  const handleLogin = () => {
    if (configured && input === ADMIN_PASSWORD) {
      setAuthed(true);
    }
  };

  const handleReset = () => {
    if (!confirm("ล้างข้อมูลอันดับทั้งหมดในเบราว์เซอร์นี้หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้")) return;
    localStorage.removeItem("techcity_leaderboard_v1");
    setEntries([]);
  };

  return (
    <div className="w-full h-full bg-gradient-to-b from-[#101B35] to-[#16224a] flex flex-col items-center px-4 py-6 overflow-y-auto">
      <div className="w-full max-w-lg flex items-center gap-3 mb-6">
        <button
          onClick={() => setScreen("landing")}
          className="w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-white/10"
        >
          <ArrowLeft size={18} />
        </button>
        <h2 className="text-lg font-bold">Admin Dashboard</h2>
      </div>

      {!configured && (
        <div className="glass-panel rounded-xl p-6 max-w-md text-center flex flex-col items-center gap-3">
          <ShieldAlert size={32} className="text-yellow-300" />
          <p className="text-sm text-white/80">
            ยังไม่ได้ตั้งค่ารหัสผ่านผู้ดูแลระบบ (VITE_ADMIN_PASSWORD) จึงปิดการใช้งานหน้านี้ไว้เพื่อความปลอดภัย
            กรุณาตั้งค่าตัวแปรสภาพแวดล้อมก่อนเปิดใช้งาน Admin Dashboard
          </p>
        </div>
      )}

      {configured && !authed && (
        <div className="glass-panel rounded-xl p-6 max-w-sm w-full flex flex-col gap-3 items-center">
          <Lock size={28} className="text-[#39C6D8]" />
          <p className="text-sm text-white/70">กรุณาใส่รหัสผ่านผู้ดูแลระบบ</p>
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            className="w-full px-4 py-2.5 rounded-lg bg-white/10 border border-white/15 outline-none focus:border-[#39C6D8] text-center"
          />
          <button
            onClick={handleLogin}
            className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#39C6D8] to-[#4169E1] font-semibold"
          >
            เข้าสู่ระบบ
          </button>
        </div>
      )}

      {configured && authed && (
        <div className="w-full max-w-lg flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-3">
            <StatCard icon={Users} label="ผู้เล่นทั้งหมด" value={stats.total} />
            <StatCard icon={TrendingUp} label="คะแนนเฉลี่ย" value={stats.avg} />
            <StatCard icon={Award} label="คะแนนสูงสุด" value={stats.max} />
          </div>

          <button
            onClick={handleReset}
            className="self-start px-4 py-2 rounded-lg bg-red-500/15 text-red-300 text-sm flex items-center gap-2 hover:bg-red-500/25 transition"
          >
            <Trash2 size={14} /> ล้างข้อมูล Leaderboard (เฉพาะเบราว์เซอร์นี้)
          </button>

          <div className="flex flex-col gap-2">
            {entries.map((e, i) => (
              <div key={e.id} className="glass-panel rounded-lg px-4 py-2.5 flex justify-between text-sm">
                <span>
                  #{i + 1} {e.nickname}
                </span>
                <span className="font-semibold text-[#F5C76B]">{e.score}</span>
              </div>
            ))}
          </div>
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
