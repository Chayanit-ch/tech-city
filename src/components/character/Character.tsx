import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Avatar } from "../../types";
import { DEFAULT_AVATAR, skinToneColor } from "../../data/avatarPresets";

interface CharacterProps {
  avatar?: Avatar;
  /** When true, play the idle sway even though there's no parent userData.speed to read (e.g. the avatar preview). */
  forceIdle?: boolean;
}

function Hair({ style, color }: { style: Avatar["hairStyle"]; color: string }) {
  if (style === "none") return null;
  if (style === "bun") {
    return (
      <>
        <mesh position={[0, 0.7, 0.01]} castShadow>
          <sphereGeometry args={[0.25, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.9, -0.08]} castShadow>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
      </>
    );
  }
  if (style === "curly") {
    return (
      <mesh position={[0, 0.74, 0]} castShadow>
        <sphereGeometry args={[0.28, 10, 10]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
    );
  }
  // short (default)
  return (
    <mesh position={[0, 0.72, 0.02]} castShadow>
      <sphereGeometry args={[0.25, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
      <meshStandardMaterial color={color} roughness={0.4} />
    </mesh>
  );
}

function AccessoryMesh({ kind }: { kind: Avatar["accessory"] }) {
  if (kind === "cap") {
    return (
      <group>
        <mesh position={[0, 0.76, 0]} castShadow>
          <sphereGeometry args={[0.26, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.4]} />
          <meshStandardMaterial color="#2a3550" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.72, 0.18]} rotation={[0.3, 0, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 0.03, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#2a3550" roughness={0.5} />
        </mesh>
      </group>
    );
  }
  if (kind === "glasses") {
    return (
      <mesh position={[0, 0.63, 0.21]} castShadow>
        <boxGeometry args={[0.32, 0.07, 0.03]} />
        <meshStandardMaterial color="#1F2937" roughness={0.3} />
      </mesh>
    );
  }
  if (kind === "headphones") {
    return (
      <group>
        <mesh position={[-0.22, 0.62, 0]} castShadow>
          <sphereGeometry args={[0.08, 10, 10]} />
          <meshStandardMaterial color="#1F2937" roughness={0.4} />
        </mesh>
        <mesh position={[0.22, 0.62, 0]} castShadow>
          <sphereGeometry args={[0.08, 10, 10]} />
          <meshStandardMaterial color="#1F2937" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.82, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <torusGeometry args={[0.22, 0.02, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#1F2937" roughness={0.4} />
        </mesh>
      </group>
    );
  }
  if (kind === "backpack") {
    return (
      <mesh position={[0, 0.26, -0.21]} castShadow>
        <boxGeometry args={[0.28, 0.32, 0.14]} />
        <meshStandardMaterial color="#F5C76B" roughness={0.6} />
      </mesh>
    );
  }
  return null;
}

const Character = ({ avatar = DEFAULT_AVATAR, forceIdle }: CharacterProps) => {
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const bob = useRef<THREE.Group>(null);

  const skin = skinToneColor(avatar.skinTone);
  const shirt = avatar.shirtColor;

  useFrame(({ clock }, _delta, frame) => {
    void frame;
    const t = clock.getElapsedTime();
    const root = bob.current?.parent as (THREE.Object3D & { userData: { speed?: number } }) | undefined;
    const speed = forceIdle ? 0 : root?.userData?.speed ?? 0;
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
        <meshStandardMaterial color={skin} roughness={0.6} />
      </mesh>
      <Hair style={avatar.hairStyle} color={avatar.hairColor} />
      <AccessoryMesh kind={avatar.accessory} />
      {/* torso */}
      <mesh position={[0, 0.26, 0]} castShadow>
        <capsuleGeometry args={[0.22, 0.32, 4, 8]} />
        <meshStandardMaterial color={shirt} roughness={0.5} />
      </mesh>
      {/* belt accent */}
      <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.22, 0.03, 8, 16]} />
        <meshStandardMaterial color={avatar.hairColor} />
      </mesh>
      {/* arms */}
      <group ref={leftArm} position={[-0.28, 0.38, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.3, 4, 8]} />
          <meshStandardMaterial color={shirt} roughness={0.5} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.28, 0.38, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.3, 4, 8]} />
          <meshStandardMaterial color={shirt} roughness={0.5} />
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
