/**
 * Mass rankings for the fact panel.
 *
 * Planet ranks are among the eight planets only, using the NASA NSSDCA
 * masses already stored in physical.ts. Pluto is a dwarf planet and is
 * not included in that ranking.
 *
 * The solar-system moon ranking covers moons of the eight planets with
 * a published NASA mass (including moons not drawn in the scene). Pluto's
 * moons are excluded from that list. A parent-moon rank is shown only
 * when the moon itself has a published mass; for Pluto, only Charon does,
 * and it is ranked 1 of 5 because the four small moons are clearly lighter
 * even though NASA does not publish their masses.
 *
 * Moons without a published mass are omitted from mass rankings, because
 * this project does not invent missing values. For the eight planets, the
 * parent-planet total still uses the IAU-confirmed moon count: for every
 * moon shown here, no unpublished-mass moon of the same planet is heavier,
 * so the rank among all of that planet's moons is reliable.
 *
 * Sources
 * -------
 * [NASA FS]  https://nssdc.gsfc.nasa.gov/planetary/factsheet/
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/uraniansatfact.html
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptuniansatfact.html
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html
 */

import { findPlanet, type BodyId, type PlanetId } from './bodies'
import { findMoon } from './moons'
import { physicalFacts } from './physical'
import { SATELLITE_PHYSICAL_FACTS } from './physicalMoons'

const PLANET_IDS: PlanetId[] = [
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
]

/** NASA NSSDCA satellite fact sheets list mass in units of 10²⁰ kg. */
const E20 = 1e20

/**
 * Moons not drawn in the scene, but with a published NASA mass.
 * Used only to place the visible moons in a solar-system ranking.
 */
const EXTRA_PUBLISHED_MOON_MASSES: { parentId: PlanetId; massKg: number; name: string }[] = [
  // Jupiter lesser satellites
  { parentId: 'jupiter', name: 'Metis', massKg: 0.001 * E20 },
  { parentId: 'jupiter', name: 'Adrastea', massKg: 0.0002 * E20 },
  { parentId: 'jupiter', name: 'Amalthea', massKg: 0.075 * E20 },
  { parentId: 'jupiter', name: 'Thebe', massKg: 0.008 * E20 },
  { parentId: 'jupiter', name: 'Leda', massKg: 0.00006 * E20 },
  { parentId: 'jupiter', name: 'Himalia', massKg: 0.095 * E20 },
  { parentId: 'jupiter', name: 'Lysithea', massKg: 0.0008 * E20 },
  { parentId: 'jupiter', name: 'Elara', massKg: 0.008 * E20 },
  { parentId: 'jupiter', name: 'Ananke', massKg: 0.0004 * E20 },
  { parentId: 'jupiter', name: 'Carme', massKg: 0.001 * E20 },
  { parentId: 'jupiter', name: 'Pasiphae', massKg: 0.003 * E20 },
  { parentId: 'jupiter', name: 'Sinope', massKg: 0.0008 * E20 },
  // Saturn: Hyperion, Phoebe, and ring / co-orbital moons
  { parentId: 'saturn', name: 'Hyperion', massKg: 0.056 * E20 },
  { parentId: 'saturn', name: 'Phoebe', massKg: 0.083 * E20 },
  { parentId: 'saturn', name: 'Pan', massKg: 0.00005 * E20 },
  { parentId: 'saturn', name: 'Daphnis', massKg: 0.000001 * E20 },
  { parentId: 'saturn', name: 'Atlas', massKg: 0.00007 * E20 },
  { parentId: 'saturn', name: 'Prometheus', massKg: 0.0016 * E20 },
  { parentId: 'saturn', name: 'Pandora', massKg: 0.0014 * E20 },
  { parentId: 'saturn', name: 'Epimetheus', massKg: 0.0053 * E20 },
  { parentId: 'saturn', name: 'Janus', massKg: 0.0190 * E20 },
  { parentId: 'saturn', name: 'Calypso', massKg: 0.00004 * E20 },
  { parentId: 'saturn', name: 'Telesto', massKg: 0.00007 * E20 },
  { parentId: 'saturn', name: 'Helene', massKg: 0.0003 * E20 },
  // Neptune lesser satellites (the five major Uranian moons already have masses in-app)
  { parentId: 'neptune', name: 'Naiad', massKg: 0.002 * E20 },
  { parentId: 'neptune', name: 'Thalassa', massKg: 0.004 * E20 },
  { parentId: 'neptune', name: 'Despina', massKg: 0.02 * E20 },
  { parentId: 'neptune', name: 'Galatea', massKg: 0.04 * E20 },
  { parentId: 'neptune', name: 'Larissa', massKg: 0.05 * E20 },
  { parentId: 'neptune', name: 'Hippocamp', massKg: 0.0003 * E20 },
  { parentId: 'neptune', name: 'Nereid', massKg: 0.3 * E20 },
  { parentId: 'neptune', name: 'Halimede', massKg: 0.002 * E20 },
  { parentId: 'neptune', name: 'Sao', massKg: 0.001 * E20 },
  { parentId: 'neptune', name: 'Laomedeia', massKg: 0.001 * E20 },
  { parentId: 'neptune', name: 'Psamathe', massKg: 0.0002 * E20 },
  { parentId: 'neptune', name: 'Neso', massKg: 0.002 * E20 },
]

export type MassRank = {
  rank: number
  total: number
}

export type ParentMoonMassRank = MassRank & {
  parentId: PlanetId
  parentNameZh: string
}

function moonParentId(id: BodyId): PlanetId | null {
  if (id === 'moon') return 'earth'
  const facts = physicalFacts(id)
  if (facts.parentBodyId) return facts.parentBodyId
  const moon = findMoon(id)
  return moon?.parentId ?? null
}

function isShownMoon(id: BodyId): boolean {
  return id === 'moon' || findMoon(id) != null
}

function publishedMassKg(id: BodyId): number | null {
  const massKg = physicalFacts(id).massKg
  return massKg == null ? null : massKg
}

function isEightPlanet(id: PlanetId): boolean {
  return PLANET_IDS.includes(id)
}

function shownMoonEntries(): { id: BodyId; parentId: PlanetId; massKg: number }[] {
  const ids: BodyId[] = ['moon', ...(Object.keys(SATELLITE_PHYSICAL_FACTS) as BodyId[])]
  const entries: { id: BodyId; parentId: PlanetId; massKg: number }[] = []
  for (const id of ids) {
    const parentId = moonParentId(id)
    const massKg = publishedMassKg(id)
    if (!parentId || massKg == null) continue
    entries.push({ id, parentId, massKg })
  }
  return entries
}

function allPublishedMoonMasses(): { id?: BodyId; parentId: PlanetId; massKg: number }[] {
  return [
    ...shownMoonEntries(),
    ...EXTRA_PUBLISHED_MOON_MASSES.map(({ parentId, massKg }) => ({ parentId, massKg })),
  ]
}

function rankByMass(massKg: number, pool: { massKg: number }[]): number {
  const heavier = pool.filter((item) => item.massKg > massKg).length
  return heavier + 1
}

export function planetMassRank(id: BodyId): MassRank | null {
  if (!PLANET_IDS.includes(id as PlanetId)) return null
  const massKg = publishedMassKg(id)
  if (massKg == null) return null
  const pool = PLANET_IDS.map((planetId) => {
    const value = publishedMassKg(planetId)
    if (value == null) throw new Error(`Missing mass for planet ${planetId}`)
    return { massKg: value }
  })
  return {
    rank: rankByMass(massKg, pool),
    total: pool.length,
  }
}

export function satelliteParentMassRank(id: BodyId): ParentMoonMassRank | null {
  const parentId = moonParentId(id)
  if (!parentId || !isShownMoon(id)) return null
  const massKg = publishedMassKg(id)
  if (massKg == null) return null
  const siblings = allPublishedMoonMasses().filter((item) => item.parentId === parentId)
  const parent = findPlanet(parentId)
  const officialTotal = physicalFacts(parentId).satelliteCount
  return {
    rank: rankByMass(massKg, siblings),
    total: officialTotal ?? siblings.length,
    parentId,
    parentNameZh: parent?.nameZh ?? parentId,
  }
}

export function solarSystemMoonMassRank(id: BodyId): MassRank | null {
  if (!isShownMoon(id)) return null
  const parentId = moonParentId(id)
  if (!parentId || !isEightPlanet(parentId)) return null
  const massKg = publishedMassKg(id)
  if (massKg == null) return null
  const pool = allPublishedMoonMasses().filter((item) => isEightPlanet(item.parentId))
  return {
    rank: rankByMass(massKg, pool),
    total: pool.length,
  }
}
