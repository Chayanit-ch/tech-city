import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface BProps {
  progress?: number; // 0..1 construction progress
}

function RisingGroup({ progress = 1, height, children }: { progress?: number; height: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const current = useRef(0);
  useFrame(() => {
    if (!ref.current) return;
    current.current += (progress - current.current) * 0.15;
    const s = Math.max(0.02, current.current);
    ref.current.scale.set(1, s, 1);
    ref.current.position.y = -height * (1 - s);
  });
  return <group ref={ref}>{children}</group>;
}

export function Hospital({ progress = 1 }: BProps) {
  return (
    <RisingGroup progress={progress} height={1.8}>
      <group>
        <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 1.8, 1.8]} />
          <meshStandardMaterial color="#F5F7FB" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.0, 0]} castShadow>
          <boxGeometry args={[1.9, 0.2, 1.9]} />
          <meshStandardMaterial color="#91D9C1" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.4, 0.91]}>
          <boxGeometry args={[0.6, 0.6, 0.05]} />
          <meshStandardMaterial color="#39C6D8" emissive="#39C6D8" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[0, 1.4, 0.95]}>
          <boxGeometry args={[0.15, 0.6, 0.06]} />
          <meshStandardMaterial color="#FF6B6B" />
        </mesh>
        <mesh position={[0, 1.4, 0.95]}>
          <boxGeometry args={[0.6, 0.15, 0.06]} />
          <meshStandardMaterial color="#FF6B6B" />
        </mesh>
      </group>
    </RisingGroup>
  );
}

export function School({ progress = 1 }: BProps) {
  return (
    <RisingGroup progress={progress} height={1.6}>
      <group>
        <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 1.4, 1.6]} />
          <meshStandardMaterial color="#F5C76B" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.55, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[1.5, 0.7, 4]} />
          <meshStandardMaterial color="#4169E1" roughness={0.5} />
        </mesh>
        {[-0.6, 0, 0.6].map((x) => (
          <mesh key={x} position={[x, 0.65, 0.81]}>
            <boxGeometry args={[0.32, 0.4, 0.05]} />
            <meshStandardMaterial color="#39C6D8" emissive="#39C6D8" emissiveIntensity={0.5} />
          </mesh>
        ))}
      </group>
    </RisingGroup>
  );
}

export function Factory({ progress = 1 }: BProps) {
  const smokeRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (smokeRef.current) {
      smokeRef.current.position.y = 2.3 + Math.sin(clock.getElapsedTime() * 2) * 0.1;
      smokeRef.current.scale.setScalar(1 + Math.sin(clock.getElapsedTime() * 3) * 0.1);
    }
  });
  return (
    <RisingGroup progress={progress} height={1.5}>
      <group>
        <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 1.2, 1.5]} />
          <meshStandardMaterial color="#8875E8" roughness={0.6} />
        </mesh>
        <mesh position={[0.6, 1.6, -0.3]} castShadow>
          <cylinderGeometry args={[0.18, 0.22, 1.6, 8]} />
          <meshStandardMaterial color="#6A5BC4" roughness={0.6} />
        </mesh>
        <mesh ref={smokeRef} position={[0.6, 2.3, -0.3]}>
          <sphereGeometry args={[0.22, 8, 8]} />
          <meshStandardMaterial color="#D9D9E8" transparent opacity={0.6} />
        </mesh>
        <mesh position={[0, 0.6, 0.76]}>
          <boxGeometry args={[1.4, 0.5, 0.05]} />
          <meshStandardMaterial color="#F5C76B" emissive="#F5C76B" emissiveIntensity={0.4} />
        </mesh>
      </group>
    </RisingGroup>
  );
}

export function Museum({ progress = 1 }: BProps) {
  return (
    <RisingGroup progress={progress} height={1.5}>
      <group>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.1, 1.2, 1.0, 16]} />
          <meshStandardMaterial color="#4169E1" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.15, 0]} castShadow>
          <sphereGeometry args={[1.1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial color="#91D9C1" roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.95, 0.5, Math.sin(a) * 0.95]} castShadow>
              <cylinderGeometry args={[0.08, 0.08, 1.0, 8]} />
              <meshStandardMaterial color="#F5F7FB" />
            </mesh>
          );
        })}
      </group>
    </RisingGroup>
  );
}

export const BUILDING_COMPONENTS = { hospital: Hospital, school: School, factory: Factory, museum: Museum };

export function EmptyPlot({ highlighted = false }: { highlighted?: boolean }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.95, 1.1, 24]} />
        <meshStandardMaterial
          color={highlighted ? "#F5C76B" : "#4169E1"}
          emissive={highlighted ? "#F5C76B" : "#4169E1"}
          emissiveIntensity={highlighted ? 0.8 : 0.3}
          transparent
          opacity={0.7}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.95, 24]} />
        <meshStandardMaterial color="#1b2847" roughness={0.9} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}
