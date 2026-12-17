import { Vector3 } from 'three'
import { centuriesSinceJ2000 } from './time'
import type { KeplerElements } from '../data/bodies'

const DEG = Math.PI / 180

export function wrap180(deg: number): number {
  const d = ((((deg + 180) % 360) + 360) % 360) - 180
  return d
}

/** Newton–Raphson solution of Kepler's equation M = E − e sin E. */
export function solveEccentricAnomaly(meanAnomalyRad: number, e: number): number {
  let E = e < 0.8 ? meanAnomalyRad : Math.PI * Math.sign(meanAnomalyRad || 1)
  E = meanAnomalyRad + e * Math.sin(meanAnomalyRad)
  for (let i = 0; i < 16; i += 1) {
    const dE = (E - e * Math.sin(E) - meanAnomalyRad) / (1 - e * Math.cos(E))
    E -= dE
    if (Math.abs(dE) < 1e-14) break
  }
  return E
}

export type EclipticElements = {
  a: number
  e: number
  I: number
  Omega: number
  omega: number
  M: number
}

export function elementsAt(jd: number, src: KeplerElements): EclipticElements {
  const T = centuriesSinceJ2000(jd)
  const a = src.a0 + src.da * T
  const e = src.e0 + src.de * T
  const I = (src.I0 + src.dI * T) * DEG
  const L = src.L0 + src.dL * T
  const varpi = src.varpi0 + src.dvarpi * T
  const OmegaDeg = src.Omega0 + src.dOmega * T
  const Omega = OmegaDeg * DEG
  const omega = (varpi - OmegaDeg) * DEG
  const M = wrap180(L - varpi) * DEG
  return { a, e, I, Omega, omega, M }
}

/**
 * Heliocentric ecliptic (J2000) coordinates in AU, then converted to
 * Three.js Y-up: (x, z, −y). Optional `aScale` replaces the physical
 * semi-major axis so eccentric orbits keep their shape at visual size.
 */
export function positionFromElements(
  el: EclipticElements,
  aScale: number,
  target = new Vector3(),
): Vector3 {
  const { e, I, Omega, omega, M } = el
  const a = aScale
  const E = solveEccentricAnomaly(M, e)
  const xv = a * (Math.cos(E) - e)
  const yv = a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(E)

  const cw = Math.cos(omega)
  const sw = Math.sin(omega)
  const cO = Math.cos(Omega)
  const sO = Math.sin(Omega)
  const ci = Math.cos(I)
  const si = Math.sin(I)

  const xEcl = (cO * cw - sO * sw * ci) * xv + (-cO * sw - sO * cw * ci) * yv
  const yEcl = (sO * cw + cO * sw * ci) * xv + (-sO * sw + cO * cw * ci) * yv
  const zEcl = sw * si * xv + cw * si * yv

  return target.set(xEcl, zEcl, -yEcl)
}

export function visualSemiMajor(aAu: number, power: number, earthUnits: number): number {
  return earthUnits * Math.pow(aAu, power)
}

/** Orbit normal in Three.js Y-up space (ecliptic north when I = 0). */
export function orbitNormalThree(I: number, Omega: number, target = new Vector3()): Vector3 {
  const x = Math.sin(I) * Math.sin(Omega)
  const y = -Math.sin(I) * Math.cos(Omega)
  const z = Math.cos(I)
  return target.set(x, z, -y).normalize()
}

/** Ascending-node direction in Three.js Y-up space. */
export function nodeDirectionThree(Omega: number, target = new Vector3()): Vector3 {
  return target.set(Math.cos(Omega), 0, -Math.sin(Omega)).normalize()
}

export function sampleOrbitPoints(
  el: EclipticElements,
  aScale: number,
  samples = 360,
): Vector3[] {
  const points: Vector3[] = []
  for (let i = 0; i <= samples; i += 1) {
    const M = (i / samples) * Math.PI * 2 - Math.PI
    points.push(positionFromElements({ ...el, M }, aScale, new Vector3()))
  }
  return points
}
