import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LITE, LOW_POWER, unitSphere } from './shared.js'
import { getPuffTexture, random } from './textures.js'

const NO_CAST = { cast: false }

// A ball of cotton: round lumps pressed into a sphere.
function cottonGeometry() {
  let g = new THREE.IcosahedronGeometry(1, LITE ? 5 : LOW_POWER ? 9 : 14)
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  g = mergeVertices(g, 1e-4)
  const rand = random(41)
  const lumps = Array.from({ length: 34 }, () => {
    const v = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize()
    return { v, size: 0.4 + rand() * 0.3, lift: 0.1 + rand() * 0.12 }
  })
  const p = new THREE.Vector3()
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).normalize()
    let h = 0
    for (const l of lumps) {
      const d = p.distanceTo(l.v) / l.size
      if (d < 1) h = Math.max(h, Math.sqrt(1 - d * d) * l.lift)
    }
    p.multiplyScalar(0.88 + h)
    pos.setXYZ(i, p.x, p.y, p.z)
  }
  g.computeVertexNormals()
  return g
}

let shared = null
function getCotton() {
  shared ??= {
    geometry: cottonGeometry(),
    material: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffd9e5', emissiveIntensity: 0.16 }),
    mist: new THREE.SpriteMaterial({ map: getPuffTexture(), color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false }),
  }
  return shared
}

// A plump cotton cloud for everything to sit on. Its flat top is at y = 0.
export default function CloudFloor({ radius = 3, depth = 2, ...props }) {
  const ref = useRef()
  const { geometry, material, mist } = getCotton()
  const { puffs, wisps } = useMemo(() => {
    const rand = random(19)
    const ringOf = (count, spread, size, drop) =>
      Array.from({ length: count }, (_, i) => {
        const a = ((i + rand() * 0.6) / count) * Math.PI * 2
        const s = size * (0.75 + rand() * 0.5)
        const k = spread * (0.94 + rand() * 0.12)
        return { position: [Math.cos(a) * radius * k, -s * drop, Math.sin(a) * depth * k], scale: [s * 1.3, s, s * 1.15], turn: rand() * 6 }
      })
    return {
      puffs: [...ringOf(17, 1, 0.52, 0.85), ...ringOf(24, 1.1, 0.34, 0.75), ...ringOf(15, 0.86, 0.5, 1.45)],
      wisps: ringOf(16, 1.16, 1.0, 0.6),
    }
  }, [radius, depth])

  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    puffs.forEach((p, i) => {
      o.position.set(...p.position)
      o.rotation.set(p.turn, p.turn * 2, 0)
      o.scale.setScalar(p.scale[1] * 1.12)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [puffs])

  return (
    <group {...props}>
      <mesh geometry={unitSphere} material={material} position={[0, -0.42, 0]} scale={[radius * 1.12, 0.42, depth * 1.15]} userData={NO_CAST} raycast={() => null} />
      <instancedMesh ref={ref} args={[geometry, material, puffs.length]} userData={NO_CAST} raycast={() => null} />
      {wisps.map((p, i) => (
        <sprite key={i} material={mist} position={p.position} scale={[p.scale[0] * 1.5, p.scale[1] * 1.2, 1]} raycast={() => null} />
      ))}
    </group>
  )
}
