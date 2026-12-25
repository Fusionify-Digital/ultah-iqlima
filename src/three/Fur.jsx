import * as THREE from 'three'
import { LITE, LOW_POWER } from './shared.js'

// Plush fur drawn as thin shells: each layer sits a little further out and keeps fewer hairs.
const SHELLS = LITE ? 5 : LOW_POWER ? 9 : 16
const materials = new Map()

const vertexHead = /* glsl */ `
  uniform vec3 uScale;
  uniform float uLength;
  uniform float uFace;
  varying vec3 vFurPosition;
  varying vec3 vFurUnit;
  varying float vShell;
`
const vertexBody = /* glsl */ `
  vShell = float(gl_InstanceID + 1) / float(${SHELLS});
  vFurUnit = position;
  vFurPosition = position * uScale;
  // Shorter around the face so the eyes and mouth stay clear.
  float furLength = uLength * mix(1.0, 0.16, uFace * smoothstep(0.35, 0.7, position.z));
  vec3 furNormal = normalize(normal / uScale);
  vec3 droop = vec3(0.0, -0.45 * vShell * vShell, 0.0);
  transformed += (furNormal * vShell + droop) * furLength / uScale;
`
const fragmentHead = /* glsl */ `
  uniform float uFace;
  varying vec3 vFurPosition;
  varying vec3 vFurUnit;
  varying float vShell;

  float furHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float furNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(furHash(i), furHash(i + vec3(1, 0, 0)), f.x), mix(furHash(i + vec3(0, 1, 0)), furHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(furHash(i + vec3(0, 0, 1)), furHash(i + vec3(1, 0, 1)), f.x), mix(furHash(i + vec3(0, 1, 1)), furHash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z
    );
  }
`
const fragmentBody = /* glsl */ `
  #include <color_fragment>
  if (furNoise(vFurPosition * 62.0) < mix(0.18, 0.8, vShell)) discard;
  diffuseColor.rgb *= mix(vec3(0.9, 0.8, 0.84), vec3(1.05), vShell);
  vec3 cheek = vec3(abs(vFurUnit.x), vFurUnit.yz) - vec3(0.64, -0.32, 0.7);
  float blush = uFace * (1.0 - smoothstep(0.08, 0.27, length(cheek * vec3(1.0, 1.35, 1.0))));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.42, 0.55), blush * 0.7);
`

function getFurMaterial(color, scale, length, face) {
  const key = [color, ...scale, length, face].join('|')
  if (!materials.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 1 })
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uScale = { value: new THREE.Vector3(...scale) }
      shader.uniforms.uLength = { value: length }
      shader.uniforms.uFace = { value: face ? 1 : 0 }
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${vertexHead}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertexBody}`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${fragmentHead}`)
        .replace('#include <color_fragment>', fragmentBody)
    }
    m.customProgramCacheKey = () => 'plush-fur'
    materials.set(key, m)
  }
  return materials.get(key)
}

const NO_CAST = { cast: false }

// A mesh with a fur coat. `scale` is the mesh scale; hair length and density stay even across it.
export default function Fur({ geometry, material, color, scale = [1, 1, 1], length = 0.05, face = false, ...props }) {
  return (
    <group {...props}>
      <mesh geometry={geometry} material={material} scale={scale} />
      <instancedMesh
        args={[geometry, getFurMaterial(color, scale, length, face), SHELLS]}
        scale={scale}
        userData={NO_CAST}
        raycast={() => null}
      />
    </group>
  )
}
