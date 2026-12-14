import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { MissionZoneDef } from "../../systems/missionManager";
import type { MissionId } from "../../types";

function Landmark({ id, active }: { id: MissionId; active: boolean }) {
  const glow = active ? 1.1 : 0.35;
  switch (id) {
    case "planner":
      return (
        <group>
          <mesh position={[0, 1.2, 0]} castShadow>
            <cylinderGeometry args={[0.9, 1.1, 2.4, 8]} />
            <meshStandardMaterial color="#1E2A4A" roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.5, 0]} castShadow>
            <cylinderGeometry args={[0.95, 0.95, 0.25, 8]} />
            <meshStandardMaterial color="#39C6D8" emissive="#39C6D8" emissiveIntensity={glow} />
          </mesh>
          <mesh position={[0, 2.85, 0]}>
            <coneGeometry args={[0.3, 0.5, 8]} />
            <meshStandardMaterial color="#F5C76B" emissive="#F5C76B" emissiveIntensity={glow} />
          </mesh>
        </group>
      );
    case "puzzle":
      return (
        <group>
          <mesh position={[0, 1, 0]} castShadow>
            <boxGeometry args={[1.8, 2, 1.8]} />
            <meshStandardMaterial color="#2A2159" roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.1, 0]} castShadow>
            <sphereGeometry args={[1.1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshStandardMaterial
              color="#8875E8"
              emissive="#8875E8"
              emissiveIntensity={glow}
              transparent
              opacity={0.85}
            />
          </mesh>
        </group>
      );
    case "detective":
      return (
        <group>
          <mesh position={[0, 1.4, 0]} castShadow>
            <cylinderGeometry args={[0.7, 0.9, 2.8, 10]} />
            <meshStandardMaterial color="#5A4420" roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.95, 0]} castShadow>
            <coneGeometry args={[1.0, 0.8, 10]} />
            <meshStandardMaterial color="#F5C76B" emissive="#F5C76B" emissiveIntensity={glow} />
          </mesh>
          <mesh position={[0, 2.2, 0.75]}>
            <boxGeometry args={[0.7, 0.4, 0.05]} />
            <meshStandardMaterial color="#39C6D8" emissive="#39C6D8" emissiveIntensity={glow * 0.8} />
          </mesh>
        </group>
      );
    case "future":
      return (
        <group>
          <mesh position={[0, 0.9, 0]} castShadow>
            <cylinderGeometry args={[1.2, 1.2, 1.8, 16]} />
            <meshStandardMaterial color="#1E4A3E" roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.1, 0]} castShadow>
            <sphereGeometry args={[1.2, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshStandardMaterial
              color="#91D9C1"
              emissive="#91D9C1"
              emissiveIntensity={glow}
              transparent
              opacity={0.8}
            />
          </mesh>
        </group>
      );
  }
}

export default function MissionZone({
  zone,
  isNearby,
  completed,
}: {
  zone: MissionZoneDef;
  isNearby: boolean;
  completed: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const t = clock.getElapsedTime();
    const pulse = isNearby && !completed ? 1 + Math.sin(t * 5) * 0.08 : 1;
    ringRef.current.scale.setScalar(pulse);
    const mat = ringRef.current.material as THREE.MeshStandardMaterial;
    mat.opacity = isNearby && !completed ? 0.9 : 0.4;
  });

  return (
    <group position={zone.position}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[zone.radius - 0.15, zone.radius, 48]} />
        <meshStandardMaterial
          color={completed ? "#91D9C1" : zone.color}
          emissive={completed ? "#91D9C1" : zone.color}
          emissiveIntensity={0.6}
          transparent
          opacity={0.5}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <circleGeometry args={[2.2, 32]} />
        <meshStandardMaterial color="#D8DCE8" roughness={0.9} />
      </mesh>

      <Landmark id={zone.id} active={completed} />

      <Html position={[0, 3.6, 0]} center distanceFactor={14} occlude={false}>
        <div className="flex flex-col items-center pointer-events-none select-none whitespace-nowrap">
          <div
            className="px-3 py-1 rounded-full text-xs font-semibold glass-panel text-shadow"
            style={{ color: completed ? "#91D9C1" : "#F5F7FB" }}
          >
            {completed ? "✓ " : ""}
            {zone.title}
          </div>
        </div>
      </Html>

      {isNearby && !completed && (
        <Html position={[0, 2.2, 0]} center distanceFactor={14} occlude={false}>
          <div className="px-3 py-1.5 rounded-lg bg-[#F5C76B] text-[#101B35] text-xs font-bold animate-floatUp whitespace-nowrap shadow-lg">
            กด E หรือแตะปุ่มเพื่อเข้าสู่ภารกิจ
          </div>
        </Html>
      )}
    </group>
  );
}
