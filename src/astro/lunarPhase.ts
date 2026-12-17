/**
 * Lunar phase as seen from Earth, derived from the Sun–Earth–Moon
 * geometry of the simulation (not from the camera, and not from an
 * independent phase clock).
 *
 * The Moon's sidereal orbit (~27.321661 d) is kept distinct from the
 * synodic month that governs phases (~29.530588 d). Phase age is
 * recovered from the current elongation, scaled by the mean synodic
 * month; the orbital period itself is never forced to 29.53 d.
 */

export const SYNODIC_MONTH_DAYS = 29.530588

/** Default Earth–Moon view speed: one synodic month in 10 seconds. */
export const EARTH_MOON_DAYS_PER_SECOND = SYNODIC_MONTH_DAYS / 10

export type Vec3 = { x: number; y: number; z: number }

/**
 * Standard Chinese names for the eight principal phase sectors,
 * centered on 0° / 45° / 90° / 135° / 180° / 225° / 270° / 315°
 * of geocentric elongation (new moon at 0°).
 */
export const PHASE_NAMES = [
  '新月',
  '蛾眉月',
  '上弦月',
  '盈凸月',
  '满月',
  '亏凸月',
  '下弦月',
  '残月',
] as const

export type PhaseNameZh = (typeof PHASE_NAMES)[number]

export type LunarPhase = {
  /** Angle at the Moon, Sun–Moon–Earth, radians. 0 = full, π = new. */
  phaseAngle: number
  /**
   * Geocentric elongation of the Moon from the Sun, radians in [0, 2π).
   * 0 = new, π/2 = first quarter, π = full, 3π/2 = last quarter.
   * Increases as the Moon waxes (prograde, ecliptic east of the Sun).
   */
  elongation: number
  /** Illuminated fraction of the disk as seen from Earth, 0..1. */
  illuminatedFraction: number
  /** Days since new moon, 0..SYNODIC_MONTH_DAYS, from current elongation. */
  ageDays: number
  waxing: boolean
  nameZh: PhaseNameZh
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

function crossY(a: Vec3, b: Vec3): number {
  return a.z * b.x - a.x * b.z
}

function length(a: Vec3): number {
  return Math.hypot(a.x, a.y, a.z)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Classify a geocentric elongation (radians, any real) into one of the
 * eight standard Chinese phase names. Sectors are 45° wide and centered
 * on the cardinal / mid-cardinal elongations.
 */
export function classifyPhaseName(elongationRad: number): PhaseNameZh {
  const twoPi = Math.PI * 2
  const rad = ((elongationRad % twoPi) + twoPi) % twoPi
  const deg = (rad * 180) / Math.PI
  const sector = Math.round(deg / 45) % 8
  return PHASE_NAMES[sector]
}

/**
 * Compute the lunar phase visible from Earth given heliocentric (or
 * common-frame) positions of the Sun, Earth and Moon. The frame must
 * be the same one used by the scene (Three.js Y-up, ecliptic north = +Y).
 */
export function lunarPhaseFromPositions(sun: Vec3, earth: Vec3, moon: Vec3): LunarPhase {
  const sunFromEarth = sub(sun, earth)
  const moonFromEarth = sub(moon, earth)
  const sunFromMoon = sub(sun, moon)
  const earthFromMoon = sub(earth, moon)

  const sunEarthLen = length(sunFromEarth)
  const moonEarthLen = length(moonFromEarth)
  const sunMoonLen = length(sunFromMoon)
  const earthMoonLen = length(earthFromMoon)

  const cosPhase = clamp(dot(sunFromMoon, earthFromMoon) / Math.max(1e-12, sunMoonLen * earthMoonLen), -1, 1)
  const phaseAngle = Math.acos(cosPhase)

  const cosElong = clamp(
    dot(sunFromEarth, moonFromEarth) / Math.max(1e-12, sunEarthLen * moonEarthLen),
    -1,
    1,
  )
  const elongAbs = Math.acos(cosElong)
  // Sign: +Y is ecliptic north. A positive sun×moon · north means the
  // Moon stands east of the Sun (waxing) as seen from Earth.
  const signedY = crossY(sunFromEarth, moonFromEarth)
  const waxing = signedY >= 0
  const elongation = waxing ? elongAbs : Math.PI * 2 - elongAbs

  const illuminatedFraction = (1 + cosPhase) / 2
  const ageDays = (elongation / (Math.PI * 2)) * SYNODIC_MONTH_DAYS

  return {
    phaseAngle,
    elongation,
    illuminatedFraction,
    ageDays,
    waxing,
    nameZh: classifyPhaseName(elongation),
  }
}
