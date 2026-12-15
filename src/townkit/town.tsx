// TownKit — ground, roads, layout and lighting for the whole TECH CITY map
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { B, mat, PAL } from './kit'
import { Bench, Bush, CafeTable, ConstructionPlot, DrivingCar, FlowerBed, Fountain, Lamp, Person, Pine, Pond, Tree, Car } from './props'
import { StaticMerge } from './StaticMerge'
import { Apartment, CityHall, DigitalMuseum, FutureCenter, House, InnovationCenter, IntelCenter, Shop, SmartFactory, SmartHospital, SmartSchool } from './buildings'

type V3 = [number, number, number]

/* ---------- procedural textures (no image files needed) ---------- */
function pavingTexture(base = '#D8BC97', alt = '#CDAE87', line = '#B8976F') {
  const c = document.createElement('canvas'); c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = line; g.fillRect(0, 0, 256, 256)
  const bw = 32, bh = 16
  for (let y = 0; y < 256; y += bh) {
    const off = (y / bh) % 2 ? bw / 2 : 0
    for (let x = -bw; x < 256; x += bw) {
      const r = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
      g.fillStyle = (r - Math.floor(r)) > 0.5 ? base : alt
      g.fillRect(x + off + 1.5, y + 1.5, bw - 3, bh - 3)
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
function noiseTexture(base: string, spread = 14) {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')!
  const col = { r: parseInt(base.slice(1, 3), 16) / 255, g: parseInt(base.slice(3, 5), 16) / 255, b: parseInt(base.slice(5, 7), 16) / 255 }
  const img = g.createImageData(128, 128)
  for (let i = 0; i < 128 * 128; i++) {
    const n = (Math.random() - 0.5) * spread
    img.data[i * 4] = col.r * 255 + n; img.data[i * 4 + 1] = col.g * 255 + n; img.data[i * 4 + 2] = col.b * 255 + n; img.data[i * 4 + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
  return t
}

/* ---------- map constants ---------- */
export const ROADS = [-16, 0, 16]      // road centre lines on X and Z
export const ROAD_W = 4
export const HALF = 30                 // playable half-size
// block centres (12x12 each)
const BLOCKS = [-24, -8, 8, 24]

function Paving({ p, w, d, repeat = 0.25, tint }: { p: V3; w: number; d: number; repeat?: number; tint?: [string, string, string] }) {
  const tex = useMemo(() => { const t = pavingTexture(...(tint ?? ['#DCC3A0', '#D1B48E', '#BB9A73'])); t.repeat.set(w * repeat, d * repeat * 2); return t }, [w, d, repeat, tint])
  return (
    <mesh position={[p[0], p[1], p[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial map={tex} roughness={0.9} />
    </mesh>
  )
}

/** One city block: curb + paving sidewalk + optional grass lot. */
function Block({ x, z, grass = false, children }: { x: number; z: number; grass?: boolean; children?: React.ReactNode }) {
  return (
    <group position={[x, 0, z]}>
      <B s={[12, 0.18, 12]} c={PAL.curb} shadow={false} />
      <Paving p={[0, 0.185, 0]} w={11.8} d={11.8} />
      {grass && <B p={[0, 0.18, 0]} s={[9.6, 0.06, 9.6]} m={mat(PAL.grass)} shadow={false} r={0.02} />}
      {children}
    </group>
  )
}

function Roads() {
  const asphalt = useMemo(() => { const t = noiseTexture('#5E6373', 10); t.repeat.set(20, 1); return t }, [])
  const len = HALF * 2 + 16
  const dashes: V3[] = []
  ROADS.forEach(r => {
    for (let t = -len / 2; t < len / 2; t += 2.4) {
      if (ROADS.some(o => Math.abs(t - o) < 3)) continue
      dashes.push([t, r, 0]); dashes.push([r, t, 1])
    }
  })
  const crossings: { x: number; z: number; rot: number }[] = []
  ROADS.forEach(a => ROADS.forEach(b => {
    crossings.push({ x: a + 3.2, z: b, rot: 0 }); crossings.push({ x: a - 3.2, z: b, rot: 0 })
    crossings.push({ x: a, z: b + 3.2, rot: 1 }); crossings.push({ x: a, z: b - 3.2, rot: 1 })
  }))
  return (
    <group>
      {ROADS.map(r => (
        <group key={r}>
          <mesh position={[0, 0.02, r]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[len, ROAD_W]} /><meshStandardMaterial map={asphalt} roughness={0.95} /></mesh>
          <mesh position={[r, 0.021, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow><planeGeometry args={[len, ROAD_W]} /><meshStandardMaterial map={asphalt} roughness={0.95} /></mesh>
        </group>
      ))}
      {dashes.map(([a, b, dir], i) => (
        <mesh key={i} position={dir ? [a, 0.03, b] : [a, 0.03, b]} rotation={[-Math.PI / 2, 0, dir ? Math.PI / 2 : 0]} material={mat(PAL.line)}>
          <planeGeometry args={[1.2, 0.16]} />
        </mesh>
      ))}
      {crossings.map((c, i) => (
        <group key={i} position={[c.x, 0.03, c.z]} rotation={[0, c.rot ? Math.PI / 2 : 0, 0]}>
          {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map(o => (
            <mesh key={o} position={[0, 0, o]} rotation={[-Math.PI / 2, 0, 0]} material={mat(PAL.white)}><planeGeometry args={[1.2, 0.35]} /></mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

function Roundabout() {
  return (
    <group>
      <mesh position={[0, 0.1, 0]} receiveShadow material={mat(PAL.curb)}><cylinderGeometry args={[3.4, 3.4, 0.2, 40]} /></mesh>
      <mesh position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat(PAL.grass)} receiveShadow><circleGeometry args={[3.1, 40]} /></mesh>
      <Fountain p={[0, 0.2, 0]} />
      <FlowerBed p={[2.2, 0.2, 0]} w={0.8} d={1.6} />
      <FlowerBed p={[-2.2, 0.2, 0]} w={0.8} d={1.6} />
    </group>
  )
}

/** Fills a 12x12 block with 4 small buildings facing the roads + trees. */
function Neighbourhood({ seed }: { seed: number }) {
  const kinds = [House, Shop, Apartment, House, Shop]
  const slots: { p: V3; r: number }[] = [
    { p: [-3, 0.18, 2.9], r: 0 }, { p: [3, 0.18, 2.9], r: 0 },
    { p: [-3, 0.18, -2.9], r: Math.PI }, { p: [3, 0.18, -2.9], r: Math.PI },
  ]
  return (
    <>
      {slots.map((s, i) => {
        const K = kinds[(seed + i * 2) % kinds.length]
        return <group key={i} position={s.p} scale={1.28}><K rotY={s.r} v={seed + i} /></group>
      })}
      <Bush p={[0, 0.18, 0]} s={1.1} />
      <Lamp p={[5.4, 0.18, 5.4]} /><Lamp p={[-5.4, 0.18, -5.4]} /><Lamp p={[5.4, 0.18, -5.4]} /><Lamp p={[-5.4, 0.18, 5.4]} />
      <Tree p={[5.3, 0.18, 0]} v={seed} s={0.7} /><Tree p={[-5.3, 0.18, 0]} v={seed + 1} s={0.7} />
      <Person p={[1.5, 0.18, 5.4]} v={seed} rotY={Math.PI / 2} walk /><Person p={[-4.6, 0.18, -5.3]} v={seed + 3} rotY={-Math.PI / 2} walk />
      <Bench p={[0, 0.18, 5.45]} rotY={Math.PI} />
    </>
  )
}

function Park({ seed }: { seed: number }) {
  return (
    <>
      <Pond p={[0.5, 0.2, 0.5]} rx={2.6} rz={1.8} />
      <Tree p={[-3.2, 0.2, -3]} v={seed} s={1.1} />
      <Tree p={[3.3, 0.2, -3.2]} v={seed + 2} />
      <Tree p={[-3.4, 0.2, 3.2]} v={seed + 4} s={0.9} />
      <Tree p={[3.5, 0.2, 3.4]} v={seed + 1} s={1.2} />
      <Bench p={[-1.5, 0.2, 3.4]} rotY={Math.PI} />
      <Bush p={[-3.8, 0.2, 0]} />
      <Bush p={[3.9, 0.2, 0.3]} c="#8ACB62" />
      <Person p={[-0.6, 0.2, 3.1]} v={seed} rotY={Math.PI} />
    </>
  )
}

/** Dense tree band outside the map so no empty ground is ever visible. */
function ForestRing() {
  const trees = useMemo(() => {
    const out: { p: V3; v: number; s: number; pine: boolean }[] = []
    let i = 0
    for (let x = -HALF - 12; x <= HALF + 12; x += 2.3) {
      for (let z = -HALF - 12; z <= HALF + 12; z += 2.3) {
        if (Math.abs(x) < HALF + 0.5 && Math.abs(z) < HALF + 0.5) continue
        i++
        const jx = Math.sin(i * 91.7) * 0.8, jz = Math.cos(i * 47.3) * 0.8
        out.push({ p: [x + jx, 0, z + jz], v: i, s: 0.9 + ((i * 37) % 10) / 20, pine: i % 4 === 0 })
      }
    }
    return out
  }, [])
  return <>{trees.map((t, i) => t.pine ? <Pine key={i} p={t.p} s={t.s} /> : <Tree key={i} p={t.p} v={t.v} s={t.s} />)}</>
}

/** Scales a just-built Smart Building up from the ground (ease-out, 0.8s). Must stay `dynamic` so StaticMerge leaves it animating. */
function RiseIn({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  const t0 = useRef<number | null>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    if (t0.current === null) t0.current = clock.elapsedTime
    const t = Math.min(1, (clock.elapsedTime - t0.current) / 0.8)
    const eased = 1 - Math.pow(1 - t, 3)
    ref.current.scale.y = Math.max(0.001, eased)
  })
  return <group ref={ref} userData={{ dynamic: true }}>{children}</group>
}

export type CityState = { hospital: boolean; school: boolean; factory: boolean; museum: boolean; level: number }

/** Only the first render after a building goes up should pay the "stay dynamic
 *  for 0.8s" draw-call cost; once it's had time to finish rising, later
 *  remounts (e.g. from `level` changing) render it plainly so StaticMerge can
 *  fold it back into the static batch. */
function useJustBuilt(built: boolean, seen: React.RefObject<Set<string>>, id: string) {
  const fresh = built && !seen.current.has(id)
  useEffect(() => {
    if (built) seen.current.add(id)
  }, [built])
  return fresh
}

export function TechCity({ state }: { state: CityState }) {
  const grassTex = useMemo(() => { const t = noiseTexture(PAL.grass, 18); t.repeat.set(40, 40); return t }, [])
  const on = state.level > 0
  const key = JSON.stringify(state)
  const seenBuilt = useRef<Set<string>>(new Set())
  const hospitalFresh = useJustBuilt(state.hospital, seenBuilt, 'hospital')
  const schoolFresh = useJustBuilt(state.school, seenBuilt, 'school')
  const factoryFresh = useJustBuilt(state.factory, seenBuilt, 'factory')
  const museumFresh = useJustBuilt(state.museum, seenBuilt, 'museum')
  return (
    <StaticMerge key={key}>
      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial map={grassTex} roughness={1} />
      </mesh>
      <Roads />
      <Roundabout />

      {/* inner ring: Mission-1 smart buildings (or construction plots) */}
      <Block x={-8} z={-8}>{state.hospital ? (hospitalFresh ? <RiseIn><SmartHospital p={[0, 0.18, 0.3]} active={on} /></RiseIn> : <SmartHospital p={[0, 0.18, 0.3]} active={on} />) : <ConstructionPlot p={[0, 0.18, 0]} w={9} d={8} />}</Block>
      <Block x={8} z={-8}>{state.school ? (schoolFresh ? <RiseIn><SmartSchool p={[0, 0.18, 0.3]} active={on} /></RiseIn> : <SmartSchool p={[0, 0.18, 0.3]} active={on} />) : <ConstructionPlot p={[0, 0.18, 0]} w={9} d={8} />}</Block>
      <Block x={-8} z={8}>{state.factory ? (factoryFresh ? <RiseIn><SmartFactory p={[0, 0.18, -0.2]} active={on} /></RiseIn> : <SmartFactory p={[0, 0.18, -0.2]} active={on} />) : <ConstructionPlot p={[0, 0.18, 0]} w={9} d={8} />}</Block>
      <Block x={8} z={8}>{state.museum ? (museumFresh ? <RiseIn><DigitalMuseum p={[0, 0.18, 0.3]} active={on} /></RiseIn> : <DigitalMuseum p={[0, 0.18, 0.3]} active={on} />) : <ConstructionPlot p={[0, 0.18, 0]} w={9} d={8} />}</Block>

      {/* mission centres */}
      <Block x={8} z={-24}><CityHall p={[0, 0.18, 0.6]} active={on} /></Block>
      <Block x={24} z={8}><InnovationCenter p={[0, 0.18, 0]} rotY={-Math.PI / 2} active={state.level >= 2} /></Block>
      <Block x={-24} z={8}><IntelCenter p={[0, 0.18, 0]} rotY={Math.PI / 2} active={state.level >= 3} /></Block>
      <Block x={-8} z={24}><FutureCenter p={[0, 0.18, 0]} rotY={Math.PI} active={state.level >= 4} /></Block>

      {/* plaza with cafe */}
      <Block x={-8} z={-24}>
        <CafeTable p={[-2.5, 0.18, 2]} /><CafeTable p={[0.5, 0.18, 2.5]} c={PAL.teal} /><CafeTable p={[3, 0.18, 1.6]} c={PAL.yellow} />
        <Shop p={[-2.6, 0.18, -2.6]} v={0} rotY={0} /><Shop p={[2.6, 0.18, -2.6]} v={2} />
        <Person p={[-1.4, 0.18, 1.2]} v={1} rotY={0.5} /><Person p={[1.6, 0.18, 3.5]} v={5} rotY={2.8} /><Person p={[4, 0.18, 3]} v={2} rotY={-1} />
      </Block>

      {/* neighbourhoods and parks on the outer ring */}
      {BLOCKS.flatMap(x => BLOCKS.map(z => ({ x, z }))).map(({ x, z }, i) => {
        const inner = Math.abs(x) === 8 && Math.abs(z) === 8
        const used = (x === 8 && z === -24) || (x === 24 && z === 8) || (x === -24 && z === 8) || (x === -8 && z === 24) || (x === -8 && z === -24)
        if (inner || used) return null
        const park = Math.abs(x) === 24 && Math.abs(z) === 24
        return <Block key={i} x={x} z={z} grass={park}>{park ? <Park seed={i} /> : <Neighbourhood seed={i} />}</Block>
      })}

      {/* street life */}
      <DrivingCar from={[-HALF, 0.02, -1]} to={[HALF, 0.02, -1]} c={PAL.sky} />
      <DrivingCar from={[HALF, 0.02, 15]} to={[-HALF, 0.02, 15]} c={PAL.coral} offset={20} speed={3.5} />
      <DrivingCar from={[1, 0.02, HALF]} to={[1, 0.02, -HALF]} c={PAL.yellow} offset={10} speed={3} />
      <DrivingCar from={[-17, 0.02, -HALF]} to={[-17, 0.02, HALF]} c={PAL.mint} offset={33} />
      <Car p={[14.8, 0.02, -20]} rotY={Math.PI / 2} c={PAL.pink} />
      <Car p={[-14.8, 0.02, 21]} rotY={-Math.PI / 2} c={PAL.lavender} />

      <ForestRing />
    </StaticMerge>
  )
}

/** Warm “golden hour” lighting rig. */
export function TownLights({ mobile = false }: { mobile?: boolean }) {
  return (
    <>
      <color attach="background" args={['#BFE6F2']} />
      <fog attach="fog" args={['#CFEAF2', 90, 170]} />
      <hemisphereLight args={['#E4F2FF', '#A88E6A', 0.55]} />
      <directionalLight
        color="#FFDDB0" intensity={3.4} position={[28, 38, 18]} castShadow
        shadow-mapSize={[mobile ? 1024 : 2048, mobile ? 1024 : 2048]}
        shadow-camera-left={-42} shadow-camera-right={42} shadow-camera-top={42} shadow-camera-bottom={-42}
        shadow-camera-near={1} shadow-camera-far={120} shadow-bias={-0.0004} shadow-normalBias={0.03}
      />
    </>
  )
}
