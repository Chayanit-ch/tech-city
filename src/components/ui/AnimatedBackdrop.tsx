import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import { TechCity, TownLights } from "../../townkit";

function AutoOrbitCamera() {
  const { camera } = useThree();
  const angle = useRef(0.6);
  useFrame((_, delta) => {
    angle.current += delta * 0.06;
    const radius = 52;
    const height = 40;
    camera.position.set(Math.cos(angle.current) * radius, height, Math.sin(angle.current) * radius);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

function Scene() {
  return (
    <group position={[0, -6, 0]}>
      <TownLights mobile />
      <TechCity state={{ hospital: true, school: true, factory: true, museum: true, level: 4 }} />
      <AutoOrbitCamera />
    </group>
  );
}

export default function AnimatedBackdrop() {
  return (
    <div className="absolute inset-0 z-0">
      <Canvas
        camera={{ position: [46, 34, 0], fov: 34, near: 1, far: 300 }}
        dpr={[1, 1.25]}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <Scene />
      </Canvas>
      <div className="absolute inset-0 backdrop-blur-[2px] bg-[#101B35]/35" />
    </div>
  );
}
