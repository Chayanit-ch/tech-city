import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useMemo } from "react";
import * as THREE from "three";

function FloatingBlock({ position, color, speed, scale }: { position: [number, number, number]; color: string; speed: number; scale: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const offset = useMemo(() => Math.random() * Math.PI * 2, []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.position.y = position[1] + Math.sin(t * speed + offset) * 0.4;
    ref.current.rotation.y = t * 0.2 * speed;
    ref.current.rotation.x = Math.sin(t * 0.15 * speed) * 0.2;
  });
  return (
    <mesh ref={ref} position={position} scale={scale} castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={color} roughness={0.4} metalness={0.1} />
    </mesh>
  );
}

function Scene() {
  const blocks = useMemo(
    () => [
      { position: [-4, 0, -2] as [number, number, number], color: "#39C6D8", speed: 0.8, scale: 1.2 },
      { position: [3, 1, -4] as [number, number, number], color: "#8875E8", speed: 0.6, scale: 0.9 },
      { position: [5, -1, -1] as [number, number, number], color: "#F5C76B", speed: 1.1, scale: 0.7 },
      { position: [-5, -1.5, -3] as [number, number, number], color: "#91D9C1", speed: 0.9, scale: 1.0 },
      { position: [0, 2, -6] as [number, number, number], color: "#4169E1", speed: 0.5, scale: 1.4 },
      { position: [-2, -2, 1] as [number, number, number], color: "#39C6D8", speed: 1.3, scale: 0.6 },
    ],
    []
  );
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.rotation.y = clock.getElapsedTime() * 0.03;
  });
  return (
    <group ref={group}>
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} color="#F5F7FB" />
      <pointLight position={[-5, 3, -3]} intensity={0.6} color="#8875E8" />
      {blocks.map((b, i) => (
        <FloatingBlock key={i} {...b} />
      ))}
    </group>
  );
}

export default function AnimatedBackdrop() {
  return (
    <div className="absolute inset-0 -z-10">
      <Canvas
        camera={{ position: [0, 0, 10], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      >
        <color attach="background" args={["#101B35"]} />
        <Scene />
      </Canvas>
    </div>
  );
}
