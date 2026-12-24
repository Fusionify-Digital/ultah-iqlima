import { Sparkles } from '@react-three/drei'
import FloatingHearts from './FloatingHearts.jsx'
import FallingPetals from './FallingPetals.jsx'
import Shadows from './Shadows.jsx'
import SafeCanvas from './SafeCanvas.jsx'
import { SceneLights, canvasProps } from './SceneBase.jsx'

// Non-interactive ambient 3D layer (hearts, petals, sparkles) behind DOM-driven stages.
export default function SoftBackdrop({ hearts = 18, petals = 50, children }) {
  return (
    <div className="stage__canvas stage__canvas--soft" aria-hidden="true">
      <SafeCanvas camera={{ position: [0, 0, 8], fov: 45 }} {...canvasProps}>
        <SceneLights />
        <FloatingHearts count={hearts} width={18} height={12} z={-3} speed={0.8} />
        <FallingPetals count={petals} width={16} height={10} z={-1} speed={0.8} />
        <Sparkles count={90} scale={[16, 10, 6]} size={2.4} speed={0.3} color="#ff8fab" opacity={0.7} />
        {children && <Shadows>{children}</Shadows>}
      </SafeCanvas>
    </div>
  )
}
