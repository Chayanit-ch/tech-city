// TownKit — buildings. Each building faces +Z (its front door is on +Z). Rotate the group to face a road.
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { Awning, B, Cyl, Door, Gable, mat, PAL, Windows } from './kit'
import { Car, FlowerBed, Bush, Person } from './props'

type V3 = [number, number, number]
type BP = { p?: V3; rotY?: number; active?: boolean }

const FONT = '/fonts/Kanit-SemiBold.ttf' // put Kanit TTF in /public/fonts

/** Floating name sign with Thai text. */
export function Sign({ y, text, c = PAL.roofNavy, w = 4.2, z = 0 }: { y: number; text: string; c?: string; w?: number; z?: number }) {
  return (
    <group position={[0, y, z]}>
      <B s={[w, 0.7, 0.12]} c={c} r={0.08} />
      <Text font={FONT} fontSize={0.36} position={[0, 0.36, 0.08]} color="#FFFFFF" anchorX="center" anchorY="middle">{text}</Text>
    </group>
  )
}

/* ---------------- Ordinary city ---------------- */

const HOUSE = [
  { wall: PAL.cream, roof: PAL.roofTerracotta, trim: PAL.white },
  { wall: PAL.mint, roof: PAL.roofSlate, trim: PAL.white },
  { wall: PAL.peach, roof: PAL.roofTeal, trim: PAL.white },
  { wall: PAL.sky, roof: PAL.roofNavy, trim: PAL.white },
  { wall: PAL.lavender, roof: PAL.roofSlate, trim: PAL.white },
  { wall: PAL.yellow, roof: PAL.roofTerracotta, trim: PAL.white },
]

export function House({ p = [0, 0, 0], rotY = 0, v = 0 }: BP & { v?: number }) {
  const k = HOUSE[v % HOUSE.length]
  const two = v % 3 !== 1
  const h = two ? 3.4 : 2
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B s={[3.4, 0.25, 3]} c={PAL.offwhite} />
      <B p={[0, 0.25, 0]} s={[3, h, 2.6]} c={k.wall} r={0.06} />
      <Windows w={3} d={2.6} floors={two ? 2 : 1} floorH={1.6} y0={0.6} cols={2} colsSide={2} ww={0.55} wh={0.65} />
      <Door p={[0, 0.25, 1.3]} />
      <Gable p={[0, 0.25 + h, 0]} w={3} d={2.6} h={1.2} c={k.roof} />
      <B p={[0.9, 0.25 + h + 0.3, -0.4]} s={[0.4, 1.0, 0.4]} c="#B9A894" />
      <B p={[0, 0.25 + 1.65, 1.35]} s={[1.4, 0.08, 0.5]} c={k.roof} />
      <Bush p={[1.2, 0.25, 1.6]} s={0.7} />
      <Bush p={[-1.2, 0.25, 1.6]} s={0.6} c="#8ACB62" />
    </group>
  )
}

const SHOP = [
  { wall: PAL.salmon, awn: PAL.coral, sign: '#FFFFFF' },
  { wall: PAL.lavender, awn: '#8B7BE0', sign: PAL.yellow },
  { wall: PAL.teal, awn: PAL.yellow, sign: '#FFFFFF' },
  { wall: PAL.orange, awn: PAL.blue, sign: '#FFFFFF' },
  { wall: PAL.pink, awn: PAL.coral, sign: PAL.yellow },
]

export function Shop({ p = [0, 0, 0], rotY = 0, v = 0 }: BP & { v?: number }) {
  const k = SHOP[v % SHOP.length]
  const h = 2.8 + (v % 2) * 1.2
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B s={[3.6, 0.25, 3.2]} c={PAL.offwhite} />
      <B p={[0, 0.25, 0]} s={[3.2, h, 2.8]} c={k.wall} r={0.06} />
      {/* shop window + door */}
      <B p={[-0.55, 0.5, 1.4]} s={[1.6, 1.3, 0.08]} m={mat(PAL.glass, { emissive: '#FFE3A6', ei: 0.35, rough: 0.2 })} />
      <Door p={[0.9, 0.25, 1.4]} w={0.8} h={1.6} c={PAL.white} />
      <Awning p={[0, 2.2, 1.4]} w={3.2} c1={k.awn} />
      {/* sign board on top */}
      <B p={[0, 0.25 + h, 1.2]} s={[2.2, 0.6, 0.15]} c={k.sign} r={0.08} />
      <B p={[0, 0.25 + h + 0.12, 1.29]} s={[1.6, 0.3, 0.04]} c={k.awn} />
      {/* roof parapet + AC */}
      <B p={[0, 0.25 + h, 0]} s={[3.3, 0.2, 2.9]} c={PAL.offwhite} />
      <B p={[-0.8, 0.45 + h, -0.6]} s={[0.8, 0.5, 0.6]} c={PAL.metal} r={0.05} />
      <Cyl p={[0.8, 0.45 + h, -0.6]} r={0.22} h={0.5} c={PAL.metal} seg={10} />
      {h > 3.5 && <Windows w={3.2} d={2.8} floors={1} floorH={1.4} y0={2.95} cols={3} colsSide={2} ww={0.6} wh={0.7} />}
    </group>
  )
}

/** Small apartment tower for density / skyline. */
export function Apartment({ p = [0, 0, 0], rotY = 0, v = 0 }: BP & { v?: number }) {
  const walls = [PAL.cream, PAL.sky, PAL.peach, PAL.mint]
  const floors = 3 + (v % 2)
  const h = floors * 1.4 + 0.4
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B s={[4, 0.25, 3.6]} c={PAL.offwhite} />
      <B p={[0, 0.25, 0]} s={[3.6, h, 3.2]} c={walls[v % walls.length]} r={0.08} />
      <Windows w={3.6} d={3.2} floors={floors} floorH={1.4} y0={0.55} cols={3} colsSide={2} ww={0.6} wh={0.75} lit={v % 2 === 0} />
      {Array.from({ length: floors - 1 }).map((_, i) => (
        <B key={i} p={[0, 1.65 + i * 1.4, 1.75]} s={[2.6, 0.08, 0.5]} c={PAL.white} />
      ))}
      <Door p={[0, 0.25, 1.6]} />
      <B p={[0, 0.25 + h, 0]} s={[3.7, 0.25, 3.3]} c={PAL.roofSlate} />
      {/* solar + water tank */}
      <B p={[-0.8, 0.5 + h, 0]} s={[1.2, 0.1, 1.6]} m={mat('#2E4A8A', { rough: 0.3, metal: 0.3 })} rot={[0.25, 0, 0]} />
      <Cyl p={[0.9, 0.5 + h, -0.6]} r={0.4} h={0.8} c={PAL.offwhite} seg={12} />
    </group>
  )
}

/* ---------------- Smart buildings (built in Mission 1) ---------------- */

export function SmartHospital({ p = [0, 0, 0], rotY = 0, active = true }: BP) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B s={[9, 0.3, 8]} c={PAL.offwhite} />
      {/* main wing */}
      <B p={[0, 0.3, -0.8]} s={[7.5, 5.2, 4]} c={PAL.white} r={0.12} />
      <B p={[0, 0.3, -0.8]} s={[7.6, 0.6, 4.1]} c={PAL.mint} />
      <group position={[0, 0, -0.8]}><Windows w={7.5} d={4} floors={3} floorH={1.55} y0={1.1} cols={6} colsSide={3} ww={0.75} wh={0.8} glass={PAL.glassDark} lit={active} /></group>
      <B p={[0, 5.5, -0.8]} s={[7.8, 0.25, 4.3]} c={PAL.teal} />
      {/* side wing */}
      <B p={[2.6, 0.3, 2.2]} s={[2.4, 3, 2]} c={PAL.white} r={0.1} />
      <B p={[2.6, 3.3, 2.2]} s={[2.6, 0.2, 2.2]} c={PAL.teal} />
      {/* glass entrance + canopy */}
      <B p={[-1.2, 0.3, 1.6]} s={[3, 2, 0.9]} m={mat(PAL.glass, { rough: 0.15, emissive: '#D6F4FF', ei: active ? 0.4 : 0 })} />
      <B p={[-1.2, 2.3, 1.9]} s={[3.8, 0.15, 1.8]} c={PAL.teal} />
      <Cyl p={[-2.9, 0.3, 2.6]} r={0.08} h={2} c={PAL.white} seg={8} />
      <Cyl p={[0.5, 0.3, 2.6]} r={0.08} h={2} c={PAL.white} seg={8} />
      {/* red cross */}
      <group position={[0, 3.7, 1.25]}>
        <B s={[1.4, 1.4, 0.1]} c={PAL.white} r={0.1} />
        <B p={[0, 0.25, 0.08]} s={[0.35, 0.9, 0.06]} m={mat(PAL.red, { emissive: PAL.red, ei: active ? 0.5 : 0 })} />
        <B p={[0, 0.52, 0.08]} s={[0.9, 0.35, 0.06]} m={mat(PAL.red, { emissive: PAL.red, ei: active ? 0.5 : 0 })} />
      </group>
      {/* helipad */}
      <Cyl p={[-1.6, 5.75, -0.8]} r={1.4} h={0.08} c={PAL.dark} seg={24} />
      <group position={[-1.6, 5.86, -0.8]}>
        <B p={[-0.35, 0, 0]} s={[0.15, 0.02, 1]} c={PAL.white} />
        <B p={[0.35, 0, 0]} s={[0.15, 0.02, 1]} c={PAL.white} />
        <B s={[0.7, 0.02, 0.15]} c={PAL.white} />
      </group>
      {/* AI data screen on roof */}
      <B p={[2, 5.75, -0.8]} s={[1.8, 1.1, 0.15]} m={mat('#163A5A', { emissive: '#39C6D8', ei: active ? 0.9 : 0.05 })} />
      {/* ambulance */}
      <group position={[2.6, 0.3, 3.9]}>
        <B p={[0, 0.25, 0]} s={[2, 1.1, 1]} c={PAL.white} r={0.12} />
        <B p={[0.2, 0.75, 0.51]} s={[0.9, 0.18, 0.02]} c={PAL.red} />
        <B p={[0, 1.35, 0]} s={[0.4, 0.12, 0.3]} m={mat('#5BA8FF', { emissive: '#5BA8FF', ei: active ? 1.2 : 0 })} />
      </group>
      <FlowerBed p={[-3.4, 0.3, 3.2]} w={2} d={0.8} />
      <Sign y={6.4} text="Smart Hospital" c={PAL.teal} />
    </group>
  )
}

export function SmartSchool({ p = [0, 0, 0], rotY = 0, active = true }: BP) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B s={[9, 0.3, 8]} c={PAL.offwhite} />
      <B p={[0, 0.3, -1.8]} s={[8, 3.4, 3]} c={PAL.yellow} r={0.1} />
      <group position={[0, 0, -1.8]}><Windows w={8} d={3} floors={2} floorH={1.5} y0={0.75} cols={7} colsSide={2} ww={0.7} wh={0.8} lit={active} /></group>
      <Gable p={[0, 3.7, -1.8]} w={8} d={3} h={1.3} c={PAL.roofTerracotta} />
      {/* clock tower */}
      <B p={[0, 0.3, -0.1]} s={[1.8, 5.2, 1.2]} c={PAL.cream} r={0.08} />
      <Gable p={[0, 5.5, -0.1]} w={1.8} d={1.2} h={0.9} c={PAL.roofTerracotta} />
      <Cyl p={[0, 4.1, 0.52]} r={0.55} h={0.08} c={PAL.white} rot={[Math.PI / 2, 0, 0]} />
      <B p={[0, 4.55, 0.58]} s={[0.06, 0.4, 0.03]} c={PAL.dark} />
      <B p={[0.15, 4.55, 0.58]} s={[0.3, 0.06, 0.03]} c={PAL.dark} />
      <Door p={[0, 0.3, 0.5]} w={1.1} h={1.7} c={PAL.blue} />
      {/* solar panels */}
      {[-2.8, -1.6, 1.6, 2.8].map(x => (
        <B key={x} p={[x, 4.4, -2.1]} s={[1, 0.08, 1.3]} m={mat('#2E4A8A', { rough: 0.3, metal: 0.3 })} rot={[0.5, 0, 0]} />
      ))}
      {/* mini football field */}
      <group position={[0, 0.31, 2.4]}>
        <B s={[7, 0.04, 3]} c="#7CC35B" shadow={false} />
        <B p={[0, 0.04, 0]} s={[0.06, 0.01, 3]} c={PAL.white} shadow={false} />
        <B p={[-3.3, 0.04, 0]} s={[0.06, 0.01, 3]} c={PAL.white} shadow={false} />
        <B p={[3.3, 0.04, 0]} s={[0.06, 0.01, 3]} c={PAL.white} shadow={false} />
        {[-3.4, 3.4].map(x => <group key={x} position={[x, 0, 0]}><B p={[0, 0, -0.6]} s={[0.08, 0.8, 0.08]} c={PAL.white} /><B p={[0, 0, 0.6]} s={[0.08, 0.8, 0.08]} c={PAL.white} /><B p={[0, 0.8, 0]} s={[0.08, 0.08, 1.3]} c={PAL.white} /></group>)}
        <Person p={[-1.2, 0, 0.5]} v={1} walk />
        <Person p={[1, 0, -0.6]} v={3} rotY={2} walk />
      </group>
      {/* flagpole */}
      <Cyl p={[3.8, 0.3, 0.4]} r={0.05} h={4} c={PAL.metal} seg={6} />
      <B p={[4.2, 3.6, 0.4]} s={[0.8, 0.5, 0.03]} c={PAL.red} />
      {/* cloud screen */}
      <B p={[-3, 0.3, 0.2]} s={[1.6, 1.8, 0.2]} m={mat('#163A5A', { emissive: '#8875E8', ei: active ? 0.8 : 0.05 })} r={0.05} />
      <Sign y={6.9} text="Smart School" c={PAL.orange} z={-0.1} />
    </group>
  )
}

function Smoke({ p }: { p: V3 }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    ref.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.5 + i / 3) % 1
      c.position.y = t * 2.2
      c.scale.setScalar(0.4 + t * 0.9)
      ;((c as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = 0.85 * (1 - t)
    })
  })
  return (
    <group ref={ref} position={p} userData={{ dynamic: true }}>
      {[0, 1, 2].map(i => (
        <mesh key={i}><icosahedronGeometry args={[0.6, 0]} /><meshStandardMaterial color="#F3F1EE" flatShading transparent opacity={0.8} /></mesh>
      ))}
    </group>
  )
}

export function SmartFactory({ p = [0, 0, 0], rotY = 0, active = true }: BP) {
  const armRef = useRef<THREE.Group>(null)
  const beltRef = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!active) return
    if (armRef.current) armRef.current.rotation.y = Math.sin(clock.elapsedTime * 1.5) * 0.9
    beltRef.current?.children.forEach((c, i) => { c.position.x = -3 + ((clock.elapsedTime * 0.8 + i * 1.5) % 6) })
  })
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B s={[9.5, 0.3, 8.5]} c="#C9C3B8" />
      <B p={[0, 0.3, -1.3]} s={[8, 3.2, 4.6]} c={PAL.peach} r={0.1} />
      <B p={[0, 0.3, -1.3]} s={[8.1, 0.5, 4.7]} c={PAL.coral} />
      {/* sawtooth roof */}
      {[-3, -1, 1, 3].map(x => (
        <group key={x} position={[x, 3.5, -1.3]}>
          <B s={[2, 0.1, 4.6]} c={PAL.offwhite} />
          <mesh position={[0.35, 0.55, 0]} rotation={[0, 0, 0.6]} material={mat(PAL.roofSlate)} castShadow><boxGeometry args={[1.6, 0.1, 4.6]} /></mesh>
          <B p={[-0.55, 0, 0]} s={[0.08, 1.1, 4.4]} m={mat(PAL.glass, { emissive: '#FFE8B0', ei: active ? 0.5 : 0 })} />
        </group>
      ))}
      {/* big window showing robot arm */}
      <B p={[-1.5, 0.8, 1.0]} s={[3.6, 1.9, 0.08]} m={mat(PAL.glass, { rough: 0.1, opacity: 0.45 })} />
      <group position={[-1.5, 0.3, 0.3]}>
        <Cyl r={0.35} h={0.4} c={PAL.dark} seg={10} />
        <group ref={armRef} position={[0, 0.4, 0]} userData={{ dynamic: true }}>
          <B s={[0.3, 1.1, 0.3]} c={PAL.yellow} r={0.06} />
          <B p={[0.45, 1.0, 0]} s={[1.1, 0.25, 0.25]} c={PAL.yellow} r={0.06} rot={[0, 0, -0.35]} />
          <B p={[0.95, 0.75, 0]} s={[0.2, 0.35, 0.2]} c={PAL.dark} />
        </group>
      </group>
      {/* chimneys */}
      {[2.4, 3.5].map((x, i) => (
        <group key={x} position={[x, 0.3, -2.8]}>
          <Cyl r={0.45} rTop={0.38} h={6 + i} c={PAL.offwhite} seg={14} />
          <Cyl p={[0, 4.2 + i, 0]} r={0.47} h={0.4} c={PAL.coral} seg={14} />
          <Cyl p={[0, 5.0 + i, 0]} r={0.47} h={0.4} c={PAL.coral} seg={14} />
          <Smoke p={[0, 6.3 + i, 0]} />
        </group>
      ))}
      {/* conveyor belt outside */}
      <group position={[1.3, 0.3, 2.2]}>
        <B s={[6, 0.6, 1]} c={PAL.dark} />
        <B p={[0, 0.6, 0]} s={[6, 0.08, 0.8]} c="#4A4F5E" />
        <group ref={beltRef} position={[0, 0.68, 0]} userData={{ dynamic: true }}>
          {[0, 1, 2, 3].map(i => <B key={i} p={[0, 0, 0]} s={[0.55, 0.45, 0.55]} c={i % 2 ? PAL.woodLight : PAL.yellow} r={0.04} />)}
        </group>
      </group>
      {/* loading dock */}
      <B p={[3, 0.3, 0.95]} s={[1.8, 2, 0.1]} c={PAL.metal} />
      <Sign y={4.7} text="Smart Factory" c={PAL.coral} z={1.05} />
    </group>
  )
}

/** Thai tiered roof (2 tiers) with gold trim and ช่อฟ้า-like finials. */
function ThaiRoof({ p, w, d }: { p: V3; w: number; d: number }) {
  return (
    <group position={p}>
      <Gable w={w} d={d} h={2.0} c="#C8553D" overhang={0.5} />
      <B p={[0, 0, d / 2 + 0.45]} s={[w + 0.9, 0.12, 0.1]} c={PAL.gold} />
      <B p={[0, 0, -d / 2 - 0.45]} s={[w + 0.9, 0.12, 0.1]} c={PAL.gold} />
      <group position={[0, 1.15, 0]}>
        <Gable w={w * 0.62} d={d * 0.5} h={1.7} c="#2F8F5B" overhang={0.3} />
        <B p={[0, 1.65, 0]} s={[w * 0.62 + 0.6, 0.14, 0.14]} c={PAL.gold} />
      </group>
      {/* finials (ช่อฟ้า) at both gable ends */}
      {[-1, 1].map(sx => (
        <group key={sx} position={[sx * (w * 0.31 + 0.3), 2.75, 0]} rotation={[0, 0, sx * -0.5]}>
          <Cyl r={0.12} rTop={0.02} h={0.9} c={PAL.gold} seg={6} />
        </group>
      ))}
      {[-1, 1].map(sx => (
        <group key={'b' + sx} position={[sx * (w / 2 + 0.5), 0.1, 0]} rotation={[0, 0, sx * -0.6]}>
          <Cyl r={0.1} rTop={0.02} h={0.7} c={PAL.gold} seg={6} />
        </group>
      ))}
    </group>
  )
}

export function DigitalMuseum({ p = [0, 0, 0], rotY = 0, active = true }: BP) {
  const holo = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => { if (holo.current) holo.current.rotation.y = clock.elapsedTime * 0.8 })
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* stepped plinth */}
      <B s={[9, 0.3, 8]} c="#E9DFCC" />
      <B p={[0, 0.3, -0.8]} s={[7, 0.4, 5]} c={PAL.white} />
      {/* hall */}
      <B p={[0, 0.7, -0.8]} s={[6, 2.8, 4]} c={PAL.white} r={0.06} />
      {/* columns */}
      {[-2.6, -1.3, 0, 1.3, 2.6].map(x => (
        <group key={x} position={[x, 0.7, 1.4]}>
          <Cyl r={0.18} h={2.8} c={PAL.cream} seg={10} />
          <B p={[0, 2.6, 0]} s={[0.5, 0.2, 0.5]} c={PAL.gold} />
        </group>
      ))}
      <B p={[0, 3.5, 0.2]} s={[6.6, 0.2, 2.8]} c={PAL.cream} />
      {/* digital glass doors */}
      <B p={[0, 0.7, 1.22]} s={[2.4, 2, 0.08]} m={mat('#163A5A', { emissive: '#8875E8', ei: active ? 0.8 : 0.05 })} />
      <group position={[0, 3.5, -0.8]} rotation={[0, Math.PI / 2, 0]}><ThaiRoof p={[0, 0, 0]} w={4.6} d={6} /></group>
      {/* VR hologram */}
      <group position={[3.4, 0.3, 2.6]}>
        <Cyl r={0.6} h={0.4} c={PAL.roofNavy} seg={16} />
        <mesh ref={holo} userData={{ dynamic: true }} position={[0, 1.4, 0]} material={mat('#9DF3FF', { emissive: '#39C6D8', ei: active ? 1.0 : 0.1, opacity: 0.7, flat: true })}>
          <octahedronGeometry args={[0.6, 0]} />
        </mesh>
      </group>
      <Person p={[-2.5, 0.3, 3]} v={4} rotY={3} />
      <Person p={[-1.8, 0.3, 3.3]} v={2} rotY={3.4} />
      <FlowerBed p={[2.4, 0.3, 3.3]} w={1.6} d={0.7} />
      <Sign y={2.3} text="Digital Museum" c="#8875E8" z={1.75} w={3.6} />
    </group>
  )
}

/* ---------------- Mission centres ---------------- */

export function CityHall({ p = [0, 0, 0], rotY = 0, active = true }: BP) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B s={[8, 0.3, 7]} c={PAL.offwhite} />
      <B p={[0, 0.3, 0]} s={[6.4, 0.35, 4.6]} c={PAL.white} />
      <B p={[0, 0.65, -0.4]} s={[5.6, 3.4, 3.4]} c={PAL.cream} r={0.08} />
      <group position={[0, 0, -0.4]}><Windows w={5.6} d={3.4} floors={2} floorH={1.5} y0={0.9} cols={5} colsSide={2} ww={0.6} wh={0.9} lit={active} /></group>
      {[-1.8, -0.6, 0.6, 1.8].map(x => <Cyl key={x} p={[x, 0.65, 1.6]} r={0.2} h={3.2} c={PAL.white} seg={10} />)}
      <Gable p={[0, 3.85, 1.0]} w={4.4} d={1.6} h={0.9} c={PAL.blue} overhang={0.15} />
      <B p={[0, 4.05, -0.4]} s={[5.8, 0.25, 3.6]} c={PAL.blue} />
      <Cyl p={[0, 4.3, -0.4]} r={1.1} h={1.2} c={PAL.cream} seg={16} />
      <mesh position={[0, 5.5, -0.4]} material={mat(PAL.blue)} castShadow><sphereGeometry args={[1.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <Cyl p={[0, 6.5, -0.4]} r={0.05} h={0.9} c={PAL.gold} seg={6} />
      <Sign y={7.6} text="ศูนย์พัฒนาเมือง" c={PAL.blue} z={-0.4} />
    </group>
  )
}

export function InnovationCenter({ p = [0, 0, 0], rotY = 0, active = true }: BP) {
  const ring = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => { if (ring.current) ring.current.rotation.z = clock.elapsedTime * 0.6 })
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B s={[8, 0.3, 7]} c={PAL.offwhite} />
      <B p={[0, 0.3, 0]} s={[5, 2.4, 4.4]} c={PAL.white} r={0.2} />
      <B p={[0, 2.7, -0.3]} s={[4, 2.2, 3.6]} m={mat(PAL.glass, { rough: 0.15, emissive: '#BFE9FF', ei: active ? 0.35 : 0 })} r={0.15} />
      <B p={[0, 4.9, -0.3]} s={[4.4, 0.25, 4]} c={PAL.white} r={0.1} />
      <B p={[0, 0.3, 2.21]} s={[3.6, 1.6, 0.06]} m={mat('#163A5A', { emissive: '#39C6D8', ei: active ? 0.9 : 0.05 })} />
      <mesh ref={ring} userData={{ dynamic: true }} position={[0, 6.6, -0.3]} material={mat('#8875E8', { emissive: '#8875E8', ei: active ? 0.7 : 0 })} castShadow>
        <torusGeometry args={[1, 0.1, 10, 32]} />
      </mesh>
      <Cyl p={[0, 5.15, -0.3]} r={0.1} h={1.5} c={PAL.metal} seg={8} />
      <Sign y={0.9} text="ศูนย์นวัตกรรมเทคโนโลยี" w={5} c="#8875E8" z={2.9} />
    </group>
  )
}

export function IntelCenter({ p = [0, 0, 0], rotY = 0, active = true }: BP) {
  const dish = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { if (dish.current) dish.current.rotation.y = clock.elapsedTime * 0.4 })
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B s={[8, 0.3, 7]} c={PAL.offwhite} />
      <B p={[0, 0.3, 0]} s={[6, 3.4, 4.2]} c={PAL.roofNavy} r={0.12} />
      <Windows w={6} d={4.2} floors={2} floorH={1.5} y0={0.75} cols={6} colsSide={3} ww={0.65} wh={0.5} glass="#39C6D8" lit={active} />
      <B p={[0, 3.7, 0]} s={[6.2, 0.2, 4.4]} c={PAL.teal} />
      <group ref={dish} position={[1.6, 3.9, -0.5]} userData={{ dynamic: true }}>
        <Cyl r={0.12} h={1.2} c={PAL.metal} seg={8} />
        <mesh position={[0, 1.4, 0]} rotation={[-0.7, 0, 0]} material={mat(PAL.white)} castShadow>
          <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 3]} />
        </mesh>
      </group>
      <B p={[-1.5, 3.9, 0.5]} s={[1.6, 1, 0.12]} m={mat('#163A5A', { emissive: '#F6C964', ei: active ? 0.8 : 0.05 })} />
      <Door p={[0, 0.3, 2.1]} w={1.2} h={1.8} c="#39C6D8" />
      <Car p={[-2.8, 0.3, 2.9]} c={PAL.roofNavy} />
      <Sign y={5.6} text="ศูนย์ข่าวกรองเมือง" c={PAL.teal} />
    </group>
  )
}

export function FutureCenter({ p = [0, 0, 0], rotY = 0, active = true }: BP) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B s={[8, 0.3, 7]} c={PAL.offwhite} />
      <Cyl p={[0, 0.3, 0]} r={2.6} h={2.2} c={PAL.mint} seg={28} />
      <Cyl p={[0, 2.5, 0]} r={2.7} h={0.25} c={PAL.white} seg={28} />
      <Cyl p={[0, 2.75, 0]} r={1} rTop={0.8} h={4} c={PAL.white} seg={20} />
      <Cyl p={[0, 6.75, 0]} r={2} h={0.9} m={mat(PAL.glass, { rough: 0.1, emissive: '#D2F6EC', ei: active ? 0.5 : 0 })} seg={24} />
      <Cyl p={[0, 7.65, 0]} r={2.2} rTop={1.4} h={0.4} c={PAL.teal} seg={24} />
      <Cyl p={[0, 8.05, 0]} r={0.08} h={1.6} c={PAL.metal} seg={6} />
      <mesh position={[0, 9.7, 0]} material={mat('#F6C964', { emissive: '#F6C964', ei: active ? 1.4 : 0.1 })}><sphereGeometry args={[0.18, 10, 8]} /></mesh>
      <Door p={[0, 0.3, 2.55]} w={1.2} h={1.6} c={PAL.teal} />
      <Bush p={[2.8, 0.3, 2]} s={0.9} />
      <Bush p={[-2.8, 0.3, 2]} s={0.8} c="#8ACB62" />
      <Sign y={0.6} text="ศูนย์วางแผนอนาคต" w={4.6} c={PAL.teal} z={3.2} />
    </group>
  )
}
