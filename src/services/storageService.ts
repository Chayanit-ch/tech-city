import type { Avatar, LeaderboardEntry, MissionId, RunContentIds } from "../types";

const LEADERBOARD_KEY = "techcity_leaderboard_v2";
const TUTORIAL_KEY = "techcity_tutorials_seen_v1";
const CODEX_KEY = "techcity_codex_v1";
const LAST_RUN_KEY = "techcity_last_run_v1";
const ROOM_SESSION_KEY = "techcity_room_session_v1";
const AVATAR_KEY = "techcity_avatar_v1";
const AUDIO_PREFS_KEY = "techcity_audio_prefs_v1";
const PENDING_SUBMIT_KEY = "techcity_pending_submit_v1";
const PENDING_PROGRESS_KEY = "techcity_pending_progress_v1";

function readSessionJSON<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeSessionJSON(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

// ---- Room join identity: survives a page refresh so the player rejoins
//      instead of creating a duplicate entry in the room ----

export interface RoomSessionInfo {
  roomCode: string;
  playerId: string;
  playerToken: string;
  nickname: string;
}

export function getRoomSession(): RoomSessionInfo | null {
  return readSessionJSON<RoomSessionInfo | null>(ROOM_SESSION_KEY, null);
}

export function setRoomSession(info: RoomSessionInfo | null) {
  if (info) writeSessionJSON(ROOM_SESSION_KEY, info);
  else {
    try {
      sessionStorage.removeItem(ROOM_SESSION_KEY);
    } catch {
      // ignore
    }
  }
}

// ---- Avatar persists across sessions so returning players keep their look ----

export function getSavedAvatar(): Avatar | null {
  return readJSON<Avatar | null>(AVATAR_KEY, null);
}

export function setSavedAvatar(avatar: Avatar) {
  writeJSON(AVATAR_KEY, avatar);
}

// ---- Separate music/SFX mute toggles, remembered across sessions ----

export interface AudioPrefs {
  musicMuted: boolean;
  sfxMuted: boolean;
}

const DEFAULT_AUDIO_PREFS: AudioPrefs = { musicMuted: false, sfxMuted: false };

export function getAudioPrefs(): AudioPrefs {
  return readJSON<AudioPrefs>(AUDIO_PREFS_KEY, DEFAULT_AUDIO_PREFS);
}

export function setAudioPrefs(prefs: AudioPrefs) {
  writeJSON(AUDIO_PREFS_KEY, prefs);
}

// ---- A submit that failed to reach the server is queued here and retried
//      automatically (e.g. on next app load) until it succeeds ----

export interface PendingSubmit {
  roomCode: string;
  playerId: string;
  playerToken: string;
  sessionId: string;
  missionTimeSec: number;
}

export function getPendingSubmit(): PendingSubmit | null {
  return readJSON<PendingSubmit | null>(PENDING_SUBMIT_KEY, null);
}

export function setPendingSubmit(entry: PendingSubmit | null) {
  if (entry) writeJSON(PENDING_SUBMIT_KEY, entry);
  else {
    try {
      localStorage.removeItem(PENDING_SUBMIT_KEY);
    } catch {
      // ignore
    }
  }
}

// ---- Same idea, but for a single mission's /api/progress call ----

export interface PendingProgress {
  roomCode: string;
  playerId: string;
  playerToken: string;
  sessionId: string;
  missionId: MissionId;
  answer: unknown;
}

export function getPendingProgress(): PendingProgress | null {
  return readJSON<PendingProgress | null>(PENDING_PROGRESS_KEY, null);
}

export function setPendingProgress(entry: PendingProgress | null) {
  if (entry) writeJSON(PENDING_PROGRESS_KEY, entry);
  else {
    try {
      localStorage.removeItem(PENDING_PROGRESS_KEY);
    } catch {
      // ignore
    }
  }
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable (private mode / quota) — fail silently, game stays playable
  }
}

// ---- Local leaderboard (keeps each nickname's BEST score, like the server does) ----

function readAll(): LeaderboardEntry[] {
  return readJSON<LeaderboardEntry[]>(LEADERBOARD_KEY, []);
}

function writeAll(entries: LeaderboardEntry[]) {
  writeJSON(LEADERBOARD_KEY, entries);
}

export function getLocalLeaderboard(): LeaderboardEntry[] {
  return readAll().sort((a, b) => b.score - a.score || a.timeSeconds - b.timeSeconds);
}

export function addLocalScore(entry: Omit<LeaderboardEntry, "id" | "createdAt" | "runs">): LeaderboardEntry {
  const all = readAll();
  const key = entry.nickname.trim().toLowerCase();
  const existingIdx = all.findIndex((e) => e.nickname.trim().toLowerCase() === key);

  if (existingIdx !== -1) {
    const existing = all[existingIdx];
    const runs = (existing.runs ?? 1) + 1;
    if (entry.score > existing.score) {
      const updated: LeaderboardEntry = { ...existing, ...entry, runs, createdAt: Date.now() };
      all[existingIdx] = updated;
      writeAll(all);
      return updated;
    }
    const bumped = { ...existing, runs };
    all[existingIdx] = bumped;
    writeAll(all);
    return bumped;
  }

  const full: LeaderboardEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    runs: 1,
  };
  all.push(full);
  writeAll(all);
  return full;
}

export function getLocalRank(entryId: string): number | null {
  const sorted = getLocalLeaderboard();
  const idx = sorted.findIndex((e) => e.id === entryId);
  return idx === -1 ? null : idx + 1;
}

export function clearLocalLeaderboard() {
  try {
    localStorage.removeItem(LEADERBOARD_KEY);
  } catch {
    // ignore
  }
}

// ---- "Seen this mission's 5s tutorial at least once, ever" ----

export function getSeenTutorials(): MissionId[] {
  return readJSON<MissionId[]>(TUTORIAL_KEY, []);
}

export function markTutorialSeen(id: MissionId) {
  const seen = new Set(getSeenTutorials());
  seen.add(id);
  writeJSON(TUTORIAL_KEY, Array.from(seen));
}

// ---- Knowledge Codex: unlocked card tags persist across every replay ----

export function getUnlockedTags(): string[] {
  return readJSON<string[]>(CODEX_KEY, []);
}

/** Merges `tags` into the unlocked set and returns only the ones that were newly unlocked. */
export function unlockTags(tags: string[]): string[] {
  const existing = new Set(getUnlockedTags());
  const added: string[] = [];
  for (const t of tags) {
    if (!existing.has(t)) {
      existing.add(t);
      added.push(t);
    }
  }
  if (added.length > 0) writeJSON(CODEX_KEY, Array.from(existing));
  return added;
}

// ---- Last run's content ids, so the next pickRun() can avoid repeating them ----

export function getLastRunIds(): RunContentIds | null {
  return readJSON<RunContentIds | null>(LAST_RUN_KEY, null);
}

export function setLastRunIds(ids: RunContentIds) {
  writeJSON(LAST_RUN_KEY, ids);
}
