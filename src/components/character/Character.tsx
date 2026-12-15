import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface CharacterProps {
  bodyColor?: string;
  accentColor?: string;
}

export interface CharacterHandle {
  group: THREE.Group | null;
}

const Character = ({ bodyColor = "#39C6D8", accentColor = "#F5C76B" }: CharacterProps) => {
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const bob = useRef<THREE.Group>(null);

  useFrame(({ clock }, _delta, frame) => {
    void frame;
    const t = clock.getElapsedTime();
    const root = bob.current?.parent as (THREE.Object3D & { userData: { speed?: number } }) | undefined;
    const speed = root?.userData?.speed ?? 0;
    const walking = speed > 0.02;
    const swing = walking ? Math.sin(t * 9) * 0.55 : Math.sin(t * 2) * 0.04;
    const bobAmount = walking ? Math.abs(Math.sin(t * 9)) * 0.06 : Math.sin(t * 2) * 0.02;

    if (leftArm.current) leftArm.current.rotation.x = -swing;
    if (rightArm.current) rightArm.current.rotation.x = swing;
    if (leftLeg.current) leftLeg.current.rotation.x = swing;
    if (rightLeg.current) rightLeg.current.rotation.x = -swing;
    if (bob.current) bob.current.position.y = 0.43 + bobAmount;
  });

  return (
    <group ref={bob} castShadow>
      {/* head */}
      <mesh position={[0, 0.62, 0]} castShadow>
        <sphereGeometry args={[0.24, 16, 16]} />
        <meshStandardMaterial color="#F5D9B8" roughness={0.6} />
      </mesh>
      {/* visor / hair */}
      <mesh position={[0, 0.72, 0.02]} castShadow>
        <sphereGeometry args={[0.25, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color={accentColor} roughness={0.4} />
      </mesh>
      {/* torso */}
      <mesh position={[0, 0.26, 0]} castShadow>
        <capsuleGeometry args={[0.22, 0.32, 4, 8]} />
        <meshStandardMaterial color={bodyColor} roughness={0.5} />
      </mesh>
      {/* belt accent */}
      <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.22, 0.03, 8, 16]} />
        <meshStandardMaterial color={accentColor} />
      </mesh>
      {/* arms */}
      <group ref={leftArm} position={[-0.28, 0.38, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.3, 4, 8]} />
          <meshStandardMaterial color={bodyColor} roughness={0.5} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.28, 0.38, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.3, 4, 8]} />
          <meshStandardMaterial color={bodyColor} roughness={0.5} />
        </mesh>
      </group>
      {/* legs */}
      <group ref={leftLeg} position={[-0.11, 0.02, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.3, 4, 8]} />
          <meshStandardMaterial color="#2a3550" roughness={0.6} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[0.11, 0.02, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.3, 4, 8]} />
          <meshStandardMaterial color="#2a3550" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
};

export default Character;
