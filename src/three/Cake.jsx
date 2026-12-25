import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useCursor } from '@react-three/drei'
import * as THREE from 'three'
import { LilyHead, RoseHead } from './Flowers.jsx'
import { Flame } from './Flame.jsx'
import { mergeParts } from './mergeParts.js'
import PlushMaterial from './PlushMaterial.jsx'
import { SatinBow } from './SatinBow.jsx'
import { getDigit } from './digits.js'
import { getLeaf, getSepals } from './flowerGeometry.js'
import { getBump, getStrawberryTexture } from './textures.js'
import { getMaterial, plushMaterial, unitCylinder, unitSphere } from './shared.js'

const { damp } = THREE.MathUtils

const TOP_TIER_TOP = 1.92
const WHITE = '#fffafb'
const PINK = '#ffc3d5'
const CANDLE_COLORS = ['#ffffff', '#ffc2d1']

const PLATE_FLOWERS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2 + Math.PI / 14
  return {
    angle: a,
    position: [Math.cos(a) * 1.93, 0.2, Math.sin(a) * 1.93],
    rotation: [Math.sin(a) * 0.55, i * 1.3, -Math.cos(a) * 0.55],
    kind: i % 2 === 0 ? 'rose' : 'lily',
    color: ['#ffa6c1', '#fff6f8', '#ffc9da', '#ff92b4'][(i / 2) % 4],
    tint: i % 4 === 1 ? 'pink' : 'white',
  }
})

function ring(count, radius, y, offset = 0) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + offset
    return [Math.cos(a) * radius, y, Math.sin(a) * radius]
  })
}

// Cylinder with pillowy edges, like fondant.
function tierGeometry(radius, height, round) {
  const h = height / 2
  const pts = [new THREE.Vector2(0, -h)]
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * (Math.PI / 2)
    pts.push(new THREE.Vector2(radius - round + Math.cos(a) * round, -h + round + Math.sin(a) * round))
  }
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2)
    pts.push(new THREE.Vector2(radius - round + Math.cos(a) * round, h - round + Math.sin(a) * round))
  }
  pts.push(new THREE.Vector2(0, h))
  return new THREE.LatheGeometry(pts, 72)
}

// Piped rosette: a pointed swirl with ridges from a star nozzle.
function dollopGeometry() {
  const g = new THREE.CylinderGeometry(1, 1, 1, 48, 18, true)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 0.5
    const a = Math.atan2(pos.getZ(i), pos.getX(i))
    const r = Math.pow(1 - t, 0.62) * (0.86 + 0.14 * Math.sin(Math.min(1, t * 4) * Math.PI * 0.5)) * (1 + 0.13 * Math.cos(a * 7 + t * 4.5))
    const y = Math.pow(t, 1.15) * 1.25
    pos.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r)
  }
  g.computeVertexNormals()
  return g
}

function strawberryGeometry() {
  const pts = Array.from({ length: 21 }, (_, i) => {
    const t = i / 20
    return new THREE.Vector2(Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.8) * 0.82, (t - 0.45) * 2)
  })
  pts[0].x = pts[20].x = 0
  return new THREE.LatheGeometry(pts, 28)
}

// Many copies of one shape in a single draw call.
function Piping({ points, material, geometry, size }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    points.forEach((p, i) => {
      o.position.set(...p)
      o.rotation.y = i * 1.1
      o.scale.setScalar(size)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [points, size])
  return <instancedMesh ref={ref} args={[geometry, material, points.length]} raycast={() => null} />
}

const HITBOX = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
const _flame = new THREE.Vector3()

// One invisible zone over all candles; a click blows out the lit flame closest to the pointer ray,
// so candles standing in front of each other never steal or block clicks.
function BlowZone({ lit, anchors, onBlow }) {
  const [hovered, setHovered] = useState(false)
  const anyLit = lit.some(Boolean)
  useCursor(hovered && anyLit)

  const blowNearest = (e) => {
    let best = -1
    let bestDist = Infinity
    lit.forEach((on, i) => {
      const anchor = anchors.current[i]
      if (!on || !anchor) return
      const d = e.ray.distanceSqToPoint(anchor.getWorldPosition(_flame))
      if (d < bestDist) {
        bestDist = d
        best = i
      }
    })
    if (best < 0) return
    e.stopPropagation()
    onBlow(best)
  }

  return (
    <mesh
      material={HITBOX}
      position={[0, TOP_TIER_TOP + 0.75, 0]}
      onClick={blowNearest}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <cylinderGeometry args={[1.2, 1.2, 1.5, 24]} />
    </mesh>
  )
}

const candleGeometries = new Map()
function getCandle(color) {
  if (!candleGeometries.has(color)) {
    candleGeometries.set(
      color,
      mergeParts([
        { geometry: unitCylinder, color, position: [0, 0.27, 0], scale: [0.05, 0.54, 0.05] },
        ...[0.12, 0.27, 0.42].map((y) => ({ geometry: unitCylinder, color: '#ff8fab', position: [0, y, 0], scale: [0.052, 0.035, 0.052] })),
        { geometry: unitCylinder, color: '#8a5a68', position: [0, 0.575, 0], scale: [0.008, 0.05, 0.008] },
      ]),
    )
  }
  return candleGeometries.get(color)
}

function Candle({ position, lit, color, anchorRef }) {
  return (
    <group position={position}>
      <group ref={anchorRef} position={[0, 0.7, 0]} />
      <mesh geometry={getCandle(color)} material={getMaterial('#ffffff', { roughness: 0.45, clearcoat: 0.3, vertexColors: true })} />
      <Flame lit={lit} position={[0, 0.6, 0]} scale={0.85} />
    </group>
  )
}

function NumberCandle({ char, position, lit, anchorRef }) {
  const digit = getDigit(char)
  const wax = getMaterial('#ff8fab', { roughness: 0.3, metalness: 0.15, clearcoat: 0.8, clearcoatRoughness: 0.15 })
  const wick = getMaterial('#8a5a68')
  return (
    <group position={position}>
      <group position={[0, digit.radius, 0]}>
        <group ref={anchorRef} position={[digit.wick.x, digit.wick.y + 0.17, 0]} />
        {digit.tubes.map((g, i) => (
          <mesh key={i} geometry={g} material={wax} />
        ))}
        {digit.caps.map((p, i) => (
          <mesh key={i} geometry={unitSphere} material={wax} position={p} scale={digit.radius} />
        ))}
        <mesh geometry={unitCylinder} material={wick} position={[digit.wick.x, digit.wick.y + 0.025, 0]} scale={[0.008, 0.05, 0.008]} />
        <Flame lit={lit} position={[digit.wick.x, digit.wick.y + 0.05, 0]} />
      </group>
    </group>
  )
}

function CandleGlow({ ratio }) {
  const light = useRef()
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const target = ratio * (3 + Math.sin(t * 17) * 0.25 + Math.sin(t * 29) * 0.15)
    light.current.intensity = damp(light.current.intensity, target, 6, delta)
  })
  return <pointLight ref={light} position={[0, TOP_TIER_TOP + 1.1, 0.3]} color="#ffb35c" distance={6} decay={2} />
}

const DRIP_LENGTH = 0.25

function getDrips() {
  const drop = new THREE.CapsuleGeometry(0.07, DRIP_LENGTH, 6, 12)
  return mergeParts(
    Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2
      const len = 0.12 + ((i * 37) % 10) / 30
      return { geometry: drop, position: [Math.cos(a) * 1.1, TOP_TIER_TOP - len / 2 - 0.02, Math.sin(a) * 1.1], scale: [1, len / DRIP_LENGTH, 1] }
    }),
  )
}

const plateLeaves = () =>
  mergeParts(
    PLATE_FLOWERS.map((f) => ({
      geometry: getLeaf(),
      inside: [{ position: [Math.cos(f.angle + 0.2) * 1.9, 0.15, Math.sin(f.angle + 0.2) * 1.9], rotation: [0, Math.PI / 2 - f.angle, 0] }],
      rotation: [1.2, 0, 0],
      scale: [0.17, 0.42, 0.42],
    })),
  )

// Six strawberries, each on its own dollop of cream.
function getBerries(dollop) {
  const spots = ring(6, 0.97, TOP_TIER_TOP + 0.11, Math.PI / 6)
  const lean = (p, i) => [{ position: p }, { position: [0, 0.1, 0], rotation: [Math.sin(i * 2.1) * 0.25, i, Math.cos(i * 1.7) * 0.25] }]
  const fruit = strawberryGeometry()
  return {
    cream: mergeParts(spots.map((p) => ({ geometry: dollop, inside: [{ position: p }], position: [0, -0.09, 0], scale: [0.17, 0.12, 0.17] }))),
    fruit: mergeParts(spots.map((p, i) => ({ geometry: fruit, inside: lean(p, i), rotation: [Math.PI, 0, 0], scale: 0.125 })), { uv: true }),
    leaves: mergeParts(spots.map((p, i) => ({ geometry: getSepals(), inside: lean(p, i), position: [0, 0.15, 0], scale: 0.55 }))),
  }
}

export default function Cake({ digits, lit, onBlow, ...props }) {
  const shared = useMemo(() => {
    const dollop = dollopGeometry()
    return {
      icing: getMaterial(WHITE, { roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.4, sheenColor: '#ffffff' }),
      pearl: getMaterial('#fff3f7', { roughness: 0.35, sheen: 1, sheenColor: '#ffd3e1', clearcoat: 0.5, clearcoatRoughness: 0.3 }),
      cream: getMaterial('#ffd0de', { roughness: 0.5, sheen: 0.5, sheenColor: '#ffffff' }),
      berry: plushMaterial({ map: getStrawberryTexture(), roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
      green: getMaterial('#7dab6c', { side: THREE.DoubleSide, roughness: 0.6 }),
      dollop,
      berries: getBerries(dollop),
      leaves: plateLeaves(),
      drips: getDrips(),
      plate: tierGeometry(2.18, 0.16, 0.08),
      bottomTier: tierGeometry(1.6, 1, 0.16),
      topTier: tierGeometry(1.1, 0.8, 0.14),
      cap: tierGeometry(1.14, 0.12, 0.06),
    }
  }, [])
  const pearls = useMemo(() => ring(28, 1.62, 0.22), [])
  const bottomPiping = useMemo(() => ring(30, 1.4, 1.1), [])
  const foot = useMemo(() => ring(26, 1.14, 1.1, 0.1), [])
  const smallCount = lit.length - digits.length
  const smallCandles = useMemo(() => ring(smallCount, 0.8, TOP_TIER_TOP, 0), [smallCount])
  const litRatio = lit.filter(Boolean).length / lit.length
  const anchors = useRef([])

  return (
    <group {...props}>
      <CandleGlow ratio={litRatio} />

      <mesh position={[0, 0.06, 0]}>
        <primitive object={shared.plate} attach="geometry" />
        <PlushMaterial color="#fff4f8" roughness={0.6} sheen={0.6} sheenColor="#ffffff" />
      </mesh>

      <mesh position={[0, 0.62, 0]}>
        <primitive object={shared.bottomTier} attach="geometry" />
        <PlushMaterial color={WHITE} bumpMap={getBump('cream')} bumpScale={2.2} roughness={0.55} sheen={0.5} sheenColor="#ffe3ea" />
      </mesh>
      <Piping points={bottomPiping} geometry={shared.dollop} material={shared.cream} size={0.155} />
      <Piping points={foot} geometry={shared.dollop} material={shared.icing} size={0.1} />
      <Piping points={pearls} geometry={unitSphere} material={shared.pearl} size={0.09} />

      <mesh position={[0, 1.52, 0]}>
        <primitive object={shared.topTier} attach="geometry" />
        <PlushMaterial color={PINK} bumpMap={getBump('cream')} bumpScale={2.2} roughness={0.55} sheen={0.5} sheenColor="#ffffff" />
      </mesh>
      <mesh position={[0, TOP_TIER_TOP - 0.02, 0]} geometry={shared.cap} material={shared.icing} />
      <mesh geometry={shared.drips} material={shared.icing} />
      <mesh geometry={shared.berries.cream} material={shared.icing} />
      <mesh geometry={shared.berries.fruit} material={shared.berry} />
      <mesh geometry={shared.berries.leaves} material={shared.green} />

      <SatinBow position={[0, 1.2, 1.68]} rotation={[-0.08, 0, 0]} scale={0.72} />

      <mesh geometry={shared.leaves} material={shared.green} />
      {PLATE_FLOWERS.map((f, i) =>
        f.kind === 'rose' ? (
          <RoseHead key={i} color={f.color} position={f.position} rotation={f.rotation} scale={0.75} />
        ) : (
          <LilyHead key={i} tint={f.tint} position={f.position} rotation={f.rotation} scale={0.6} />
        ),
      )}

      {Array.from(digits).map((char, i) => (
        <NumberCandle
          key={`d${i}`}
          char={char}
          position={[(i - (digits.length - 1) / 2) * 0.6, TOP_TIER_TOP + 0.04, -0.12]}
          lit={lit[i]}
          anchorRef={(el) => (anchors.current[i] = el)}
        />
      ))}
      {smallCandles.map((p, i) => {
        const index = digits.length + i
        return (
          <Candle
            key={`c${i}`}
            position={p}
            lit={lit[index]}
            color={CANDLE_COLORS[i % CANDLE_COLORS.length]}
            anchorRef={(el) => (anchors.current[index] = el)}
          />
        )
      })}
      <BlowZone lit={lit} anchors={anchors} onBlow={onBlow} />
    </group>
  )
}
