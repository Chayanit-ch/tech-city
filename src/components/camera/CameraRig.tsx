import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useGameStore } from "../../store/gameStore";

export const cameraResetSignal = { requested: false };
export function requestCameraReset() {
  cameraResetSignal.requested = true;
}

const FOLLOW_OFFSET = new THREE.Vector3(14, 16, 16);
const MIN_DIST = 14;
const MAX_DIST = 38;
const AZIMUTH_RANGE = Math.PI / 3; // ±60°
const MIN_POLAR = THREE.MathUtils.degToRad(35);
const MAX_POLAR = THREE.MathUtils.degToRad(60);
const FLY_DURATION = 1.5;
const FLY_VIEW_OFFSET = new THREE.Vector3(9, 10, 10);

export default function CameraRig({ playerRef }: { playerRef: RefObject<THREE.Group | null> }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const initialized = useRef(false);
  const finaleT = useRef(0);
  const flyStartCam = useRef(new THREE.Vector3());
  const flyActive = useRef(false);

  const defaultAzimuth = useMemo(() => new THREE.Spherical().setFromVector3(FOLLOW_OFFSET).theta, []);

  useEffect(() => {
    if (!initialized.current && playerRef.current) {
      const p = playerRef.current.position;
      camera.position.copy(p.clone().add(FOLLOW_OFFSET));
      initialized.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((_, delta) => {
    const target = playerRef.current;
    const controls = controlsRef.current;
    if (!target || !controls) return;

    const s = useGameStore.getState();

    if (s.finaleActive) {
      controls.enabled = false;
      finaleT.current = Math.min(1, finaleT.current + delta / 3.2);
      const angle = Math.PI * 0.4 + finaleT.current * Math.PI * 0.9;
      const radius = 30 - finaleT.current * 8;
      const height = 20 + finaleT.current * 14;
      camera.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
      camera.lookAt(0, 1, 0);
      return;
    }
    finaleT.current = 0;

    if (s.cameraFlyTarget) {
      const elapsed = (Date.now() - s.cameraFlyTarget.startedAt) / 1000;
      if (elapsed <= FLY_DURATION) {
        if (!flyActive.current) {
          flyActive.current = true;
          flyStartCam.current.copy(camera.position);
          controls.enabled = false;
        }
        const t = 1 - Math.pow(1 - Math.min(1, elapsed / FLY_DURATION), 3); // ease-out
        const dest = new THREE.Vector3(...s.cameraFlyTarget.pos).add(FLY_VIEW_OFFSET);
        camera.position.lerpVectors(flyStartCam.current, dest, t);
        camera.lookAt(...s.cameraFlyTarget.pos);
        return;
      } else {
        flyActive.current = false;
        s.setCameraFlyTarget(null);
      }
    }

    controls.enabled = true;
    const desiredTarget = target.position.clone().add(new THREE.Vector3(0, 1, 0));
    controls.target.lerp(desiredTarget, 0.12);

    if (cameraResetSignal.requested) {
      cameraResetSignal.requested = false;
      camera.position.copy(target.position.clone().add(FOLLOW_OFFSET));
      controls.target.copy(desiredTarget);
    }

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={MIN_DIST}
      maxDistance={MAX_DIST}
      minAzimuthAngle={defaultAzimuth - AZIMUTH_RANGE}
      maxAzimuthAngle={defaultAzimuth + AZIMUTH_RANGE}
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
      rotateSpeed={0.5}
      zoomSpeed={0.7}
    />
  );
}
