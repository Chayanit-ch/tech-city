import { useEffect, useRef } from "react";
import { useGameStore } from "../../store/gameStore";
import { subscribeRoomStatus } from "../../services/roomService";
import type { RoomStatusId } from "../../types";

/**
 * Global, screen-independent listener: every player client watches the room
 * doc regardless of what they're currently doing (lobby, exploring the
 * city, mid-mission, paused). This is what makes "never trap the player"
 * actually true — without it, only components that happened to already be
 * subscribed (e.g. LobbyScreen) would notice a status change.
 */
export default function RoomStatusWatcher() {
  const roomCode = useGameStore((s) => s.roomCode);
  const playerId = useGameStore((s) => s.playerId);
  const prevStatus = useRef<RoomStatusId | null>(null);

  useEffect(() => {
    if (!roomCode || !playerId) {
      prevStatus.current = null;
      return;
    }
    const unsub = subscribeRoomStatus(roomCode, (info) => {
      if (!info) return;
      const prev = prevStatus.current;
      prevStatus.current = info.status;

      // Read live state at fire-time, not whatever was captured when this
      // effect last ran — onSnapshot callbacks fire asynchronously and must
      // never act on a stale screen/roomEndedSeen value.
      const { screen, roomEndedSeen, setScreen, setRoomEndedSeen, showToast } = useGameStore.getState();

      if (info.status === "ended" && !roomEndedSeen && screen !== "ended" && screen !== "landing") {
        setScreen("ended");
        return;
      }
      // The host sent everyone back to the lobby for a new round — only
      // announce it if we were actually mid-round (not on a fresh join).
      if (info.status === "lobby" && prev && prev !== "lobby" && screen !== "landing") {
        setRoomEndedSeen(false);
        showToast("รอบใหม่กำลังจะเริ่ม");
        setScreen("lobby");
      }
    });
    return unsub;
  }, [roomCode, playerId]);

  return null;
}
