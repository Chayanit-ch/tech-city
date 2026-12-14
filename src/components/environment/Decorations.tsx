import { useMemo } from "react";
import * as THREE from "three";

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 0.8, 6]} />
        <meshStandardMaterial color="#8B6B4A" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <coneGeometry args={[0.55, 0.9, 8]} />
        <meshStandardMaterial color="#5FB88A" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow>
        <coneGeometry args={[0.4, 0.7, 8]} />
        <meshStandardMaterial color="#79CBA0" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Lamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 1.5, 6]} />
        <meshStandardMaterial color="#D7DBE8" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.52, 0]}>
        <sphereGeometry args={[0.13, 10, 10]} />
        <meshStandardMaterial color="#F5C76B" emissive="#F5C76B" emissiveIntensity={1.4} />
      </mesh>
      <pointLight position={[0, 1.5, 0]} intensity={0.5} distance={5} color="#F5C76B" />
    </group>
  );
}

function Bench({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.9, 0.08, 0.35]} />
        <meshStandardMaterial color="#91D9C1" roughness={0.6} />
      </mesh>
      <mesh position={[-0.35, 0.12, 0]}>
        <boxGeometry args={[0.08, 0.25, 0.35]} />
        <meshStandardMaterial color="#4169E1" />
      </mesh>
      <mesh position={[0.35, 0.12, 0]}>
        <boxGeometry args={[0.08, 0.25, 0.35]} />
        <meshStandardMaterial color="#4169E1" />
      </mesh>
    </group>
  );
}

function WaterPond({ position }: { position: [number, number, number] }) {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#39C6D8",
        transparent: true,
        opacity: 0.8,
        roughness: 0.15,
        metalness: 0.1,
      }),
    []
  );
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <circleGeometry args={[2.6, 32]} />
        <meshStandardMaterial color="#E7E9F2" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={mat}>
        <circleGeometry args={[2.2, 32]} />
      </mesh>
    </group>
  );
}

const TREES: Array<[number, number, number]> = [
  [-13, 0, -3], [-12, 0, -6], [-14, 0, -1], [13, 0, -3], [12, 0, -6], [14, 0, -1],
  [-5, 0, 4.5], [5, 0, 4.5], [-6.5, 0, 7], [6.5, 0, 7], [-3, 0, 12], [3, 0, 12],
  [-9, 0, -16], [9, 0, -16], [-11, 0, -5.5], [11, 0, -5.5], [0, 0, 8], [-8, 0, 12],
];

const LAMPS: Array<[number, number, number]> = [
  [-2.2, 0, -2.2], [2.2, 0, -2.2], [-2.2, 0, 2.2], [2.2, 0, 2.2],
  [-7, 0, -14], [7, 0, -14], [-11, 0, 2], [11, 0, 2], [0, 0, 9],
];

const BENCHES: Array<{ pos: [number, number, number]; rot: number }> = [
  { pos: [-3.2, 0, 1.5], rot: Math.PI / 4 },
  { pos: [3.2, 0, 1.5], rot: -Math.PI / 4 },
  { pos: [0, 0, 3.6], rot: Math.PI },
];

export default function Decorations() {
  return (
    <group>
      {TREES.map((p, i) => (
        <Tree key={`t${i}`} position={p} scale={0.8 + ((i * 37) % 10) / 20} />
      ))}
      {LAMPS.map((p, i) => (
        <Lamp key={`l${i}`} position={p} />
      ))}
      {BENCHES.map((b, i) => (
        <Bench key={`b${i}`} position={b.pos} rotation={b.rot} />
      ))}
      <WaterPond position={[7, 0, 9]} />
    </group>
  );
}
