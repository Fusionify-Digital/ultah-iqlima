import { useState } from 'react'
import { motion } from 'motion/react'
import SafeCanvas from '../three/SafeCanvas.jsx'
import { Sparkles } from '@react-three/drei'
import Polaroids from '../three/Polaroids.jsx'
import FallingPetals from '../three/FallingPetals.jsx'
import { CameraRig, SceneLights, canvasProps } from '../three/SceneBase.jsx'
import { stageMotion } from '../components/stageMotion.js'
import Shadows from '../three/Shadows.jsx'
import { config } from '../config.js'

const ease = [0.22, 1, 0.36, 1]
const CAMERA = [0, 0, 9]

function FlatGallery({ photos }) {
  return (
    <div className="flat-gallery">
      {photos.map((photo) => (
        <figure key={photo.src} className="flat-gallery__item">
          <img src={photo.src} alt={photo.caption} />
          <figcaption>{photo.caption}</figcaption>
        </figure>
      ))}
    </div>
  )
}

export default function MemoriesStage({ onNext }) {
  const { memories } = config
  const [flat, setFlat] = useState(false)
  return (
    <motion.section className="stage" {...stageMotion}>
      <div className="stage__canvas">
        <SafeCanvas
          camera={{ position: CAMERA, fov: 40 }}
          {...canvasProps}
          fallback={<FlatGallery photos={memories.photos} />}
          onFail={() => setFlat(true)}
        >
          <CameraRig position={CAMERA} strength={0.25} introDistance={2} />
          <SceneLights />
          <Shadows>
            <Polaroids photos={memories.photos} />
          </Shadows>
          <FallingPetals count={30} width={14} height={9} z={-2} speed={0.6} />
          <Sparkles count={70} scale={[14, 8, 6]} size={2.2} speed={0.3} color="#ff8fab" opacity={0.7} />
        </SafeCanvas>
      </div>

      <div className="stage__overlay">
        <motion.div
          className="stage__top"
          initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 1.1, delay: 0.4, ease } }}
        >
          <p className="eyebrow">{memories.eyebrow}</p>
          <h2 className="display display--md">{memories.title}</h2>
        </motion.div>

        <motion.div
          className="stage__bottom"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 1, delay: 1.6, ease } }}
        >
          <motion.button type="button" className="btn" onClick={onNext} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
            {memories.next}
          </motion.button>
          {!flat && <p className="hint">{memories.hint}</p>}
        </motion.div>
      </div>
    </motion.section>
  )
}
