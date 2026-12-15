import { useRef } from "react";
import * as THREE from "three";
import { TechCity, TownLights } from "../townkit";
import MissionMarkers from "../components/environment/MissionMarkers";
import PlayerController from "../components/character/PlayerController";
import NextMissionArrow from "../components/character/NextMissionArrow";
import CameraRig from "../components/camera/CameraRig";
import { useGameStore } from "../store/gameStore";

export default function CityScene({ lowPerfMode = false }: { lowPerfMode?: boolean }) {
  const playerRef = useRef<THREE.Group>(null);
  const missions = useGameStore((s) => s.missions);
  const built = missions.planner.answer.builtTypes;

  const level = [missions.planner, missions.puzzle, missions.detective, missions.future].filter(
    (m) => m.completed
  ).length;

  return (
    <>
      <TownLights mobile={lowPerfMode} />
      <TechCity
        state={{
          hospital: built.includes("hospital"),
          school: built.includes("school"),
          factory: built.includes("factory"),
          museum: built.includes("museum"),
          level,
        }}
      />

      <MissionMarkers />
      <PlayerController playerRef={playerRef} />
      <NextMissionArrow playerRef={playerRef} />
      <CameraRig playerRef={playerRef} />
    </>
  );
}
