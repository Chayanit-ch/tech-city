import { MISSION_ZONES } from "../../systems/missionManager";

function RoadSegment({
  from,
  to,
  width = 3.2,
}: {
  from: [number, number];
  to: [number, number];
  width?: number;
}) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const length = Math.sqrt(dx * dx + dz * dz);
  const angle = Math.atan2(dx, dz);
  const midX = (from[0] + to[0]) / 2;
  const midZ = (from[1] + to[1]) / 2;

  const stripeCount = Math.max(2, Math.floor(length / 2));

  return (
    <group position={[midX, 0, midZ]} rotation={[0, angle, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial color="#39445F" roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-width / 2 - 0.5, 0.012, 0]} receiveShadow>
        <planeGeometry args={[1, length]} />
        <meshStandardMaterial color="#C9CEDD" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[width / 2 + 0.5, 0.012, 0]} receiveShadow>
        <planeGeometry args={[1, length]} />
        <meshStandardMaterial color="#C9CEDD" roughness={0.9} />
      </mesh>
      {Array.from({ length: stripeCount }).map((_, i) => (
        <mesh
          key={i}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, -length / 2 + (i + 0.5) * (length / stripeCount)]}
        >
          <planeGeometry args={[0.18, (length / stripeCount) * 0.5]} />
          <meshStandardMaterial color="#F5C76B" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export default function Roads() {
  return (
    <group>
      {MISSION_ZONES.map((zone) => (
        <RoadSegment key={zone.id} from={[0, 0]} to={[zone.position[0], zone.position[2]]} />
      ))}
    </group>
  );
}
