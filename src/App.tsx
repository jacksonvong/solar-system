import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { Scene } from './scene/Scene'
import { Hud } from './ui/Hud'
import { LoadingOverlay } from './ui/LoadingOverlay'
import { useSimStore } from './state/simStore'

export default function App() {
  return (
    <div className="app">
      <Canvas
        className="canvas"
        camera={{ position: [0, 46, 124], fov: 45, near: 0.1, far: 2500 }}
        dpr={[1, 1.75]}
        gl={{
          antialias: true,
          toneMapping: ACESFilmicToneMapping,
          outputColorSpace: SRGBColorSpace,
          powerPreference: 'high-performance',
        }}
        onPointerMissed={(event) => {
          if (event.detail !== 2) return
          useSimStore.getState().resetOverview()
        }}
      >
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
      <LoadingOverlay />
      <Hud />
    </div>
  )
}
