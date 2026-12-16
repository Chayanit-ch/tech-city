/**
 * Pure, time-anchored phase machine for the end-of-game reveal. Both the
 * player's own screen (EndGameReveal.tsx) and the projector (/screen) call
 * this with the same `endedAt` timestamp and their own local clock, so they
 * converge on the same phase/reveal-count without any socket — "in sync" in
 * the sense that two clients reading the same wall-clock time always get
 * the same answer, not literally frame-synced.
 */

export type RevealPhase = "splash" | "drumroll" | "reveal" | "podium" | "hub";

export interface RevealTiming {
  phase: RevealPhase;
  /** How many places have been revealed so far, counting from last place upward. */
  revealedCount: number;
}

const SPLASH_MS = 1500;
const DRUMROLL_MS = 1200;
const PODIUM_MS = 3500;
const MANY_PLAYERS_THRESHOLD = 15;
const ROW_MS_NORMAL = 600;
const ROW_MS_FAST = 250;

export function perRowMs(totalPlayers: number): number {
  return totalPlayers > MANY_PLAYERS_THRESHOLD ? ROW_MS_FAST : ROW_MS_NORMAL;
}

export function computeRevealTiming(elapsedMs: number, totalPlayers: number): RevealTiming {
  if (totalPlayers <= 0) return { phase: "hub", revealedCount: 0 };
  if (elapsedMs < SPLASH_MS) return { phase: "splash", revealedCount: 0 };

  const afterSplash = elapsedMs - SPLASH_MS;
  if (afterSplash < DRUMROLL_MS) return { phase: "drumroll", revealedCount: 0 };

  const afterDrumroll = afterSplash - DRUMROLL_MS;
  const rowMs = perRowMs(totalPlayers);
  const revealDurationMs = rowMs * totalPlayers;
  if (afterDrumroll < revealDurationMs) {
    return { phase: "reveal", revealedCount: Math.min(totalPlayers, Math.floor(afterDrumroll / rowMs) + 1) };
  }

  const afterReveal = afterDrumroll - revealDurationMs;
  if (afterReveal < PODIUM_MS) return { phase: "podium", revealedCount: totalPlayers };

  return { phase: "hub", revealedCount: totalPlayers };
}

/** Elapsed-ms offset at which "hub" phase begins — lets /screen compute how long it's been in "hub" for its own time-anchored auto-slideshow. */
export function hubStartMs(totalPlayers: number): number {
  return SPLASH_MS + DRUMROLL_MS + perRowMs(totalPlayers) * totalPlayers + PODIUM_MS;
}

/** A 0-based rank index (0 = first place) is visible once the reveal has counted up far enough from last place. */
export function isRankRevealed(rankIndex0: number, totalPlayers: number, revealedCount: number): boolean {
  return revealedCount >= totalPlayers - rankIndex0;
}
