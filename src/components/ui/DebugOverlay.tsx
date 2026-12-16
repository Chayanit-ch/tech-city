import { useGameStore } from "../../store/gameStore";
import { MISSION_ORDER } from "../../types";

const MISSION_LABELS: Record<string, string> = {
  planner: "1 ผังเมือง",
  puzzle: "2 ปริศนา",
  detective: "3 นักสืบ",
  future: "4 อนาคต",
};

/** ?debug=1 only: per-mission local vs server score, so a mismatch is visible immediately instead of only showing up on the leaderboard later. */
export default function DebugOverlay() {
  const missions = useGameStore((s) => s.missions);
  const localMissionScores = useGameStore((s) => s.localMissionScores);
  const lastProgressResponses = useGameStore((s) => s.lastProgressResponses);
  const missionSaving = useGameStore((s) => s.missionSaving);
  const progressError = useGameStore((s) => s.progressError);
  const leaderboardMode = useGameStore((s) => s.leaderboardMode);

  const params = new URLSearchParams(window.location.search);
  if (params.get("debug") !== "1") return null;

  return (
    <div className="fixed bottom-2 left-2 z-[999] max-w-xs text-[10px] font-mono bg-black/85 text-emerald-300 rounded-lg p-2.5 border border-emerald-500/30 pointer-events-none select-none">
      <p className="text-white/50 mb-1">
        debug · mode={leaderboardMode} {missionSaving ? `· saving:${missionSaving}` : ""}
      </p>
      {progressError && <p className="text-red-300 mb-1">error: {progressError}</p>}
      {MISSION_ORDER.map((id) => {
        const local = localMissionScores[id];
        const server = lastProgressResponses[id];
        const mismatch = local !== undefined && server !== undefined && local !== server.missionScore;
        return (
          <div key={id} className={mismatch ? "text-red-300" : ""}>
            {MISSION_LABELS[id]}: local={local ?? "-"} server={server?.missionScore ?? "-"} shown=
            {missions[id].score} {mismatch ? "⚠" : ""}
          </div>
        );
      })}
    </div>
  );
}
