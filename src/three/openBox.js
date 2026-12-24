import * as THREE from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

const BEVEL = 0.03

function roundedSquare(target, half, radius) {
  target.moveTo(-half + radius, -half)
  target.lineTo(half - radius, -half)
  target.absarc(half - radius, -half + radius, radius, -Math.PI / 2, 0)
  target.lineTo(half, half - radius)
  target.absarc(half - radius, half - radius, radius, 0, Math.PI / 2)
  target.lineTo(-half + radius, half)
  target.absarc(-half + radius, half - radius, radius, Math.PI / 2, Math.PI)
  target.lineTo(-half, -half + radius)
  target.absarc(-half + radius, -half + radius, radius, Math.PI, Math.PI * 1.5)
  return target
}

let walls
// Four gift-box walls around a hollow middle, 1.6 wide and 1.3 tall, centred on the origin.
export function getBoxWalls() {
  if (walls) return walls
  const shape = roundedSquare(new THREE.Shape(), 0.77, 0.15)
  shape.holes.push(roundedSquare(new THREE.Path(), 0.75, 0.13))
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 1.3 - BEVEL * 2,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 4,
    curveSegments: 8,
  })
  g.translate(0, 0, -0.65 + BEVEL)
  g.rotateX(Math.PI / 2)
  walls = toCreasedNormals(g, 0.6)
  return walls
}

let tissue
// Crumpled tissue paper that lines the box and peeks over the rim.
export function getTissue() {
  if (tissue) return tissue
  const N = 96
  const ROWS = 8
  const pos = []
  const index = []
  for (let j = 0; j <= ROWS; j++) {
    const v = j / ROWS
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2
      const square = 1 / Math.pow(Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5, 1 / 5)
      const fold = Math.sin(a * 13) * 0.6 + Math.sin(a * 22 + 1.3) * 0.4
      const r = (0.12 + 0.54 * Math.pow(v, 0.7)) * (1 + (square - 1) * v) + fold * 0.025 * v
      const y = 0.12 + 0.56 * v * v + (fold * 0.5 + 0.5) * 0.17 * v ** 3
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r)
    }
  }
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < N; i++) {
      const k = j * (N + 1) + i
      index.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2)
    }
  }
  tissue = new THREE.BufferGeometry()
  tissue.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  tissue.setIndex(index)
  tissue.computeVertexNormals()
  return tissue
}
