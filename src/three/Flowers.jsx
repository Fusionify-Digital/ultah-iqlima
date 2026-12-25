import { useMemo } from 'react'
import * as THREE from 'three'
import { getLeaf, getLily, getRose, getSepals } from './flowerGeometry.js'
import { mergeParts } from './mergeParts.js'
import { SatinBow } from './SatinBow.jsx'
import { getMaterial, plushMaterial, unitCylinder, unitSphere } from './shared.js'
import { getLilyTexture } from './textures.js'

const DOUBLE = { side: THREE.DoubleSide }
const GREEN = '#7dab6c'

// Small still pieces, baked once and shared by every flower.
const baked = new Map()
function bake(key, parts) {
  if (!baked.has(key)) baked.set(key, mergeParts(parts()))
  return baked.get(key)
}

const roseGreens = () => [{ geometry: getSepals() }, { geometry: unitSphere, position: [0, -0.09, 0], scale: 0.06 }]

const lilyHeart = () => [
  ...Array.from({ length: 6 }, (_, i) => {
    const inside = [{ rotation: [0, (i / 6) * Math.PI * 2 + Math.PI / 6, 0] }, { rotation: [0.34 + (i % 3) * 0.05, 0, 0] }]
    return [
      { geometry: unitCylinder, color: '#e3edb4', inside, position: [0, 0.16, 0], scale: [0.005, 0.32, 0.005] },
      { geometry: unitSphere, color: '#b5602c', inside, position: [0, 0.32, 0], rotation: [0, i, 0.2], scale: [0.036, 0.012, 0.012] },
    ]
  }).flat(),
  { geometry: unitCylinder, color: '#cfe08f', position: [0, 0.19, 0], scale: [0.008, 0.38, 0.008] },
  { geometry: unitSphere, color: '#cfe08f', position: [0, 0.38, 0], scale: [0.022, 0.014, 0.022] },
  { geometry: unitSphere, color: GREEN, position: [0, -0.02, 0], scale: [0.045, 0.06, 0.045] },
]

export function RoseHead({ color = '#ff7096', ...props }) {
  const petal = getMaterial(color, { ...DOUBLE, roughness: 0.62, vertexColors: true, sheen: 0.7, sheenColor: '#ffffff', sheenRoughness: 0.4 })
  const green = getMaterial(GREEN, { ...DOUBLE, roughness: 0.6 })
  return (
    <group {...props}>
      <mesh geometry={getRose()} material={petal} />
      <mesh geometry={bake('rose', roseGreens)} material={green} />
    </group>
  )
}

const lilyMaterials = new Map()
function getLilyMaterial(tint) {
  if (!lilyMaterials.has(tint)) {
    const material = plushMaterial({ ...DOUBLE, map: getLilyTexture(tint), roughness: 0.5, sheen: 0.6, sheenColor: '#ffffff', sheenRoughness: 0.4 })
    lilyMaterials.set(tint, material)
  }
  return lilyMaterials.get(tint)
}

export function LilyHead({ tint = 'pink', ...props }) {
  return (
    <group {...props}>
      <mesh geometry={getLily()} material={getLilyMaterial(tint)} />
      <mesh geometry={bake('lily', lilyHeart)} material={getMaterial('#ffffff', { roughness: 0.6, vertexColors: true })} />
    </group>
  )
}

const POSY_LEAVES = [0.4, 1.5, 2.7, 3.6, 4.6, 5.6]
const BREATH = Array.from({ length: 16 }, (_, i) => {
  const a = i * 2.4
  const r = 0.24 + (i % 4) * 0.09
  return [Math.cos(a) * r, 0.2 + ((i * 5) % 7) * 0.035, Math.sin(a) * r]
})

const posyLeaves = () =>
  POSY_LEAVES.map((a) => ({ geometry: getLeaf(), inside: [{ rotation: [0, a, 0] }], position: [0, 0, 0.12], rotation: [1.15, 0, 0], scale: [0.17, 0.46, 0.46] }))
const posyBreath = () => BREATH.map((position, i) => ({ geometry: unitSphere, position, scale: 0.022 + (i % 3) * 0.006 }))

// A little cluster of roses and a lily, for dressing the scenery.
export function Posy({ mirror = false, ...props }) {
  const leaf = getMaterial(GREEN, { ...DOUBLE, roughness: 0.55 })
  const breath = getMaterial('#ffffff', { roughness: 0.8 })
  const m = mirror ? -1 : 1
  return (
    <group {...props}>
      <RoseHead color="#ff9dba" position={[-0.2 * m, 0.1, 0.16]} rotation={[0.5, 0, 0.35 * m]} scale={0.82} />
      <RoseHead color="#fff4f6" position={[0.24 * m, 0.08, 0.14]} rotation={[0.55, 1, -0.4 * m]} scale={0.7} />
      <LilyHead tint="pink" position={[0.02 * m, 0.16, -0.16]} rotation={[0.35, 0.3, 0.1 * m]} scale={0.82} />
      <mesh geometry={bake('posy-leaves', posyLeaves)} material={leaf} />
      <mesh geometry={bake('posy-breath', posyBreath)} material={breath} />
    </group>
  )
}

const UP = new THREE.Vector3(0, 1, 0)

const BOUQUET = [
  { type: 'rose', color: '#ff8dae', head: [0, 1.24, 0.04] },
  { type: 'lily', tint: 'pink', head: [-0.42, 1.08, 0.02] },
  { type: 'lily', tint: 'white', head: [0.44, 1.06, -0.04] },
  { type: 'rose', color: '#fff4f6', head: [-0.2, 1.06, 0.34] },
  { type: 'rose', color: '#ff7ba1', head: [0.2, 1.04, 0.36] },
  { type: 'rose', color: '#ffc4d5', head: [0.06, 1.12, -0.34] },
  { type: 'lily', tint: 'white', head: [-0.3, 1.02, -0.34] },
  { type: 'rose', color: '#ffb0c8', head: [0.46, 0.9, 0.24] },
  { type: 'rose', color: '#ffb0c8', head: [-0.46, 0.88, 0.28] },
  { type: 'rose', color: '#fff4f6', head: [0.0, 0.9, 0.52] },
]

const bouquetLeaves = () =>
  [0, 1, 2, 3, 4, 5].map((i) => ({
    geometry: getLeaf(),
    inside: [{ rotation: [0, (i / 6) * Math.PI * 2 + 0.3, 0] }],
    position: [0, 0.72, 0.18],
    rotation: [0.75, 0, 0],
    scale: [0.16, 0.42, 0.42],
  }))

export function Bouquet(props) {
  const stems = useMemo(
    () =>
      BOUQUET.map((f) => {
        const end = new THREE.Vector3(...f.head)
        const dir = end.clone().normalize()
        return {
          ...f,
          length: end.length(),
          mid: end.clone().multiplyScalar(0.5),
          tail: dir.clone().multiplyScalar(-0.14),
          quaternion: new THREE.Quaternion().setFromUnitVectors(UP, dir),
        }
      }),
    [],
  )
  const stem = getMaterial(GREEN, { roughness: 0.6 })
  const leaf = getMaterial('#8ab878', { side: THREE.DoubleSide, roughness: 0.55 })
  const paper = getMaterial('#ffffff', { side: THREE.DoubleSide, roughness: 0.7, sheen: 0.5, sheenColor: '#ffe3ea', bump: 'grain', bumpScale: 0.15 })
  const ribbon = getMaterial('#ff7096', { roughness: 0.3, sheen: 1, sheenColor: '#ffffff', sheenRoughness: 0.3 })

  return (
    <group {...props}>
      {stems.map((s, i) => (
        <group key={i}>
          <mesh geometry={unitCylinder} material={stem} position={s.mid} quaternion={s.quaternion} scale={[0.018, s.length, 0.018]} />
          <mesh geometry={unitCylinder} material={stem} position={s.tail} quaternion={s.quaternion} scale={[0.018, 0.3, 0.018]} />
          <group position={s.head} quaternion={s.quaternion}>
            {s.type === 'rose' ? <RoseHead color={s.color} scale={0.8} /> : <LilyHead tint={s.tint} scale={0.8} />}
          </group>
        </group>
      ))}
      <mesh geometry={bake('bouquet-leaves', bouquetLeaves)} material={leaf} />
      <mesh position={[0, 0.42, 0]} material={paper}>
        <cylinderGeometry args={[0.6, 0.1, 0.86, 40, 1, true]} />
      </mesh>
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={ribbon}>
        <torusGeometry args={[0.18, 0.03, 12, 32]} />
      </mesh>
      <SatinBow color="#ffa3c0" knot="#ff8fb0" position={[0, 0.22, 0.24]} scale={0.32} />
    </group>
  )
}
