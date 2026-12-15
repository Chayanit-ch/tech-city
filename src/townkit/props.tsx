// TownKit — trees, street furniture, vehicles, people, water
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { B, Cyl, mat, PAL } from './kit'

type V3 = [number, number, number]

const LEAF = ['#7DBF5A', '#8ACB62', '#6BAE4F', '#A4CF5C', '#7DBF5A', '#F2B84B', '#8ACB62', '#6BAE4F', '#E98A4C']

/** Round low-poly tree (variant 0-5 picks colour/shape). */
export function Tree({ p, s = 1, v = 0 }: { p: V3; s?: number; v?: number }) {
  const leaf = mat(LEAF[v % LEAF.length], { flat: true })
  const leaf2 = mat(LEAF[(v + 1) % 4], { flat: true })
  return (
    <group position={p} scale={s}>
      <Cyl r={0.16} rTop={0.12} h={1.1} c={PAL.wood} seg={6} />
      <mesh position={[0, 1.7, 0]} material={leaf} castShadow receiveShadow><icosahedronGeometry args={[0.95, 0]} /></mesh>
      <mesh position={[0.45, 1.35, 0.2]} material={leaf2} castShadow><icosahedronGeometry args={[0.6, 0]} /></mesh>
      <mesh position={[-0.35, 1.45, -0.3]} material={leaf} castShadow><icosahedronGeometry args={[0.55, 0]} /></mesh>
    </group>
  )
}

export function Pine({ p, s = 1 }: { p: V3; s?: number }) {
  return (
    <group position={p} scale={s}>
      <Cyl r={0.14} h={0.6} c={PAL.wood} seg={6} />
      <Cyl p={[0, 0.5, 0]} r={0.85} rTop={0} h={1.3} m={mat('#5FA654', { flat: true })} seg={7} />
      <Cyl p={[0, 1.2, 0]} r={0.62} rTop={0} h={1.1} m={mat('#6DB55B', { flat: true })} seg={7} />
    </group>
  )
}

export function Bush({ p, s = 1, c = '#79BC58' }: { p: V3; s?: number; c?: string }) {
  return (
    <mesh position={[p[0], p[1] + 0.3 * s, p[2]]} scale={[s, s * 0.75, s]} material={mat(c, { flat: true })} castShadow receiveShadow>
      <icosahedronGeometry args={[0.5, 0]} />
    </mesh>
  )
}

const FLOWER = ['#F27A8C', '#F6C964', '#FFFFFF', '#B79AF0', '#F29B4B']
export function FlowerBed({ p, w = 2, d = 0.8 }: { p: V3; w?: number; d?: number }) {
  const n = Math.round(w * d * 6)
  return (
    <group position={p}>
      <B s={[w + 0.2, 0.25, d + 0.2]} c={PAL.woodLight} />
      <B p={[0, 0.25, 0]} s={[w, 0.05, d]} c="#6E9E46" />
      {Array.from({ length: n }).map((_, i) => {
        const x = ((i * 0.6180339) % 1 - 0.5) * w * 0.9
        const z = ((i * 0.38197) % 1 - 0.5) * d * 0.8
        return (
          <mesh key={i} position={[x, 0.4, z]} material={mat(FLOWER[i % FLOWER.length])}>
            <icosahedronGeometry args={[0.1, 0]} />
          </mesh>
        )
      })}
    </group>
  )
}

export function Lamp({ p, on = true }: { p: V3; on?: boolean }) {
  return (
    <group position={p}>
      <Cyl r={0.12} h={0.2} c={PAL.dark} seg={8} />
      <Cyl r={0.05} h={2.4} c="#3E8D84" seg={6} />
      <mesh position={[0, 2.55, 0]} material={mat('#FFF4D6', on ? { emissive: '#FFD98A', ei: 1.6 } : {})}>
        <sphereGeometry args={[0.2, 10, 8]} />
      </mesh>
      <Cyl p={[0, 2.68, 0]} r={0.24} rTop={0.06} h={0.15} c="#3E8D84" seg={8} />
    </group>
  )
}

export function Bench({ p, rotY = 0 }: { p: V3; rotY?: number }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 0.35, 0]} s={[1.3, 0.08, 0.45]} c={PAL.woodLight} />
      <B p={[0, 0.45, -0.2]} s={[1.3, 0.4, 0.07]} c={PAL.woodLight} />
      <B p={[-0.55, 0, 0]} s={[0.08, 0.35, 0.4]} c={PAL.dark} />
      <B p={[0.55, 0, 0]} s={[0.08, 0.35, 0.4]} c={PAL.dark} />
    </group>
  )
}

export function CafeTable({ p, c = PAL.coral }: { p: V3; c?: string }) {
  return (
    <group position={p}>
      <Cyl r={0.04} h={2} c={PAL.offwhite} seg={6} />
      <Cyl p={[0, 1.7, 0]} r={1} rTop={0.05} h={0.45} m={mat(c, { flat: true })} seg={8} />
      <Cyl p={[0, 0.65, 0]} r={0.45} h={0.06} c={PAL.white} />
      <B p={[0.6, 0, 0]} s={[0.3, 0.45, 0.3]} c={PAL.yellow} r={0.05} />
      <B p={[-0.6, 0, 0]} s={[0.3, 0.45, 0.3]} c={PAL.yellow} r={0.05} />
    </group>
  )
}

export function Car({ p, rotY = 0, c = PAL.sky }: { p: V3; rotY?: number; c?: string }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 0.22, 0]} s={[2, 0.55, 1]} c={c} r={0.18} />
      <B p={[-0.1, 0.7, 0]} s={[1.1, 0.45, 0.9]} c={PAL.white} r={0.15} />
      <B p={[-0.1, 0.74, 0]} s={[1.14, 0.3, 0.92]} m={mat(PAL.glassDark, { rough: 0.2 })} />
      {[[-0.62, 0.5], [0.62, 0.5], [-0.62, -0.5], [0.62, -0.5]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.22, z]} rotation={[Math.PI / 2, 0, 0]} material={mat(PAL.dark)} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.16, 12]} />
        </mesh>
      ))}
      <B p={[1.0, 0.35, 0.3]} s={[0.04, 0.12, 0.18]} m={mat('#FFF3C4', { emissive: '#FFE7A0', ei: 0.8 })} />
      <B p={[1.0, 0.35, -0.3]} s={[0.04, 0.12, 0.18]} m={mat('#FFF3C4', { emissive: '#FFE7A0', ei: 0.8 })} />
    </group>
  )
}

/** Car that drives back and forth along a straight lane. */
export function DrivingCar({ from, to, speed = 4, c, offset = 0 }: { from: V3; to: V3; speed?: number; c?: string; offset?: number }) {
  const ref = useRef<THREE.Group>(null)
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to)
  const len = a.distanceTo(b)
  const heading = Math.atan2(-(b.z - a.z), b.x - a.x)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = ((clock.elapsedTime * speed + offset) % len) / len
    ref.current.position.lerpVectors(a, b, t)
  })
  return <group ref={ref} userData={{ dynamic: true }}><Car p={[0, 0, 0]} rotY={heading} c={c} /></group>
}

const SHIRT = ['#E66F5C', '#5B8DEF', '#F6C964', '#4FB3A9', '#B79AF0', '#F29B4B']
const SKIN = ['#F2C9A0', '#D9A47A', '#A86F4C', '#F5D5B8']
export function Person({ p, v = 0, rotY = 0, walk = false }: { p: V3; v?: number; rotY?: number; walk?: boolean }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (ref.current && walk) ref.current.position.y = Math.abs(Math.sin(clock.elapsedTime * 8 + v)) * 0.06
  })
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <group ref={ref} userData={{ dynamic: walk }}>
        <B p={[-0.09, 0, 0]} s={[0.13, 0.35, 0.14]} c={PAL.roofNavy} />
        <B p={[0.09, 0, 0]} s={[0.13, 0.35, 0.14]} c={PAL.roofNavy} />
        <B p={[0, 0.33, 0]} s={[0.42, 0.45, 0.28]} c={SHIRT[v % SHIRT.length]} r={0.08} />
        <mesh position={[0, 1.0, 0]} material={mat(SKIN[v % SKIN.length])} castShadow><sphereGeometry args={[0.22, 14, 10]} /></mesh>
        <mesh position={[0, 1.1, -0.02]} scale={[1, 0.7, 1]} material={mat(['#3B2A20', '#1F1B1A', '#7A4A2A', '#E7C46A'][v % 4])}><sphereGeometry args={[0.23, 12, 8]} /></mesh>
      </group>
    </group>
  )
}

export function Pond({ p, rx = 3, rz = 2 }: { p: V3; rx?: number; rz?: number }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => { if (ref.current) (ref.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.12 + Math.sin(clock.elapsedTime * 1.5) * 0.04 })
  return (
    <group position={p}>
      <mesh scale={[rx + 0.35, 1, rz + 0.35]} position={[0, 0.06, 0]} material={mat('#CDBFA8')} receiveShadow><cylinderGeometry args={[1, 1, 0.12, 32]} /></mesh>
      <mesh ref={ref} scale={[rx, 1, rz]} position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[1, 1, 0.12, 32]} />
        <meshStandardMaterial color={PAL.water} roughness={0.15} metalness={0.1} emissive="#7FE0F0" emissiveIntensity={0.12} />
      </mesh>
      <mesh position={[rx * 0.4, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat('#6FB55A')}><circleGeometry args={[0.35, 10]} /></mesh>
      <mesh position={[-rx * 0.3, 0.2, rz * 0.3]} rotation={[-Math.PI / 2, 0, 0]} material={mat('#6FB55A')}><circleGeometry args={[0.28, 10]} /></mesh>
    </group>
  )
}

export function Fountain({ p }: { p: V3 }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => { if (ref.current) ref.current.scale.y = 1 + Math.sin(clock.elapsedTime * 4) * 0.12 })
  return (
    <group position={p}>
      <Cyl r={2.2} h={0.5} c={PAL.offwhite} seg={24} />
      <Cyl p={[0, 0.45, 0]} r={1.9} h={0.08} m={mat(PAL.water, { emissive: '#7FE0F0', ei: 0.15, rough: 0.15 })} seg={24} />
      <Cyl r={0.35} h={1.3} c={PAL.offwhite} seg={12} />
      <Cyl p={[0, 1.3, 0]} r={0.9} rTop={0.6} h={0.2} c={PAL.offwhite} seg={16} />
      <mesh ref={ref} userData={{ dynamic: true }} position={[0, 1.9, 0]} material={mat('#BDF1FA', { emissive: '#BDF1FA', ei: 0.3, opacity: 0.8 })}>
        <coneGeometry args={[0.25, 1.0, 10]} />
      </mesh>
    </group>
  )
}

/** Construction plot: dirt + fence + cones. Use for not-yet-built mission plots. */
export function ConstructionPlot({ p, w = 8, d = 8 }: { p: V3; w?: number; d?: number }) {
  const posts: V3[] = []
  for (let x = -w / 2; x <= w / 2 + 0.01; x += 1) { posts.push([x, 0, d / 2]); posts.push([x, 0, -d / 2]) }
  for (let z = -d / 2 + 1; z < d / 2; z += 1) { posts.push([w / 2, 0, z]); posts.push([-w / 2, 0, z]) }
  return (
    <group position={p}>
      <B s={[w, 0.08, d]} c={PAL.dirt} shadow={false} />
      {posts.map((q, i) => <B key={i} p={q} s={[0.1, 0.8, 0.1]} c={i % 2 ? PAL.orange : PAL.white} />)}
      <B p={[0, 0.55, d / 2]} s={[w, 0.12, 0.05]} c={PAL.orange} />
      <B p={[0, 0.55, -d / 2]} s={[w, 0.12, 0.05]} c={PAL.orange} />
      <B p={[w / 2, 0.55, 0]} s={[0.05, 0.12, d]} c={PAL.orange} />
      <B p={[-w / 2, 0.55, 0]} s={[0.05, 0.12, d]} c={PAL.orange} />
      {[[-1.5, 1], [1.2, -1.4], [2, 1.6]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cyl r={0.25} rTop={0.03} h={0.6} c={PAL.orange} seg={8} />
          <B p={[0, 0, 0]} s={[0.5, 0.05, 0.5]} c={PAL.dark} />
        </group>
      ))}
      <B p={[-2, 0, -2]} s={[1.2, 0.5, 0.8]} c={PAL.woodLight} />
    </group>
  )
}
