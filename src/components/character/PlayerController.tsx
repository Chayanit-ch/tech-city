import { useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import Character from "./Character";
import { useKeyboard } from "../../hooks/useKeyboard";
import { joystickVector, touchInteract } from "../../systems/inputState";
import { PLAYER_SPAWN, moveWithCollision, buildWalkRoute } from "../../townkit";
import { findNearbyZone } from "../../systems/missionZones";
import { useGameStore } from "../../store/gameStore";
import { MISSION_ORDER } from "../../types";
import { cameraRelativeMove } from "../../systems/movement";

const AUTO_WALK_ARRIVE_DIST = 1.4;
/** Person NPCs are ~1.22 units tall at scale 1; the player should read as ~1.3x that. */
const CHARACTER_SCALE = 1.6;
const JUMP_SPEED = 5.5;
const GRAVITY = 16;

function GlowRing() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const mat = ref.current.material as THREE.MeshStandardMaterial;
    mat.opacity = 0.45 + Math.sin(clock.getElapsedTime() * 3) * 0.15;
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
      <ringGeometry args={[0.32, 0.46, 32]} />
      <meshStandardMaterial color="#39C6D8" emissive="#39C6D8" emissiveIntensity={1.2} transparent opacity={0.5} />
    </mesh>
  );
}

const WAYPOINT_ARRIVE_DIST = 0.6;

const camForward = new THREE.Vector3();

export default function PlayerController({ playerRef }: { playerRef: RefObject<THREE.Group | null> }) {
  const group = playerRef;
  const characterGroup = useRef<THREE.Group>(null);
  const keys = useKeyboard();
  const { camera } = useThree();
  const prevInteract = useRef(false);
  const prevJump = useRef(false);
  const jumpVel = useRef(0);
  const jumpY = useRef(0);
  const route = useRef<{ target: [number, number]; waypoints: [number, number][]; idx: number } | null>(null);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const s = useGameStore.getState();
    const g = group.current;
    if (!g) return;

    const inputActive = s.screen === "game" && !s.activeMission && !s.paused;

    let dirX = 0;
    let dirZ = 0;
    let manualInput = false;
    if (inputActive) {
      let rawX = 0;
      let rawZ = 0;
      if (keys.current.forward) rawZ -= 1;
      if (keys.current.backward) rawZ += 1;
      if (keys.current.left) rawX -= 1;
      if (keys.current.right) rawX += 1;
      rawX += joystickVector.x;
      rawZ += joystickVector.y;
      manualInput = rawX !== 0 || rawZ !== 0;

      if (manualInput) {
        // Movement is camera-relative: "forward" always means "away from the
        // camera, along the ground", regardless of how the camera has been
        // orbited, so WASD stays intuitive after rotating the view.
        camera.getWorldDirection(camForward);
        const move = cameraRelativeMove({ x: camForward.x, z: camForward.z }, rawX, rawZ);
        dirX = move.x;
        dirZ = move.z;
      }

      if (manualInput && s.autoWalkTarget) {
        s.setAutoWalkTarget(null);
        route.current = null;
      } else if (!manualInput && s.autoWalkTarget) {
        const target = s.autoWalkTarget;
        const [x, , z] = g.position.toArray();
        if (!route.current || route.current.target[0] !== target[0] || route.current.target[1] !== target[1]) {
          route.current = { target, waypoints: buildWalkRoute(x, z, target[0], target[1]), idx: 0 };
        }
        const r = route.current;
        let [wx, wz] = r.waypoints[r.idx];
        let toX = wx - x;
        let toZ = wz - z;
        let dist = Math.sqrt(toX * toX + toZ * toZ);
        const isLast = r.idx === r.waypoints.length - 1;
        const arriveDist = isLast ? AUTO_WALK_ARRIVE_DIST : WAYPOINT_ARRIVE_DIST;
        if (dist <= arriveDist) {
          if (isLast) {
            s.setAutoWalkTarget(null);
            route.current = null;
          } else {
            r.idx += 1;
            [wx, wz] = r.waypoints[r.idx];
            toX = wx - x;
            toZ = wz - z;
            dist = Math.sqrt(toX * toX + toZ * toZ);
          }
        }
        if (route.current) {
          dirX = dist > 0 ? toX / dist : 0;
          dirZ = dist > 0 ? toZ / dist : 0;
        }
      } else {
        route.current = null;
      }
    }

    const len = Math.sqrt(dirX * dirX + dirZ * dirZ);
    if (len > 1) {
      dirX /= len;
      dirZ /= len;
    }

    const [x, , z] = g.position.toArray();
    const speed = 5.2 * delta;
    const [nx, nz] = moveWithCollision(x, z, dirX * speed, dirZ * speed);
    g.position.set(nx, 0, nz);
    g.userData.speed = len;
    if (import.meta.env.DEV) {
      (window as unknown as { __E2E_PLAYER_POS__?: [number, number] }).__E2E_PLAYER_POS__ = [nx, nz];
    }

    if (len > 0.05) {
      const targetAngle = Math.atan2(dirX, dirZ);
      let diff = targetAngle - g.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      g.rotation.y += diff * Math.min(1, delta * 10);
    }

    const zone = findNearbyZone(nx, nz);
    const zoneId = zone?.id ?? null;
    if (s.nearbyZoneId !== zoneId) s.setNearbyZoneId(zoneId);

    const nextMissionId = MISSION_ORDER.find((id) => !s.missions[id].completed) ?? null;

    const interactNow = keys.current.interact || touchInteract.pressed;
    const interactEdge = interactNow && !prevInteract.current;
    prevInteract.current = interactNow;

    if (interactEdge && zone && inputActive && zone.id === nextMissionId) {
      s.setAutoWalkTarget(null);
      s.setActiveMission(zone.id);
    }

    const jumpNow = keys.current.jump;
    const jumpEdge = jumpNow && !prevJump.current;
    prevJump.current = jumpNow;
    if (jumpEdge && inputActive && jumpY.current <= 0) {
      jumpVel.current = JUMP_SPEED;
    }
    jumpVel.current -= GRAVITY * delta;
    jumpY.current = Math.max(0, jumpY.current + jumpVel.current * delta);
    if (jumpY.current <= 0) {
      jumpY.current = 0;
      jumpVel.current = 0;
    }
    if (characterGroup.current) characterGroup.current.position.y = jumpY.current;
  });

  const avatar = useGameStore((state) => state.avatar);

  return (
    <group ref={group} position={PLAYER_SPAWN}>
      <group ref={characterGroup} scale={CHARACTER_SCALE}>
        <Character avatar={avatar} />
      </group>
      <GlowRing />
    </group>
  );
}
