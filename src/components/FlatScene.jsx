// Simple stand-in for a 3D scene on devices without WebGL.
export default function FlatScene({ children }) {
  return (
    <div className="flat-scene" aria-hidden="true">
      {children}
    </div>
  )
}
