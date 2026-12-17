import { create } from 'zustand'
import { EARTH_MOON_DAYS_PER_SECOND } from '../astro/lunarPhase'
import { dateToJulian } from '../astro/time'
import type { BodyId } from '../data/bodies'

/** Mutable high-frequency clock. Read this from useFrame; do not subscribe. */
export const simClock = {
  jd: dateToJulian(new Date()),
  startJd: dateToJulian(new Date()),
}

/** Center detent: 1 second of simulation per 1 second of wall time (no speed-up). Pause stays a separate control. */
export const REALTIME_DAYS_PER_SECOND = 1 / 86_400

export type SimState = {
  daysPerSecond: number
  paused: boolean
  showOrbits: boolean
  showLabels: boolean
  showMoon: boolean
  focusedId: BodyId | null
  focusSerial: number
  setDaysPerSecond: (value: number) => void
  togglePaused: () => void
  setPaused: (paused: boolean) => void
  toggleOrbits: () => void
  toggleLabels: () => void
  toggleMoon: () => void
  focusBody: (id: BodyId) => void
  resetOverview: () => void
  resetTime: () => void
}

export const useSimStore = create<SimState>((set) => ({
  daysPerSecond: REALTIME_DAYS_PER_SECOND,
  paused: false,
  showOrbits: true,
  showLabels: true,
  showMoon: true,
  focusedId: null,
  focusSerial: 0,
  setDaysPerSecond: (daysPerSecond) => set({ daysPerSecond: snapDaysPerSecond(daysPerSecond) }),
  togglePaused: () => set((s) => ({ paused: !s.paused })),
  setPaused: (paused) => set({ paused }),
  toggleOrbits: () => set((s) => ({ showOrbits: !s.showOrbits })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleMoon: () => set((s) => ({ showMoon: !s.showMoon })),
  focusBody: (id) =>
    set((s) => ({
      focusedId: id,
      focusSerial: s.focusSerial + 1,
    })),
  resetOverview: () =>
    set((s) => ({
      focusedId: null,
      focusSerial: s.focusSerial + 1,
    })),
  resetTime: () => {
    const now = dateToJulian(new Date())
    simClock.jd = now
    simClock.startJd = now
  },
}))

export type TimePresetId = '1h' | '1d' | 'synodic' | '30d' | '90d' | '1y' | '5y'

export const TIME_PRESETS: { id: TimePresetId; daysPerSecond: number }[] = [
  { id: '1h', daysPerSecond: 1 / 24 },
  { id: '1d', daysPerSecond: 1 },
  { id: 'synodic', daysPerSecond: EARTH_MOON_DAYS_PER_SECOND },
  { id: '30d', daysPerSecond: 30 },
  { id: '90d', daysPerSecond: 90 },
  { id: '1y', daysPerSecond: 365.25 },
  { id: '5y', daysPerSecond: 365.25 * 5 },
]

/** Discrete slider steps: mirrored TIME_PRESETS (past), center realtime, then future presets. */
export const TIME_SPEED_STEPS: number[] = [
  ...[...TIME_PRESETS].reverse().map((preset) => -preset.daysPerSecond),
  REALTIME_DAYS_PER_SECOND,
  ...TIME_PRESETS.map((preset) => preset.daysPerSecond),
]

export const TIME_SPEED_CENTER_INDEX = TIME_PRESETS.length
export const TIME_SPEED_MAX_INDEX = TIME_SPEED_STEPS.length - 1

export function isSameSpeed(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 1e-6)
}

export function isRealtimeSpeed(daysPerSecond: number): boolean {
  return isSameSpeed(daysPerSecond, REALTIME_DAYS_PER_SECOND)
}

export function speedStepIndex(daysPerSecond: number): number {
  let best = TIME_SPEED_CENTER_INDEX
  let bestDist = Number.POSITIVE_INFINITY
  for (let i = 0; i < TIME_SPEED_STEPS.length; i += 1) {
    const dist = Math.abs(daysPerSecond - TIME_SPEED_STEPS[i]!)
    if (dist < bestDist) {
      bestDist = dist
      best = i
    }
  }
  return best
}

export function snapDaysPerSecond(daysPerSecond: number): number {
  return TIME_SPEED_STEPS[speedStepIndex(daysPerSecond)]!
}
