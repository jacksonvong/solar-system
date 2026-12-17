/**
 * Geometry checks for lunarPhaseFromPositions / classifyPhaseName.
 * Run: npm run test:phase
 */
import {
  classifyPhaseName,
  lunarPhaseFromPositions,
  SYNODIC_MONTH_DAYS,
  type Vec3,
} from '../src/astro/lunarPhase.ts'

const SUN: Vec3 = { x: 0, y: 0, z: 0 }
const EARTH: Vec3 = { x: 10, y: 0, z: 0 }

let passed = 0
let failed = 0

function almost(actual: number, expected: number, eps: number, label: string) {
  if (Math.abs(actual - expected) <= eps) {
    passed += 1
    console.log(`  PASS  ${label}  (${actual})`)
  } else {
    failed += 1
    console.error(`  FAIL  ${label}: expected ${expected} ± ${eps}, got ${actual}`)
  }
}

function eq(actual: string | boolean, expected: string | boolean, label: string) {
  if (actual === expected) {
    passed += 1
    console.log(`  PASS  ${label}  (${String(actual)})`)
  } else {
    failed += 1
    console.error(`  FAIL  ${label}: expected ${String(expected)}, got ${String(actual)}`)
  }
}

console.log('Lunar phase geometry tests\n')

console.log('1. New moon — Sun, Moon, Earth colinear, Moon in between')
{
  const moon: Vec3 = { x: 9, y: 0, z: 0 }
  const p = lunarPhaseFromPositions(SUN, EARTH, moon)
  eq(p.nameZh, '新月', 'name')
  almost(p.illuminatedFraction, 0, 1e-9, 'illuminated fraction ≈ 0')
  almost(p.phaseAngle, Math.PI, 1e-9, 'phase angle ≈ π')
  almost(p.elongation, 0, 1e-9, 'elongation ≈ 0')
  almost(p.ageDays, 0, 1e-9, 'age ≈ 0 d')
}

console.log('\n2. Full moon — Sun, Earth, Moon colinear, Earth in between')
{
  const moon: Vec3 = { x: 11, y: 0, z: 0 }
  const p = lunarPhaseFromPositions(SUN, EARTH, moon)
  eq(p.nameZh, '满月', 'name')
  almost(p.illuminatedFraction, 1, 1e-9, 'illuminated fraction ≈ 1')
  almost(p.phaseAngle, 0, 1e-9, 'phase angle ≈ 0')
  almost(p.elongation, Math.PI, 1e-9, 'elongation ≈ π')
  almost(p.ageDays, SYNODIC_MONTH_DAYS / 2, 1e-9, 'age ≈ half synodic month')
}

console.log('\n3. First quarter — 90° elongation east of the Sun (waxing)')
{
  const moon: Vec3 = { x: 10, y: 0, z: 1 }
  const p = lunarPhaseFromPositions(SUN, EARTH, moon)
  eq(p.nameZh, '上弦月', 'name')
  eq(p.waxing, true, 'waxing')
  almost(p.elongation, Math.PI / 2, 1e-9, 'elongation ≈ π/2')
  almost(p.ageDays, SYNODIC_MONTH_DAYS / 4, 1e-9, 'age ≈ 1/4 synodic month')
}

console.log('\n4. Last quarter — 90° elongation west of the Sun (waning)')
{
  const moon: Vec3 = { x: 10, y: 0, z: -1 }
  const p = lunarPhaseFromPositions(SUN, EARTH, moon)
  eq(p.nameZh, '下弦月', 'name')
  eq(p.waxing, false, 'waning')
  almost(p.elongation, (3 * Math.PI) / 2, 1e-9, 'elongation ≈ 3π/2')
  almost(p.ageDays, (3 * SYNODIC_MONTH_DAYS) / 4, 1e-9, 'age ≈ 3/4 synodic month')
}

console.log('\n5. Exact dichotomy — phase angle 90°, half the disk lit')
{
  const moon: Vec3 = { x: 10, y: 0, z: 0 }
  const earth: Vec3 = { x: 10, y: 0, z: 2 }
  const p = lunarPhaseFromPositions(SUN, earth, moon)
  almost(p.phaseAngle, Math.PI / 2, 1e-9, 'phase angle ≈ π/2')
  almost(p.illuminatedFraction, 0.5, 1e-9, 'illuminated fraction = 1/2')
}

console.log('\n6. Phase name sectors (elongation in radians)')
{
  const cases: [number, string][] = [
    [0, '新月'],
    [(5 * Math.PI) / 180, '新月'],
    [Math.PI / 4, '蛾眉月'],
    [Math.PI / 2, '上弦月'],
    [(3 * Math.PI) / 4, '盈凸月'],
    [Math.PI, '满月'],
    [(5 * Math.PI) / 4, '亏凸月'],
    [(3 * Math.PI) / 2, '下弦月'],
    [(7 * Math.PI) / 4, '残月'],
    [(355 * Math.PI) / 180, '新月'],
  ]
  for (const [rad, name] of cases) {
    eq(classifyPhaseName(rad), name, `classify(${((rad * 180) / Math.PI).toFixed(1)}°)`)
  }
}

console.log('\n7. Waxing crescent / waning crescent sample points')
{
  const waxingCrescent: Vec3 = { x: 10 - Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }
  const p1 = lunarPhaseFromPositions(SUN, EARTH, waxingCrescent)
  eq(p1.nameZh, '蛾眉月', 'waxing 45° → 蛾眉月')
  eq(p1.waxing, true, 'waxing crescent is waxing')

  const waningCrescent: Vec3 = { x: 10 - Math.SQRT1_2, y: 0, z: -Math.SQRT1_2 }
  const p2 = lunarPhaseFromPositions(SUN, EARTH, waningCrescent)
  eq(p2.nameZh, '残月', 'waning 315° → 残月')
  eq(p2.waxing, false, 'waning crescent is waning')
}

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) {
  process.exit(1)
}
