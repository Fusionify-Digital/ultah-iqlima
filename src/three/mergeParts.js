import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Transform for one part, written like the props of a mesh.
export function matrix({ position = [0, 0, 0], rotation = [0, 0, 0], quaternion, scale = 1 }) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    quaternion ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
    Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale),
  )
}

// Bakes many small still meshes into one, so they cost a single draw call.
// `inside` lists parent transforms, outermost first. With `color`, use a `vertexColors` material.
export function mergeParts(parts, { uv = false } = {}) {
  const pieces = parts.map(({ geometry, color, inside = [], ...transform }) => {
    const g = geometry.clone()
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && !(uv && name === 'uv')) g.deleteAttribute(name)
    }
    const m = new THREE.Matrix4()
    inside.forEach((parent) => m.multiply(matrix(parent)))
    g.applyMatrix4(m.multiply(matrix(transform)))
    if (color) {
      const c = new THREE.Color(color)
      const colors = new Float32Array(g.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    }
    return g
  })
  const merged = mergeGeometries(pieces)
  pieces.forEach((g) => g.dispose())
  return merged
}
