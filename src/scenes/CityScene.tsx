import { useRef } from "react";
import * as THREE from "three";
import Ground from "../components/environment/Ground";
import Roads from "../components/environment/Roads";
import Decorations from "../components/environment/Decorations";
import MissionZone from "../components/environment/MissionZone";
import PlannerPlots from "../components/environment/PlannerPlots";
import PlayerController from "../components/character/PlayerController";
import CameraRig from "../components/camera/CameraRig";
import { MISSION_ZONES } from "../systems/missionManager";
import { useGameStore } from "../store/gameStore";

export default function CityScene() {
  const playerRef = useRef<THREE.Group>(null);
  const nearbyZoneId = useGameStore((s) => s.nearbyZoneId);
  const missions = useGameStore((s) => s.missions);

  const completedMap: Record<string, boolean> = {
    planner: missions.planner.completed,
    puzzle: missions.puzzle.completed,
    detective: missions.detective.completed,
    future: missions.future.completed,
  };

  return (
    <>
      <color attach="background" args={["#A9D8EE"]} />
      <fog attach="fog" args={["#BEE3F2", 22, 55]} />

      <hemisphereLight args={["#BEE3F2", "#5FA87A", 0.65]} />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[12, 18, 8]}
        intensity={1.3}
        color="#FFF6E0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0015}
      />

      <Ground />
      <Roads />
      <Decorations />
      <PlannerPlots />

      {MISSION_ZONES.map((zone) => (
        <MissionZone
          key={zone.id}
          zone={zone}
          isNearby={nearbyZoneId === zone.id}
          completed={completedMap[zone.id]}
        />
      ))}

      <PlayerController playerRef={playerRef} />
      <CameraRig playerRef={playerRef} />
    </>
  );
}
