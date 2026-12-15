import type { LeaderboardEntry, MissionId, RunContentIds } from "../types";

const LEADERBOARD_KEY = "techcity_leaderboard_v2";
const TUTORIAL_KEY = "techcity_tutorials_seen_v1";
const CODEX_KEY = "techcity_codex_v1";
const LAST_RUN_KEY = "techcity_last_run_v1";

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
