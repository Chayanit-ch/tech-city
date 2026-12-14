import type { LeaderboardEntry } from "../types";

const KEY = "techcity_leaderboard_v1";

function readAll(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function writeAll(entries: LeaderboardEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    // storage unavailable (private mode / quota) — fail silently, game stays playable
  }
}

export function getLocalLeaderboard(): LeaderboardEntry[] {
  return readAll().sort((a, b) => b.score - a.score || a.timeSeconds - b.timeSeconds);
}

export function addLocalScore(entry: Omit<LeaderboardEntry, "id" | "createdAt">): LeaderboardEntry {
  const full: LeaderboardEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
  };
  const all = readAll();
  all.push(full);
  writeAll(all);
  return full;
}

export function getLocalRank(entryId: string): number | null {
  const sorted = getLocalLeaderboard();
  const idx = sorted.findIndex((e) => e.id === entryId);
  return idx === -1 ? null : idx + 1;
}
