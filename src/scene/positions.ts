import { Quaternion, Vector3 } from 'three'
import {
  elementsAt,
  nodeDirectionThree,
  orbitNormalThree,
  positionFromElements,
  visualSemiMajor,
} from '../astro/kepler'
import { J2000_JD } from '../astro/time'
import {
  MOON,
  PLANETS,
  VISUAL_DISTANCE_POWER,
  VISUAL_EARTH_ORBIT,
  type BodyId,
  type PlanetDef,
} from '../data/bodies'
import {
  CHARON_BARYCENTER_OFFSET_KM,
  PLUTO_BARYCENTER_OFFSET_KM,
  findMoon,
  type MoonDef,
} from '../data/moons'

const _pos = new Vector3()
const _moon = new Vector3()
const _off = new Vector3()
const _n = new Vector3()
const _node = new Vector3()
const _tiltAxis = new Vector3()
const _pole = new Vector3()
const _y = new Vector3(0, 1, 0)
const _q = new Quaternion()

export function planetVisualA(planet: PlanetDef): number {
  return visualSemiMajor(planet.kepler.a0, VISUAL_DISTANCE_POWER, VISUAL_EARTH_ORBIT)
}

export function planetPosition(planet: PlanetDef, jd: number, target = new Vector3()): Vector3 {
  const el = elementsAt(jd, planet.kepler)
  return positionFromElements(el, planetVisualA(planet), target)
}

export function moonOffset(jd: number, target = new Vector3()): Vector3 {
  const I = (MOON.inclinationDeg * Math.PI) / 180
  const Omega = (MOON.longitudeNodeDeg * Math.PI) / 180
  const omega = ((MOON.longitudePeriDeg - MOON.longitudeNodeDeg) * Math.PI) / 180
  const meanDeg =
    MOON.meanLongitudeDeg -
    MOON.longitudePeriDeg +
    ((jd - J2000_JD) / MOON.siderealOrbitDays) * 360
  const M = ((((meanDeg % 360) + 360) % 360) * Math.PI) / 180
  return positionFromElements(
    { a: MOON.visualOrbitRadius, e: MOON.eccentricity, I, Omega, omega, M },
    MOON.visualOrbitRadius,
    target,
  )
}

/** Offset of a satellite in the parent planet's equatorial frame, Three.js axes. */
export function satelliteEquatorialOffset(moon: MoonDef, jd: number, target = new Vector3()): Vector3 {
  const I = (moon.inclinationDeg * Math.PI) / 180
  const Omega = (moon.longitudeNodeDeg * Math.PI) / 180
  const omega = (moon.argumentPeriDeg * Math.PI) / 180
  const meanDeg = moon.meanAnomalyDeg + ((jd - J2000_JD) / moon.siderealOrbitDays) * 360
  const M = ((((meanDeg % 360) + 360) % 360) * Math.PI) / 180
  return positionFromElements(
    { a: moon.visualOrbitRadius, e: moon.eccentricity, I, Omega, omega, M },
    moon.visualOrbitRadius,
    target,
  )
}

export function satelliteWorldOffset(
  moon: MoonDef,
  planet: PlanetDef,
  jd: number,
  target = new Vector3(),
): Vector3 {
  satelliteEquatorialOffset(moon, jd, target)
  const el = elementsAt(jd, planet.kepler)
  poleQuaternion(el.I, el.Omega, planet.obliquityDeg, _q)
  return target.applyQuaternion(_q)
}

/** Pluto's offset from the system barycenter, opposite Charon, in world axes. */
export function plutoGlobeOffset(jd: number, target = new Vector3()): Vector3 {
  const pluto = PLANETS.find((item) => item.id === 'pluto')
  const charon = findMoon('charon')
  if (!pluto || !charon) return target.set(0, 0, 0)
  satelliteWorldOffset(charon, pluto, jd, target)
  return target.multiplyScalar(-PLUTO_BARYCENTER_OFFSET_KM / CHARON_BARYCENTER_OFFSET_KM)
}

export function bodyPosition(id: BodyId, jd: number, target = new Vector3()): Vector3 {
  if (id === 'sun') return target.set(0, 0, 0)
  if (id === 'moon') {
    const earth = PLANETS.find((p) => p.id === 'earth')!
    planetPosition(earth, jd, _pos)
    moonOffset(jd, _moon)
    return target.copy(_pos).add(_moon)
  }
  const satellite = findMoon(id)
  if (satellite) {
    const planet = PLANETS.find((p) => p.id === satellite.parentId)
    if (!planet) return target.set(0, 0, 0)
    planetPosition(planet, jd, _pos)
    satelliteWorldOffset(satellite, planet, jd, _off)
    return target.copy(_pos).add(_off)
  }
  const planet = PLANETS.find((p) => p.id === id)
  if (!planet) return target.set(0, 0, 0)
  planetPosition(planet, jd, target)
  if (planet.id === 'pluto') {
    plutoGlobeOffset(jd, _off)
    target.add(_off)
  }
  return target
}

/**
 * Quaternion that takes local +Y (texture north) to the body's north pole.
 * The pole is the orbit normal (ecliptic north for the Sun) tilted by the
 * official obliquity around the line of nodes. For Venus (177.36°) and
 * Uranus (97.77°) this already places the pole on the far side of the
 * orbit, so a positive spin around local +Y appears retrograde as seen
 * from ecliptic north.
 */
export function poleQuaternion(
  I: number,
  Omega: number,
  obliquityDeg: number,
  target = new Quaternion(),
): Quaternion {
  orbitNormalThree(I, Omega, _n)
  nodeDirectionThree(Omega, _node)
  _tiltAxis.crossVectors(_n, _node)
  if (_tiltAxis.lengthSq() < 1e-10) {
    _tiltAxis.set(1, 0, 0)
  } else {
    _tiltAxis.normalize()
  }
  const obliquity = (obliquityDeg * Math.PI) / 180
  _pole.copy(_n).applyAxisAngle(_tiltAxis, obliquity).normalize()
  return target.setFromUnitVectors(_y, _pole)
}

/**
 * Earth's orientation in inertial space. `poleQuaternion` tilts the pole
 * around the orbit's line of nodes, which is undefined for Earth (its orbit
 * is the ecliptic, and Omega is 0), so it leans the pole toward the vernal
 * equinox. The real north celestial pole lies at ecliptic longitude 90°,
 * i.e. Three.js (0, cos ε, −sin ε). Pair with a spin angle equal to
 * Greenwich sidereal time so the prime meridian (local +X) has RA = GMST.
 */
export function earthPoleQuaternion(obliquityDeg: number, target = new Quaternion()): Quaternion {
  const eps = (obliquityDeg * Math.PI) / 180
  _pole.set(0, Math.cos(eps), -Math.sin(eps)).normalize()
  return target.setFromUnitVectors(_y, _pole)
}

export function bodyRadius(id: BodyId): number {
  if (id === 'sun') return 3.2
  if (id === 'moon') return MOON.visualRadius
  const satellite = findMoon(id)
  if (satellite) return satellite.visualRadius
  return PLANETS.find((p) => p.id === id)?.visualRadius ?? 1
}

/**
 * Visual scale of a planet after entering its system, relative to the
 * original framing. Smaller than 1 pulls the camera back.
 */
const PLANET_SYSTEM_VIEW_SCALE: Partial<Record<BodyId, number>> = {
  mercury: 0.5,
  venus: 0.75,
  earth: 0.75,
  mars: 0.65,
  jupiter: 1.2,
  saturn: 1.1,
  uranus: 0.9,
  neptune: 0.9,
}

export function bodyFocusDistance(id: BodyId): number {
  const satellite = findMoon(id)
  if (satellite) {
    return Math.max(satellite.visualRadius * 8, satellite.visualOrbitRadius * 0.65, 2.0)
  }
  const r = bodyRadius(id)
  let dist = Math.max(r * 6.2, 2.4)
  const viewScale = PLANET_SYSTEM_VIEW_SCALE[id]
  if (viewScale) {
    dist = dist / viewScale
  }
  if (id === 'pluto') {
    // Default click framing matches Mercury's on-screen globe size.
    const mercuryDist = bodyFocusDistance('mercury')
    return mercuryDist * (bodyRadius('pluto') / bodyRadius('mercury'))
  }
  return dist
}
