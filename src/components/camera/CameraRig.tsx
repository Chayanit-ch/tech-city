import { useEffect, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { useGameStore } from "../../store/gameStore";

export const cameraResetSignal = { requested: false };
export function requestCameraReset() {
  cameraResetSignal.requested = true;
}

const ISO_OFFSET = new THREE.Vector3(10, 12, 10);

export default function CameraRig({ playerRef }: { playerRef: RefObject<THREE.Group | null> }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const initialized = useRef(false);
  const finaleT = useRef(0);

  useEffect(() => {
    if (!initialized.current && playerRef.current) {
      const p = playerRef.current.position;
      camera.position.copy(p.clone().add(ISO_OFFSET));
      initialized.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((_, delta) => {
    const target = playerRef.current;
    const controls = controlsRef.current;
    if (!target || !controls) return;

    const finaleActive = useGameStore.getState().finaleActive;

    if (finaleActive) {
      controls.enabled = false;
      finaleT.current = Math.min(1, finaleT.current + delta / 3.2);
      const angle = Math.PI * 0.4 + finaleT.current * Math.PI * 0.9;
      const radius = 24 - finaleT.current * 6;
      const height = 14 + finaleT.current * 10;
      camera.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius - 2);
      camera.lookAt(0, 1, -2);
      return;
    }

    finaleT.current = 0;
    controls.enabled = true;

    const desiredTarget = target.position.clone().add(new THREE.Vector3(0, 1, 0));
    controls.target.lerp(desiredTarget, 0.12);

    if (cameraResetSignal.requested) {
      cameraResetSignal.requested = false;
      camera.position.copy(target.position.clone().add(ISO_OFFSET));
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
      minDistance={8}
      maxDistance={26}
      minPolarAngle={Math.PI * 0.18}
      maxPolarAngle={Math.PI * 0.42}
      rotateSpeed={0.5}
      zoomSpeed={0.7}
    />
  );
}
