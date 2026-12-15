import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { ZONES, MISSION_COLORS, INTERACT_RADIUS } from "../../systems/missionZones";
import { useGameStore } from "../../store/gameStore";
import { MISSION_ORDER } from "../../types";
import { Lock } from "lucide-react";

function Marker({ zone, isNext, completed, isNearby }: { zone: (typeof ZONES)[number]; isNext: boolean; completed: boolean; isNearby: boolean }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const active = isNext && isNearby && !completed;
  const color = MISSION_COLORS[zone.id];

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const t = clock.getElapsedTime();
    const pulse = active ? 1 + Math.sin(t * 5) * 0.08 : 1;
    ringRef.current.scale.setScalar(pulse);
    const mat = ringRef.current.material as THREE.MeshStandardMaterial;
    mat.opacity = completed ? 0.45 : isNext ? (active ? 0.9 : 0.55) : 0.18;
  });

  return (
    <group position={zone.pos} userData={{ dynamic: true }}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[INTERACT_RADIUS - 0.18, INTERACT_RADIUS, 48]} />
        <meshStandardMaterial
          color={completed ? "#91D9C1" : color}
          emissive={completed ? "#91D9C1" : color}
          emissiveIntensity={isNext ? 0.7 : 0.2}
          transparent
          opacity={0.5}
        />
      </mesh>

      <Html position={[0, 2.6, 0]} center distanceFactor={16} occlude={false}>
        <div className="flex flex-col items-center pointer-events-none select-none whitespace-nowrap">
          <div
            className="px-3 py-1 rounded-full text-xs font-semibold glass-panel text-shadow flex items-center gap-1"
            style={{ color: completed ? "#91D9C1" : isNext ? "#F5F7FB" : "rgba(245,247,251,0.45)" }}
          >
            {completed ? "✓ " : !isNext ? <Lock size={10} /> : null}
            {zone.label}
          </div>
        </div>
      </Html>

      {isNearby && !completed && isNext && (
        <Html position={[0, 1.6, 0]} center distanceFactor={16} occlude={false}>
          <div className="px-3 py-1.5 rounded-lg bg-[#F5C76B] text-[#101B35] text-xs font-bold animate-floatUp whitespace-nowrap shadow-lg">
            กด E หรือแตะปุ่มเพื่อเข้าสู่ภารกิจ
          </div>
        </Html>
      )}
      {isNearby && !completed && !isNext && (
        <Html position={[0, 1.6, 0]} center distanceFactor={16} occlude={false}>
          <div className="px-3 py-1.5 rounded-lg bg-white/10 text-white/60 text-xs font-semibold whitespace-nowrap shadow-lg">
            ยังไม่ถึงภารกิจนี้
          </div>
        </Html>
      )}
    </group>
  );
}

export default function MissionMarkers() {
  const nearbyZoneId = useGameStore((s) => s.nearbyZoneId);
  const missions = useGameStore((s) => s.missions);
  const nextMissionId = MISSION_ORDER.find((id) => !missions[id].completed) ?? null;

  return (
    <>
      {ZONES.map((zone) => (
        <Marker
          key={zone.id}
          zone={zone}
          isNearby={nearbyZoneId === zone.id}
          completed={missions[zone.id].completed}
          isNext={zone.id === nextMissionId}
        />
      ))}
    </>
  );
}
