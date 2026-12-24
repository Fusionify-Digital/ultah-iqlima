import { Component, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'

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

// A Canvas that shows `fallback` when 3D is unavailable, instead of taking the whole page down.
export default function SafeCanvas({ fallback = null, onFail, children, ...props }) {
  if (!hasWebGL()) return <Unavailable onFail={onFail}>{fallback}</Unavailable>
  return (
    <CanvasBoundary fallback={fallback} onFail={onFail}>
      <Canvas {...props}>{children}</Canvas>
    </CanvasBoundary>
  )
}
