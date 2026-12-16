import type { Avatar, MissionId, RoomStatusId } from "../types";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function callApi<T>(path: string, body: Record<string, unknown>): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}) as Record<string, unknown>);
    if (!res.ok) return { ok: false, error: String((data as { error?: string }).error ?? "เกิดข้อผิดพลาด") };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้" };
  }
}

export interface JoinCheckResult {
  exists: boolean;
  status?: RoomStatusId;
  name?: string;
  allowLateJoin?: boolean;
}

export function joinCheck(roomCode: string) {
  return callApi<JoinCheckResult>("/api/join-check", { roomCode });
}

export interface JoinResult {
  playerId: string;
  playerToken: string;
  nickname: string;
}

export function joinRoom(roomCode: string, nickname: string, avatar: Avatar) {
  return callApi<JoinResult>("/api/join", { roomCode, nickname, avatar });
}

export function updateProfile(roomCode: string, playerId: string, token: string, avatar: Avatar) {
  return callApi<{ ok: true }>("/api/profile", { roomCode, playerId, token, avatar });
}

export interface StartRoomResult {
  sessionId: string;
  seed: number;
}

export function startRoomSession(roomCode: string, playerId: string, token: string) {
  return callApi<StartRoomResult>("/api/start", { roomCode, playerId, token });
}

export interface ProgressResult {
  missionScore: number;
  missionsDone: number;
  liveScore: number;
}

export function reportProgress(
  roomCode: string,
  playerId: string,
  token: string,
  sessionId: string,
  missionId: MissionId,
  answer: unknown
) {
  return callApi<ProgressResult>("/api/progress", { roomCode, playerId, token, sessionId, missionId, answer });
}

export interface SubmitRoomResult {
  totalScore: number;
  missionScores: Record<MissionId, number>;
  rank: number | null;
  total: number;
}

export function submitRoomRun(roomCode: string, playerId: string, token: string, sessionId: string, missionTimeSec: number) {
  return callApi<SubmitRoomResult>("/api/submit", { roomCode, playerId, token, sessionId, missionTimeSec });
}

export function sendHeartbeat(roomCode: string, playerId: string, token: string) {
  return callApi<{ ok: true }>("/api/heartbeat", { roomCode, playerId, token });
}
