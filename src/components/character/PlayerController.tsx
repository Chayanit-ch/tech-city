import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Character from "./Character";
import { useKeyboard } from "../../hooks/useKeyboard";
import { joystickVector, touchInteract } from "../../systems/inputState";
import { stepMovement } from "../../systems/movement";
import { BUILDING_PLOTS } from "../../data/buildings";
import { MISSION_ZONES, findNearbyZone } from "../../systems/missionManager";
import { useGameStore } from "../../store/gameStore";
import type { Obstacle } from "../../systems/collision";

export default function PlayerController({ playerRef }: { playerRef: RefObject<THREE.Group | null> }) {
  const group = playerRef;
  const keys = useKeyboard();
  const prevInteract = useRef(false);

  const obstacles: Obstacle[] = useMemo(() => {
    const plotObstacles = BUILDING_PLOTS.map((p) => ({ position: p.position, radius: 1.1 }));
    const zoneObstacles = MISSION_ZONES.map((z) => ({ position: z.position, radius: 1.6 }));
    return [...plotObstacles, ...zoneObstacles];
  }, []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const s = useGameStore.getState();
    const g = group.current;
    if (!g) return;

    const inputActive = s.screen === "game" && !s.activeMission && !s.paused;

    let dirX = 0;
    let dirZ = 0;
    if (inputActive) {
      if (keys.current.forward) dirZ -= 1;
      if (keys.current.backward) dirZ += 1;
      if (keys.current.left) dirX -= 1;
      if (keys.current.right) dirX += 1;
      dirX += joystickVector.x;
      dirZ += joystickVector.y;
    }

    const len = Math.sqrt(dirX * dirX + dirZ * dirZ);
    if (len > 1) {
      dirX /= len;
      dirZ /= len;
    }

    const [x, , z] = g.position.toArray();
    const [nx, nz] = stepMovement(x, z, dirX, dirZ, delta, obstacles);
    g.position.set(nx, 0, nz);
    g.userData.speed = len;

    if (len > 0.05) {
      const targetAngle = Math.atan2(dirX, dirZ);
      let diff = targetAngle - g.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      g.rotation.y += diff * Math.min(1, delta * 10);
    }

    const zone = findNearbyZone([nx, 0, nz]);
    const zoneId = zone?.id ?? null;
    if (s.nearbyZoneId !== zoneId) s.setNearbyZoneId(zoneId);

    const interactNow = keys.current.interact || touchInteract.pressed;
    const interactEdge = interactNow && !prevInteract.current;
    prevInteract.current = interactNow;

    if (interactEdge && zone && inputActive && !s.missions[zone.id].completed) {
      s.setActiveMission(zone.id);
    }
  });

  return (
    <group ref={group} position={[0, 0, 10]}>
      <Character />
    </group>
  );
}
