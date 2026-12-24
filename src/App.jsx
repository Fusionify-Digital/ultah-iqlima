import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'motion/react'
import GateStage from './stages/GateStage.jsx'
import DreamSky from './components/DreamSky.jsx'
import MusicToggle from './components/MusicToggle.jsx'
import { config } from './config.js'

// Later stages load in the background while the gate is showing.
const loaders = {
  opening: () => import('./stages/OpeningStage.jsx'),
  cake: () => import('./stages/CakeStage.jsx'),
  memories: () => import('./stages/MemoriesStage.jsx'),
  reasons: () => import('./stages/ReasonsStage.jsx'),
  letter: () => import('./stages/LetterStage.jsx'),
}
const OpeningStage = lazy(loaders.opening)
const CakeStage = lazy(loaders.cake)
const MemoriesStage = lazy(loaders.memories)
const ReasonsStage = lazy(loaders.reasons)
const LetterStage = lazy(loaders.letter)

export default function App() {
  const [stage, setStage] = useState(() =>
    import.meta.env.DEV ? new URLSearchParams(location.search).get('stage') || 'gate' : 'gate',
  )
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [audioAvailable, setAudioAvailable] = useState(true)

  useEffect(() => {
    const id = setTimeout(() => Object.values(loaders).forEach((load) => load().catch(() => {})), 800)
    return () => clearTimeout(id)
  }, [])

  // Must be called directly inside a user gesture, otherwise browsers block autoplay.
  const startMusic = () => {
    const audio = audioRef.current
    if (!audio || !audioAvailable) return
    audio.volume = 0.6
    audio.play().catch(() => {})
  }

  const toggleMusic = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) audio.play().catch(() => {})
    else audio.pause()
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="app">
        <DreamSky stage={stage} />
        <audio
          ref={audioRef}
          src={config.music}
          loop
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setAudioAvailable(false)}
        />

        <AnimatePresence mode="wait">
          {stage === 'gate' && <GateStage key="gate" onStart={startMusic} onUnlock={() => setStage('opening')} />}
          {stage === 'opening' && (
            <Suspense key="opening" fallback={null}>
              <OpeningStage onStart={startMusic} onDone={() => setStage('cake')} />
            </Suspense>
          )}
          {stage === 'cake' && (
            <Suspense key="cake" fallback={null}>
              <CakeStage onNext={() => setStage('memories')} />
            </Suspense>
          )}
          {stage === 'memories' && (
            <Suspense key="memories" fallback={null}>
              <MemoriesStage onNext={() => setStage('reasons')} />
            </Suspense>
          )}
          {stage === 'reasons' && (
            <Suspense key="reasons" fallback={null}>
              <ReasonsStage onNext={() => setStage('letter')} />
            </Suspense>
          )}
          {stage === 'letter' && (
            <Suspense key="letter" fallback={null}>
              <LetterStage onRestart={() => setStage('opening')} />
            </Suspense>
          )}
        </AnimatePresence>

        {stage !== 'gate' && stage !== 'opening' && audioAvailable && (
          <MusicToggle playing={playing} onToggle={toggleMusic} />
        )}
      </main>
    </MotionConfig>
  )
}
