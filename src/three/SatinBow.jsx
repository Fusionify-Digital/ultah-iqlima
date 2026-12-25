import * as THREE from 'three'
import { LITE, getMaterial, unitSphere } from './shared.js'

// Sweeps a soft, slightly pillowed ribbon along a curve. `widthAt` and `across` shape it.
function ribbon(points, widthAt, across, bulgeAxis, bulge = 0) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
  const U = LITE ? 6 : 10
  const T = LITE ? 24 : 48
  const g = new THREE.PlaneGeometry(1, 1, U, T)
  const pos = g.attributes.position
  const p = new THREE.Vector3()
  for (let j = 0; j <= T; j++) {
    const t = j / T
    curve.getPoint(t, p)
    for (let i = 0; i <= U; i++) {
      const u = (i / U) * 2 - 1
      const w = (widthAt(t) / 2) * u
      const b = bulge * (1 - u * u) * Math.sin(Math.PI * t) * (bulgeAxis === 'z' ? Math.sign(p.z || 1) : 1)
      pos.setXYZ(j * (U + 1) + i, p.x + across[0] * w, p.y + across[1] * w, p.z + across[2] * w + b)
    }
  }
  g.computeVertexNormals()
  return g
}

let geometries = null
function getBow() {
  geometries ??= {
    wing: ribbon(
      [[0, 0, 0], [0.3, 0.05, 0.13], [0.66, 0.1, 0.17], [0.84, 0.1, 0], [0.66, 0.08, -0.15], [0.3, 0.03, -0.1], [0, 0, 0]],
      (t) => 0.16 + 0.46 * Math.pow(Math.sin(Math.PI * t), 1.2),
      [0, 1, 0],
      'z',
      0.09,
    ),
    tail: ribbon(
      [[0, 0, 0.04], [0.16, -0.26, 0.12], [0.24, -0.52, 0.07], [0.42, -0.8, 0.13]],
      (t) => 0.12 + 0.16 * t,
      [0.96, 0.28, 0],
      'x',
      0.03,
    ),
  }
  return geometries
}

export function SatinBow({ color = '#ffc1d5', knot = '#ff9dbd', tails = true, ...props }) {
  const { wing, tail } = getBow()
  const satin = getMaterial(color, { side: THREE.DoubleSide, roughness: 0.34, sheen: 1, sheenColor: '#ffffff', sheenRoughness: 0.3, bump: 'satin', bumpScale: 0.12 })
  const knotMaterial = getMaterial(knot, { roughness: 0.38, sheen: 1, sheenColor: '#ffffff', sheenRoughness: 0.3 })
  return (
    <group {...props}>
      {[0, Math.PI].map((r) => (
        <mesh key={r} geometry={wing} material={satin} rotation={[0, r, 0]} />
      ))}
      {tails &&
        [1, -1].map((side) => (
          <mesh key={side} geometry={tail} material={satin} scale={[side, 1, 1]} />
        ))}
      <mesh geometry={unitSphere} material={knotMaterial} position={[0, 0, 0.03]} scale={[0.12, 0.14, 0.13]} />
    </group>
  )
}
