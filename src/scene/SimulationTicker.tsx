import { useFrame } from '@react-three/fiber'
import { simClock, useSimStore } from '../state/simStore'

export function SimulationTicker() {
  useFrame((_, delta) => {
    const { paused, daysPerSecond } = useSimStore.getState()
    if (paused) return
    const dt = Math.min(delta, 0.08)
    simClock.jd += dt * daysPerSecond
  })
  return null
}
