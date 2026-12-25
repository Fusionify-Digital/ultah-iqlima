import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LITE } from '../device.js'

const cache = new Map()

function memo(key, create) {
  if (!cache.has(key)) cache.set(key, create())
  return cache.get(key)
}

const GOLDEN_ANGLE = 2.39996
const mix = THREE.MathUtils.lerp
const clamp01 = (x) => Math.min(1, Math.max(0, x))

// Unit-sized petal (1 x 1) whose base sits at the origin and faces +z.
// `cup` curls the side edges inward, `curl` bends the tip outward, `ruffle` waves the rim.
function bentPetal({ profile, cup, curl, ruffle = 0, seed = 0, power = 2, columns = LITE ? 6 : 10, rows = LITE ? 8 : 12 }) {
  const g = new THREE.PlaneGeometry(1, 1, columns, rows)
  g.translate(0, 0.5, 0)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i)
    const u = pos.getX(i) * 2
    const wave = ruffle * u * u * Math.sin(t * 19 + seed + (u > 0 ? 1.7 : 0)) * Math.sin(Math.PI * t)
    const rib = -0.035 * Math.exp(-u * u * 40) * (1 - t)
    pos.setXYZ(i, u * 0.5 * profile(t), t, -cup * u * u * 0.5 + curl * Math.pow(t, power) + wave + rib)
  }
  g.computeVertexNormals()
  return g
}

const ROSE_SHAPES = {
  inner: { cup: 0.55, curl: -0.08 },
  mid: { cup: 0.45, curl: 0.15 },
  outer: { cup: 0.3, curl: 0.42 },
}

// Single loose petal, for petals drifting through the air.
export function getRosePetal(kind) {
  return memo(`rose-${kind}`, () =>
    bentPetal({ ...ROSE_SHAPES[kind], profile: (t) => 0.35 + 0.65 * Math.sin(t * Math.PI * 0.75) }),
  )
}

const ROSE_PETALS = 27

// One petal wrapped around the flower's axis. f = 0 is the tight heart, f = 1 the open outer row.
function roseWrap(f, angle, seed) {
  const N = LITE ? 8 : 14
  const g = new THREE.PlaneGeometry(1, 1, N, N)
  const pos = g.attributes.position
  const colors = new Float32Array(pos.count * 3)
  const open = Math.pow(f, 1.35)
  const reach = mix(1.35, 0.78, Math.sqrt(f))
  const height = mix(0.3, 0.29, f)
  const shade = new THREE.Color()
  const deep = new THREE.Color('#f5a3b8')
  const light = new THREE.Color('#ffffff')

  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2
    const v = pos.getY(i) + 0.5
    const t = v * (1 - 0.46 * Math.pow(Math.abs(u), 3))
    const width = 0.5 + 0.5 * Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.5)
    const lip = clamp01((t - 0.68) / 0.32)
    const wave = Math.sin(u * 3.2 + seed) * 0.012 * t * t * (0.3 + open)
    let r = 0.018 + f * 0.05 + t * (0.03 + 0.25 * open) + Math.sin(Math.PI * Math.min(1, t * 1.1)) * 0.075 * f
    r += u * mix(0.012, 0.02, f) + lip * lip * 0.085 * (0.12 + open) + wave
    const y = height * t - open * 0.16 * t * t - lip * lip * 0.075 * (0.15 + open) - f * 0.07 + wave
    const a = angle + u * reach * width
    pos.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r)

    // Deep in the folds, pale at the rim, the way light passes through real petals.
    shade.copy(deep).lerp(light, clamp01(0.12 + 0.72 * t * t + 0.28 * f + lip * 0.15))
    shade.toArray(colors, i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

export function getRose() {
  return memo('rose', () =>
    mergeGeometries(
      Array.from({ length: ROSE_PETALS }, (_, i) => roseWrap(i / (ROSE_PETALS - 1), i * GOLDEN_ANGLE, i * 1.7)),
    ),
  )
}

const place = (geometry, { rotation = 0, tilt = 0, position = [0, 0, 0], scale = [1, 1, 1] }) => {
  const inner = new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)),
    new THREE.Vector3(...scale),
  )
  return geometry.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(rotation).multiply(inner))
}

export function getSepals() {
  return memo('sepals', () =>
    mergeGeometries(
      Array.from({ length: 5 }, (_, i) =>
        place(getLeaf(), { rotation: (i / 5) * Math.PI * 2, tilt: 1.9, position: [0, -0.06, 0.03], scale: [0.09, 0.2, 0.2] }),
      ),
    ),
  )
}

export function getLily() {
  return memo('lily', () =>
    mergeGeometries(
      Array.from({ length: 6 }, (_, i) => {
        const outer = i % 2 === 0
        const petal = bentPetal({
          cup: 0.26,
          curl: 0.5,
          power: 2.6,
          ruffle: 0.075,
          seed: i * 2.1,
          columns: LITE ? 6 : 12,
          rows: LITE ? 10 : 18,
          profile: (t) => Math.pow(Math.sin(Math.PI * (0.07 + 0.92 * t)), 0.75),
        })
        return place(petal, {
          rotation: (i / 6) * Math.PI * 2,
          tilt: outer ? 0.78 : 0.64,
          position: [0, 0, 0.02],
          scale: outer ? [0.19, 0.55, 0.55] : [0.25, 0.52, 0.52],
        })
      }),
    ),
  )
}

export function getLeaf() {
  return memo('leaf', () =>
    bentPetal({
      cup: 0.35,
      curl: 0.3,
      ruffle: 0.03,
      profile: (t) => Math.pow(Math.sin(Math.PI * (0.04 + 0.95 * t)), 0.85),
    }),
  )
}
