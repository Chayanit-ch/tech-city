import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Clock, Users, AlertCircle } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { subscribeRoomPlayers, subscribeRoomStatus, type RoomStatusInfo } from "../../services/roomService";
import { updateProfile } from "../../services/roomApi";
import AvatarStudio from "./AvatarStudio";
import AvatarBadge from "./AvatarBadge";
import { playSfx, playMusic, resumeAudio } from "../../utils/audio";
import type { RoomPlayerRecord } from "../../types";

type PhoneTab = "avatar" | "roster";

export default function LobbyScreen() {
  const roomCode = useGameStore((s) => s.roomCode);
  const nickname = useGameStore((s) => s.nickname);
  const playerId = useGameStore((s) => s.playerId);
  const playerToken = useGameStore((s) => s.playerToken);
  const setScreen = useGameStore((s) => s.setScreen);
  const leaveRoom = useGameStore((s) => s.leaveRoom);
  const avatar = useGameStore((s) => s.avatar);
  const setAvatar = useGameStore((s) => s.setAvatar);
  const startRoomGame = useGameStore((s) => s.startRoomGame);
  const muted = useGameStore((s) => s.muted);
  const musicMuted = useGameStore((s) => s.musicMuted);

  const [players, setPlayers] = useState<RoomPlayerRecord[]>([]);
  const [roomInfo, setRoomInfo] = useState<RoomStatusInfo | null>(null);
  const [connError, setConnError] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [phoneTab, setPhoneTab] = useState<PhoneTab>("avatar");
  const countdownStarted = useRef(false);

  useEffect(() => {
    resumeAudio();
    playMusic("menu", musicMuted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!roomCode) return;
    const unsub1 = subscribeRoomPlayers(roomCode, (p, error) => {
      setPlayers(p);
      setConnError(Boolean(error));
    });
    const unsub2 = subscribeRoomStatus(roomCode, (info, error) => {
      setRoomInfo(info);
      setConnError((prev) => prev || Boolean(error));
    });
    return () => {
      unsub1();
      unsub2();
    };
  }, [roomCode]);

  useEffect(() => {
    if (roomInfo?.status === "playing" && !countdownStarted.current) {
      countdownStarted.current = true;
      setCountdown(3);
    }
  }, [roomInfo?.status]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      playSfx("countdownGo", muted);
      void startRoomGame().then((ok) => {
        if (ok) setScreen("game");
      });
      return;
    }
    playSfx("countdownTick", muted, countdown);
    const t = setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown]);

  const handleAvatarChange = (next: typeof avatar) => {
    setAvatar(next);
    if (roomCode && playerId && playerToken) {
      void updateProfile(roomCode, playerId, playerToken, next);
    }
  };

  const handleLeave = () => {
    playSfx("click", muted);
    leaveRoom();
    setScreen("landing");
  };

  if (!roomCode) {
    setScreen("landing");
    return null;
  }

  const roomTitle =
    roomInfo?.name && roomInfo.name !== roomCode ? `${roomInfo.name} (${roomCode})` : roomInfo?.name ?? roomCode;

  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-gradient-to-b from-[#101B35] to-[#16224a] flex flex-col">
      {countdown !== null && (
        <div className="absolute inset-0 z-20 bg-[#0b1226]/90 flex items-center justify-center">
          <p className="text-9xl font-extrabold text-[#F5C76B] animate-popIn" key={countdown}>
            {countdown > 0 ? countdown : "ไป!"}
          </p>
        </div>
      )}

      <div className="shrink-0 flex items-center gap-3 px-4 py-3 border-b border-white/10">
        <button
          onClick={handleLeave}
          className="w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-white/10 shrink-0"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0">
          <h2 className="text-lg font-bold truncate">ห้องรอเริ่มเกม</h2>
          <p className="text-xs text-white/50 truncate">{roomTitle}</p>
        </div>
        {roomInfo && (
          <span
            className={`shrink-0 ml-auto text-[10px] px-2 py-1 rounded-full font-semibold ${
              roomInfo.testMode !== false ? "bg-[#39C6D8]/20 text-[#39C6D8]" : "bg-white/10 text-white/60"
            }`}
          >
            {roomInfo.testMode !== false ? "โหมดทดสอบ" : "โหมดฝึก"}
          </span>
        )}
      </div>

      {connError && (
        <div className="shrink-0 mx-4 mt-2 rounded-lg px-3 py-2 text-xs flex items-center gap-2 bg-red-500/15 text-red-200 animate-pulse">
          <AlertCircle size={14} /> กำลังเชื่อมต่อใหม่...
        </div>
      )}

      {/* Phone-only tab switcher — the two halves below become full-width panes */}
      <div className="shrink-0 sm:hidden landscape:hidden flex gap-2 px-4 pt-3">
        {([
          ["avatar", "ตัวละครของฉัน"],
          ["roster", `ผู้เล่นในห้อง (${players.length})`],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setPhoneTab(id)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
              phoneTab === id ? "bg-white/15" : "bg-white/5 text-white/60 hover:bg-white/10"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 flex flex-col sm:flex-row landscape:flex-row p-3 gap-3">
        <div
          className={`${phoneTab === "roster" ? "hidden" : "flex"} sm:flex landscape:flex flex-1 min-h-0 sm:w-[65%] landscape:w-[65%] sm:flex-none landscape:flex-none glass-panel rounded-2xl overflow-hidden`}
        >
          <AvatarStudio mode="lobby" avatar={avatar} onAvatarChange={handleAvatarChange} onPrimary={() => {}} />
        </div>

        <div
          className={`${phoneTab === "avatar" ? "hidden" : "flex"} sm:flex landscape:flex flex-1 min-h-0 sm:w-[35%] landscape:w-[35%] sm:flex-none landscape:flex-none flex-col glass-panel rounded-2xl p-4 overflow-hidden`}
        >
          <div className="shrink-0 flex items-center gap-2 text-white/70 text-sm mb-3">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#39C6D8] opacity-60" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#39C6D8]" />
            </span>
            รอแอดมินกดเริ่มเกม...
          </div>
          <div className="shrink-0 flex items-center gap-2 mb-2 text-white/70">
            <Users size={16} />
            <p className="text-sm font-semibold">ผู้เล่นในห้อง ({players.length})</p>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className="grid grid-cols-4 sm:grid-cols-3 gap-3 pb-4">
              {players.length === 0 && (
                <p className="col-span-full text-white/30 text-sm text-center py-6 flex items-center justify-center gap-2">
                  <Clock size={14} className="animate-pulse" /> กำลังรอผู้เล่นเข้าร่วม...
                </p>
              )}
              {players.map((p, i) => (
                <div
                  key={p.id}
                  className={`flex flex-col items-center gap-1 animate-popIn ${p.nickname === nickname ? "scale-105" : ""}`}
                  style={{ animationDelay: `${Math.min(i, 10) * 0.04}s` }}
                >
                  <div className={p.nickname === nickname ? "ring-2 ring-[#39C6D8] rounded-full" : ""}>
                    <AvatarBadge avatar={p.avatar} size={48} />
                  </div>
                  <span className="text-[11px] text-white/70 truncate max-w-[64px] text-center">{p.nickname}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
