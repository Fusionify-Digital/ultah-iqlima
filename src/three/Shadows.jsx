import { useLayoutEffect, useRef } from 'react'

const solid = (m) => m && !m.transparent && (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)

// Lets every solid mesh inside cast and receive real shadows. `userData.cast = false` opts out of casting.
export default function Shadows({ children }) {
  const ref = useRef()
  useLayoutEffect(() => {
    ref.current.traverse((o) => {
      if (!o.isMesh || !solid(o.material)) return
      o.receiveShadow = true
      o.castShadow = o.userData.cast !== false
    })
  })
  return <group ref={ref}>{children}</group>
}
