import { Component, useCallback, useEffect, useRef, useState } from 'react'
import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { LITE } from '../device.js'

// Lowest sharpness allowed when a device struggles to keep up.
const MIN_DPR = LITE ? 0.8 : 1

let supported = null

// three.js needs WebGL 2. Checked once, and the probe context is released right away.
export function hasWebGL() {
  if (supported !== null) return supported
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    supported = Boolean(gl)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    supported = false
  }
  return supported
}

class CanvasBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFail?.()
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function Unavailable({ onFail, children }) {
  useEffect(() => {
    onFail?.()
  }, [onFail])
  return children
}

const MAX_WARMUP = 9000

// Compiles every material in the background, so the page stays responsive until the scene can appear.
function Warmup({ onReady }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    let live = true
    const done = () => live && onReady()
    const id = setTimeout(done, MAX_WARMUP)
    gl.compileAsync(scene, camera).then(done, done)
    return () => {
      live = false
      clearTimeout(id)
    }
  }, [gl, scene, camera, onReady])
  return null
}

// Phones short on memory can drop the WebGL context mid-scene, leaving a blank canvas.
// Rebuild the scene once; if it drops again, settle for the fallback.
function ResilientCanvas({ onFail, fallback, children, dpr = [1, 2], ...props }) {
  // When frames start to drop, trade a little sharpness for smooth movement.
  const [sharpness, setSharpness] = useState(dpr[1])
  const [losses, setLosses] = useState(0)
  const mounted = useRef(false)
  const [ready, setReady] = useState(false)
  const show = useCallback(() => setReady(true), [])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  if (losses > 1) return <Unavailable onFail={onFail}>{fallback}</Unavailable>
  return (
    <Canvas
      key={losses}
      {...props}
      dpr={[1, sharpness]}
      frameloop={ready ? 'always' : 'never'}
      className={ready ? 'scene is-ready' : 'scene'}
      onCreated={({ gl }) => {
        const canvas = gl.domElement
        // R3F also drops the context when it unmounts; only a canvas still on the page counts.
        canvas.addEventListener(
          'webglcontextlost',
          () => {
            if (mounted.current && canvas.isConnected) {
              setReady(false)
              setLosses((n) => n + 1)
            }
          },
          { once: true },
        )
      }}
    >
      <PerformanceMonitor bounds={() => [50, 60]} onDecline={() => setSharpness((s) => Math.max(MIN_DPR, Math.min(s, window.devicePixelRatio) - 0.25))} />
      {children}
      <Warmup onReady={show} />
    </Canvas>
  )
}

// A Canvas that shows `fallback` when 3D is unavailable, instead of taking the whole page down.
export default function SafeCanvas({ fallback = null, onFail, children, ...props }) {
  if (!hasWebGL()) return <Unavailable onFail={onFail}>{fallback}</Unavailable>
  return (
    <CanvasBoundary fallback={fallback} onFail={onFail}>
      <ResilientCanvas fallback={fallback} onFail={onFail} {...props}>
        {children}
      </ResilientCanvas>
    </CanvasBoundary>
  )
}
