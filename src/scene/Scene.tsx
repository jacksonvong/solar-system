import { Preload } from '@react-three/drei'
import { Bodies } from './Bodies'
import { CameraRig } from './CameraRig'
import { MoonLabelProximitySync } from './moonLabelVisibility'
import { SimulationTicker } from './SimulationTicker'
import { Starfield } from './Starfield'

export function Scene() {
  return (
    <>
      <color attach="background" args={['#05060b']} />
      <ambientLight intensity={0.028} color="#9bb0d4" />
      <SimulationTicker />
      <CameraRig />
      <MoonLabelProximitySync />
      <Starfield />
      <Bodies />
      <Preload all />
    </>
  )
}
