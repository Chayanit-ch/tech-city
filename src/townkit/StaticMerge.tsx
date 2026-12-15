// Merges every static mesh inside it into one mesh per material (thousands of draw calls -> a few dozen).
// Anything animated must be inside a group with userData={{ dynamic: true }} so it is left alone.
// Remount (change `key`) when the city state changes, e.g. <StaticMerge key={stateKey}>.
import { useEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function isDynamic(o: THREE.Object3D, root: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p && p !== root; p = p.parent) if (p.userData?.dynamic) return true
  return false
}

export function StaticMerge({ children }: { children: ReactNode }) {
  const src = useRef<THREE.Group>(null)
  const out = useRef<THREE.Group>(null)
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const root = src.current, target = out.current
      if (!root || !target) return
      root.updateWorldMatrix(true, true)
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
      const buckets = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[]; cast: boolean }>()
      root.traverse(o => {
        const m = o as THREE.Mesh
        if (!m.isMesh || Array.isArray(m.material) || isDynamic(m, root)) return
        const g = m.geometry as THREE.BufferGeometry & { isInstancedBufferGeometry?: boolean }
        if (g.isInstancedBufferGeometry || !(m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) return
        let geo = g.index ? g.toNonIndexed() : g.clone()
        // keep only the attributes every geometry has
        Object.keys(geo.attributes).forEach(k => { if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k) })
        if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2))
        if (!geo.attributes.normal) geo.computeVertexNormals()
        geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))
        geo.clearGroups()
        const b = buckets.get(m.material) ?? { geos: [], meshes: [], cast: false }
        b.geos.push(geo); b.meshes.push(m); b.cast ||= m.castShadow
        buckets.set(m.material, b)
      })
      buckets.forEach((b, material) => {
        const merged = mergeGeometries(b.geos, false)
        b.geos.forEach(g => g.dispose())
        if (!merged) return
        const mesh = new THREE.Mesh(merged, material)
        mesh.castShadow = b.cast; mesh.receiveShadow = true
        target.add(mesh)
        b.meshes.forEach(m => { m.visible = false })
      })
    })
    return () => {
      cancelAnimationFrame(raf)
      out.current?.children.slice().forEach(c => { (c as THREE.Mesh).geometry.dispose(); out.current!.remove(c) })
    }
  }, [])
  return (
    <>
      <group ref={src}>{children}</group>
      <group ref={out} />
    </>
  )
}
