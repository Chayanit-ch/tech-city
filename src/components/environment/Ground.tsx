export default function Ground() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -2]} receiveShadow>
        <planeGeometry args={[40, 46]} />
        <meshStandardMaterial color="#7FC9A0" roughness={0.95} />
      </mesh>
      {/* central plaza paving */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[6.5, 48]} />
        <meshStandardMaterial color="#E7E9F2" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[5.6, 6.0, 48]} />
        <meshStandardMaterial color="#39C6D8" roughness={0.7} />
      </mesh>
    </group>
  );
}
