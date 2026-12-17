import { useFrame, useThree } from '@react-three/fiber'
import { useSyncExternalStore } from 'react'
import { Vector3 } from 'three'
import { MOON, PLANETS, type BodyId, type PlanetId } from '../data/bodies'
import { findMoon, moonsOf } from '../data/moons'
import { useSimStore, simClock } from '../state/simStore'
import { bodyFocusDistance, planetPosition } from './positions'

const _planetPos = new Vector3()

/** Hide labels a little farther out than they appear, to avoid flicker. */
const HIDE_SLACK = 1.15

/**
 * Outermost visual moon orbit around a planet, including a small
 * allowance for eccentricity.
 */
export function moonSystemVisualRadius(planetId: PlanetId): number {
  if (planetId === 'earth') return MOON.visualOrbitRadius * (1 + MOON.eccentricity)
  const moons = moonsOf(planetId)
  if (moons.length === 0) return 0
  return Math.max(...moons.map((moon) => moon.visualOrbitRadius * (1 + moon.eccentricity)))
}

/**
 * Camera–planet distance at which that planet's moon name labels appear.
 * A bit larger than the visual moon system, and wide enough that the
 * default planet-focus camera sits inside the reveal radius.
 */
export function moonLabelRevealDistance(planetId: PlanetId): number {
  const systemR = moonSystemVisualRadius(planetId)
  if (systemR <= 0) return 0
  return Math.max(systemR * 1.6, bodyFocusDistance(planetId) * 1.15)
}

export function moonParentId(id: BodyId | null): PlanetId | null {
  if (!id) return null
  if (id === 'moon') return 'earth'
  return findMoon(id)?.parentId ?? null
}

const PARENTS_WITH_MOONS: PlanetId[] = [
  'earth',
  ...PLANETS.map((planet) => planet.id).filter((id) => moonsOf(id).length > 0),
]

const revealDistance = Object.fromEntries(
  PARENTS_WITH_MOONS.map((id) => [id, moonLabelRevealDistance(id)]),
) as Record<PlanetId, number>

const closePlanets = new Set<PlanetId>()
const listeners = new Set<() => void>()

function emit(): void {
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function isClose(parentId: PlanetId): boolean {
  return closePlanets.has(parentId)
}

/** Keep camera–planet proximity in a module store (no React re-render storm). */
export function MoonLabelProximitySync() {
  const camera = useThree((s) => s.camera)

  useFrame(() => {
    let changed = false
    for (const id of PARENTS_WITH_MOONS) {
      const planet = PLANETS.find((item) => item.id === id)
      if (!planet) continue
      const threshold = revealDistance[id] ?? 0
      if (threshold <= 0) continue
      planetPosition(planet, simClock.jd, _planetPos)
      const dist = camera.position.distanceTo(_planetPos)
      const hideAt = threshold * HIDE_SLACK
      const wasClose = closePlanets.has(id)
      const nowClose = dist < (wasClose ? hideAt : threshold)
      if (nowClose === wasClose) continue
      changed = true
      if (nowClose) closePlanets.add(id)
      else closePlanets.delete(id)
    }
    if (changed) emit()
  })

  return null
}

/**
 * Whether a planet's satellite name labels should be shown.
 * Planet/Sun labels are not gated here.
 */
export function useMoonLabelsVisible(parentId: PlanetId): boolean {
  const showLabels = useSimStore((s) => s.showLabels)
  const focusedId = useSimStore((s) => s.focusedId)
  const close = useSyncExternalStore(subscribe, () => isClose(parentId), () => false)

  if (!showLabels) return false
  if (focusedId === parentId) return true
  if (moonParentId(focusedId) === parentId) return true
  return close
}
