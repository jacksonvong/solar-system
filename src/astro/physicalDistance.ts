/**
 * Physical (uncompressed) distances from the same Keplerian elements
 * that drive the animation. Do not use visually scaled scene positions.
 */

import { Vector3 } from 'three'
import { AU_KM, MOON_SEMI_MAJOR_KM } from '../data/physical'
import { MOON, PLANETS, type BodyId, type PlanetDef } from '../data/bodies'
import { findMoon, type MoonDef } from '../data/moons'
import { elementsAt, positionFromElements, solveEccentricAnomaly } from './kepler'
import { J2000_JD } from './time'

const _earth = new Vector3()
const _moon = new Vector3()
const _sum = new Vector3()

export function planetHeliocentricDistanceAu(planet: PlanetDef, jd: number): number {
  const el = elementsAt(jd, planet.kepler)
  const E = solveEccentricAnomaly(el.M, el.e)
  return el.a * (1 - el.e * Math.cos(E))
}

function moonMeanAnomalyRad(jd: number): number {
  const meanDeg =
    MOON.meanLongitudeDeg -
    MOON.longitudePeriDeg +
    ((jd - J2000_JD) / MOON.siderealOrbitDays) * 360
  return ((((meanDeg % 360) + 360) % 360) * Math.PI) / 180
}

export function moonGeocentricDistanceKm(jd: number): number {
  const e = MOON.eccentricity
  const E = solveEccentricAnomaly(moonMeanAnomalyRad(jd), e)
  return MOON_SEMI_MAJOR_KM * (1 - e * Math.cos(E))
}

/** True Sun–Moon distance in AU, using Earth's heliocentric orbit plus the physical lunar offset. */
export function moonHeliocentricDistanceAu(jd: number): number {
  const earth = PLANETS.find((p) => p.id === 'earth')
  if (!earth) return 0
  const earthEl = elementsAt(jd, earth.kepler)
  positionFromElements(earthEl, earthEl.a, _earth)

  const I = (MOON.inclinationDeg * Math.PI) / 180
  const Omega = (MOON.longitudeNodeDeg * Math.PI) / 180
  const omega = ((MOON.longitudePeriDeg - MOON.longitudeNodeDeg) * Math.PI) / 180
  const M = moonMeanAnomalyRad(jd)
  const aAu = MOON_SEMI_MAJOR_KM / AU_KM
  positionFromElements({ a: aAu, e: MOON.eccentricity, I, Omega, omega, M }, aAu, _moon)
  return _sum.copy(_earth).add(_moon).length()
}

function satelliteMeanAnomalyRad(moon: MoonDef, jd: number): number {
  const meanDeg = moon.meanAnomalyDeg + ((jd - J2000_JD) / moon.siderealOrbitDays) * 360
  return ((((meanDeg % 360) + 360) % 360) * Math.PI) / 180
}

export function satellitePlanetocentricDistanceKm(moon: MoonDef, jd: number): number {
  const e = moon.eccentricity
  const E = solveEccentricAnomaly(satelliteMeanAnomalyRad(moon, jd), e)
  return moon.semiMajorKm * (1 - e * Math.cos(E))
}

/** True Sun–satellite distance in AU, using the parent planet plus the physical offset. */
export function satelliteHeliocentricDistanceAu(moon: MoonDef, jd: number): number {
  const planet = PLANETS.find((p) => p.id === moon.parentId)
  if (!planet) return 0
  const planetEl = elementsAt(jd, planet.kepler)
  positionFromElements(planetEl, planetEl.a, _earth)

  const I = (moon.inclinationDeg * Math.PI) / 180
  const Omega = (moon.longitudeNodeDeg * Math.PI) / 180
  const omega = (moon.argumentPeriDeg * Math.PI) / 180
  const M = satelliteMeanAnomalyRad(moon, jd)
  const aAu = moon.semiMajorKm / AU_KM
  positionFromElements({ a: aAu, e: moon.eccentricity, I, Omega, omega, M }, aAu, _moon)
  return _sum.copy(_earth).add(_moon).length()
}

export function bodyHeliocentricDistanceAu(id: BodyId, jd: number): number | null {
  if (id === 'sun') return null
  if (id === 'moon') return moonHeliocentricDistanceAu(jd)
  const satellite = findMoon(id)
  if (satellite) return satelliteHeliocentricDistanceAu(satellite, jd)
  const planet = PLANETS.find((p) => p.id === id)
  if (!planet) return null
  return planetHeliocentricDistanceAu(planet, jd)
}
