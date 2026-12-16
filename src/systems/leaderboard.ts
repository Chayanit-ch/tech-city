/**
 * The ONE ranking rule, shared by the client (roomService.ts, used by
 * /screen and /host's Leaderboard tab) and the server (api/submit.ts's rank
 * calculation) — so a player's rank on their result screen can never
 * disagree with what the projector or host dashboard showed for the exact
 * same room state. Pure and dependency-free so both sides can import it
 * without pulling in the client Firebase SDK or any UI code.
 */

export interface ScoredPlayer {
  state: "lobby" | "playing" | "finished" | "incomplete";
  bestScore: number;
  liveScore: number;
  bestTimeSec: number;
}

/**
 * The ONE score a player "has" at any moment. `bestScore` is only written
 * once a run is actually submitted, so while a player is still mid-run (or
 * the room ended before they finished — state "incomplete") their current
 * liveScore has to win even if it hasn't beaten a previous bestScore yet.
 */
export function displayScore(player: ScoredPlayer): number {
  return player.state === "finished" ? player.bestScore : Math.max(player.bestScore, player.liveScore);
}

/** Highest score first, ties broken by the fastest best time. */
export function compareByScore<T extends ScoredPlayer>(a: T, b: T): number {
  return displayScore(b) - displayScore(a) || a.bestTimeSec - b.bestTimeSec;
}
