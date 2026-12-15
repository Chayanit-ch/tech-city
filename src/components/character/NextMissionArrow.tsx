import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "../../store/gameStore";
import { MISSION_ORDER } from "../../types";
import { ZONES } from "../../systems/missionZones";

export default function NextMissionArrow({ playerRef }: { playerRef: RefObject<THREE.Group | null> }) {
  const group = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const s = useGameStore.getState();
    const player = playerRef.current;
    const arrow = group.current;
    if (!player || !arrow) return;

    const nextId = MISSION_ORDER.find((id) => !s.missions[id].completed) ?? null;
    const zone = nextId ? ZONES.find((z) => z.id === nextId) : null;
    const show =
      Boolean(zone) && s.screen === "game" && !s.activeMission && !s.paused && !s.finaleActive && !s.cameraFlyTarget;
    arrow.visible = show;
    if (!show || !zone) return;

    const dx = zone.pos[0] - player.position.x;
    const dz = zone.pos[2] - player.position.z;
    const angle = Math.atan2(dx, dz);
    arrow.rotation.y = angle;
    arrow.position.set(player.position.x, 2.6 + Math.sin(clock.getElapsedTime() * 3) * 0.08, player.position.z);
  });

  return (
    <group ref={group}>
      <mesh position={[0, 0, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.18, 0.45, 6]} />
        <meshStandardMaterial color="#F5C76B" emissive="#F5C76B" emissiveIntensity={1.2} />
      </mesh>
      <pointLight color="#F5C76B" intensity={0.6} distance={2} />
    </group>
  );
}
