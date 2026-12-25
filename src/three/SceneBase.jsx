import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { LITE, LOW_POWER, REDUCED_MOTION } from './shared.js'

const { damp } = THREE.MathUtils

// offsetSize ignores the CSS scale of stage transitions, which would otherwise
// resize the canvas (and its render targets) on every animation frame.
// Neutral tone mapping keeps pastels true and only rolls off the brightest highlights.
// The canvas stays transparent so the DreamSky shows through.
export const canvasProps = {
  gl: { toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.14 },
  shadows: 'percentage',
  dpr: LITE ? [1, 1.25] : LOW_POWER ? [1, 1.5] : [1, 1.75],
  resize: { offsetSize: true },
}

const SHADOW_SIZE = LITE ? [512, 512] : [1024, 1024]

// Light devices redraw shadows on every third frame only.
function ThriftyShadows() {
  const gl = useThree((s) => s.gl)
  const frame = useRef(0)
  useLayoutEffect(() => {
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
  }, [gl])
  useFrame(() => {
    if (frame.current++ % 3 === 0) gl.shadowMap.needsUpdate = true
  })
  return null
}

export function SceneLights() {
  return (
    <>
      {LITE && <ThriftyShadows />}
      <fog attach="fog" args={['#ffeaf1', 12, 28]} />
      <hemisphereLight args={['#ffffff', '#ffdfe8', 1.75]} />
      <directionalLight
        castShadow
        position={[3.5, 7, 5]}
        intensity={2.15}
        color="#fff1e6"
        shadow-mapSize={SHADOW_SIZE}
        shadow-radius={5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      >
        <orthographicCamera attach="shadow-camera" args={[-5, 5, 5, -5, 1, 20]} />
      </directionalLight>
      {/* Rim light from behind, so fur and petals glow at the edges. */}
      <directionalLight position={[-3, 4, -6]} intensity={1.3} color="#ffd9e6" />
      <directionalLight position={[-5, 3, 2]} intensity={0.45} color="#e9dcff" />
      <Environment resolution={LITE ? 128 : 256}>
        <Lightformer form="rect" intensity={2.4} position={[0, 5, -6]} scale={[10, 4, 1]} color="#ffffff" />
        <Lightformer form="circle" intensity={2.6} position={[-6, 1, 2]} scale={3} color="#ffc2d1" />
        <Lightformer form="rect" intensity={1.8} position={[6, 2, 2]} scale={[3, 7, 1]} color="#fff4ea" />
        <Lightformer form="rect" intensity={1} position={[0, -4, 3]} scale={[10, 2, 1]} color="#ffd6e0" />
      </Environment>
    </>
  )
}

// Shrinks content on narrow (portrait) screens so `width` world units always fit.
export function Fit({ width, children }) {
  const viewportWidth = useThree((s) => s.viewport.width)
  return <group scale={Math.min(1, viewportWidth / width)}>{children}</group>
}

// Eases the camera in from further away, then drifts it gently with the pointer for parallax.
export function CameraRig({ position, target = [0, 0, 0], strength: drift = 0.35, introDistance: intro = 2.5 }) {
  const strength = REDUCED_MOTION ? 0 : drift
  const introDistance = REDUCED_MOTION ? 0 : intro
  const camera = useThree((s) => s.camera)
  const look = useMemo(() => new THREE.Vector3(...target), [])
  useLayoutEffect(() => {
    camera.position.set(position[0], position[1] + introDistance * 0.3, position[2] + introDistance)
  }, [camera])
  useFrame((state, delta) => {
    const cam = state.camera
    cam.position.x = damp(cam.position.x, position[0] + state.pointer.x * strength, 2, delta)
    cam.position.y = damp(cam.position.y, position[1] + state.pointer.y * strength * 0.5, 1.6, delta)
    cam.position.z = damp(cam.position.z, position[2], 1.2, delta)
    look.set(damp(look.x, target[0], 1.6, delta), damp(look.y, target[1], 1.6, delta), damp(look.z, target[2], 1.6, delta))
    cam.lookAt(look)
  })
  return null
}
