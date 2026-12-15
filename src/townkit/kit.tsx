// TownKit — shared palette, materials and building-block helpers
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import { useMemo, type ReactNode } from 'react'

export const PAL = {
  cream: '#F6E9D3', peach: '#F7B994', salmon: '#EE8E7B', coral: '#E66F5C',
  mint: '#A6E0C8', teal: '#4FB3A9', sky: '#93CBEA', blue: '#5B8DEF',
  lavender: '#BBA9EC', yellow: '#F6C964', orange: '#F29B4B', pink: '#F4A6C0',
  white: '#FFFDF8', offwhite: '#EFEAE2',
  roofSlate: '#56607A', roofTerracotta: '#C8644B', roofTeal: '#2E8C86', roofNavy: '#3B4766',
  glass: '#A9DDF3', glassDark: '#6FB4D8', wood: '#8B5E3C', woodLight: '#C08A5B',
  asphalt: '#555A69', line: '#F4D77B', curb: '#E8E1D4', sidewalk: '#DCCDB6',
  paving: '#D2B48F', grass: '#93C86B', grassDark: '#78B356', dirt: '#C9A27A',
  water: '#5CC6DA', gold: '#E6B54A', red: '#E2574C', metal: '#B9C0CC', dark: '#2E3445',
}

const cache = new Map<string, THREE.MeshStandardMaterial>()
/** Shared material per color/options — reuse instead of creating new ones. */
export function mat(color: string, opts: { emissive?: string; ei?: number; rough?: number; metal?: number; flat?: boolean; opacity?: number } = {}) {
  const key = JSON.stringify([color, opts])
  let m = cache.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color, roughness: opts.rough ?? 0.82, metalness: opts.metal ?? 0,
      flatShading: opts.flat ?? false,
      emissive: opts.emissive ?? '#000000', emissiveIntensity: opts.ei ?? 0,
      transparent: opts.opacity !== undefined, opacity: opts.opacity ?? 1,
    })
    cache.set(key, m)
  }
  return m
}

type V3 = [number, number, number]

/** Box whose position is its BOTTOM-centre (easier to stack). r>0 = rounded edges. */
export function B({ p = [0, 0, 0], s, c, r = 0, m, rot, shadow = true }: { p?: V3; s: V3; c?: string; r?: number; m?: THREE.Material; rot?: V3; shadow?: boolean }) {
  const material = m ?? mat(c ?? '#fff')
  const pos: V3 = [p[0], p[1] + s[1] / 2, p[2]]
  if (r > 0) {
    return <RoundedBox args={s} radius={Math.min(r, ...s.map(v => v / 2 - 0.001))} smoothness={3} position={pos} rotation={rot} material={material} castShadow={shadow} receiveShadow />
  }
  return (
    <mesh position={pos} rotation={rot} material={material} castShadow={shadow} receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  )
}

export function Cyl({ p = [0, 0, 0], r, h, c, seg = 20, rTop, m, rot }: { p?: V3; r: number; h: number; c?: string; seg?: number; rTop?: number; m?: THREE.Material; rot?: V3 }) {
  return (
    <mesh position={[p[0], p[1] + h / 2, p[2]]} rotation={rot} material={m ?? mat(c ?? '#fff')} castShadow receiveShadow>
      <cylinderGeometry args={[rTop ?? r, r, h, seg]} />
    </mesh>
  )
}

/** Gable roof (triangular prism). Ridge runs along X. p = bottom centre. */
export function Gable({ p = [0, 0, 0], w, d, h, c, overhang = 0.25 }: { p?: V3; w: number; d: number; h: number; c: string; overhang?: number }) {
  const geo = useMemo(() => {
    const shape = new THREE.Shape()
    const hd = d / 2 + overhang
    shape.moveTo(-hd, 0); shape.lineTo(hd, 0); shape.lineTo(0, h); shape.lineTo(-hd, 0)
    const g = new THREE.ExtrudeGeometry(shape, { depth: w + overhang * 2, bevelEnabled: false })
    g.translate(0, 0, -(w + overhang * 2) / 2)
    g.rotateY(Math.PI / 2)
    g.computeVertexNormals()
    return g
  }, [w, d, h, overhang])
  return <mesh geometry={geo} position={p} material={mat(c)} castShadow receiveShadow />
}

/** Windows on all four faces of a box (w x d), several floors. */
export function Windows({ w, d, floors, floorH, y0 = 0.5, cols, colsSide, ww = 0.7, wh = 0.8, frame = PAL.white, glass = '#6FA9CF', lit = false }: {
  w: number; d: number; floors: number; floorH: number; y0?: number; cols: number; colsSide?: number; ww?: number; wh?: number; frame?: string; glass?: string; lit?: boolean
}) {
  const g = mat(glass, lit ? { emissive: '#BFEFFF', ei: 0.3, rough: 0.2 } : { rough: 0.2, metal: 0.25 })
  const f = mat(frame)
  const items: ReactNode[] = []
  const sides: { n: number; len: number; place: (t: number, y: number) => { p: V3; rot: V3 } }[] = [
    { n: cols, len: w, place: (t, y) => ({ p: [t, y, d / 2 + 0.03], rot: [0, 0, 0] }) },
    { n: cols, len: w, place: (t, y) => ({ p: [-t, y, -d / 2 - 0.03], rot: [0, Math.PI, 0] }) },
    { n: colsSide ?? cols, len: d, place: (t, y) => ({ p: [w / 2 + 0.03, y, t], rot: [0, Math.PI / 2, 0] }) },
    { n: colsSide ?? cols, len: d, place: (t, y) => ({ p: [-w / 2 - 0.03, y, t], rot: [0, -Math.PI / 2, 0] }) },
  ]
  sides.forEach((s, si) => {
    for (let fl = 0; fl < floors; fl++) {
      for (let i = 0; i < s.n; i++) {
        const t = -s.len / 2 + (s.len / s.n) * (i + 0.5)
        const y = y0 + fl * floorH + wh / 2
        const { p, rot } = s.place(t, y)
        items.push(
          <group key={`${si}-${fl}-${i}`} position={p} rotation={rot}>
            <mesh material={f}><boxGeometry args={[ww + 0.16, wh + 0.16, 0.05]} /></mesh>
            <mesh material={g} position={[0, 0, 0.03]}><boxGeometry args={[ww, wh, 0.04]} /></mesh>
          </group>,
        )
      }
    }
  })
  return <>{items}</>
}

/** Striped shop awning on the +Z face. */
export function Awning({ p, w, c1, c2 = PAL.white, stripes = 6 }: { p: V3; w: number; c1: string; c2?: string; stripes?: number }) {
  const sw = w / stripes
  return (
    <group position={p} rotation={[0.45, 0, 0]}>
      {Array.from({ length: stripes }).map((_, i) => (
        <mesh key={i} position={[-w / 2 + sw * (i + 0.5), 0, 0.55]} material={mat(i % 2 ? c2 : c1)} castShadow>
          <boxGeometry args={[sw, 0.06, 1.1]} />
        </mesh>
      ))}
    </group>
  )
}

export function Door({ p, w = 0.9, h = 1.5, c = PAL.wood, rotY = 0 }: { p: V3; w?: number; h?: number; c?: string; rotY?: number }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 0, 0]} s={[w + 0.2, h + 0.1, 0.08]} c={PAL.white} />
      <B p={[0, 0, 0.04]} s={[w, h, 0.06]} c={c} />
    </group>
  )
}
