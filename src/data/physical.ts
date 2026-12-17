/**
 * Official physical parameters for the fact panel.
 *
 * Animation still uses the Keplerian elements and radii in bodies.ts.
 * Values here are for display only, taken from NASA NSSDCA Planetary
 * Fact Sheets (individual body and satellite sheets, rechecked 2026-12-04)
 * unless noted. Orbital Period in the fact panel is the tropical year from
 * those sheets (the Metric table's "Orbital Period"). Natural satellite
 * counts are IAU-confirmed totals as of August 2026, not the older counts
 * on the NASA sheets.
 *
 * Semi-major axes shown in the panel use each planet's Keplerian a0
 * from bodies.ts; kilometres are a0 × AU_KM so the AU and km lines
 * stay consistent. Current distances are computed from those same
 * elements (see astro/physicalDistance.ts), not from visually
 * compressed scene coordinates.
 *
 * Sources
 * -------
 * [NASA FS]  https://nssdc.gsfc.nasa.gov/planetary/factsheet/
 *            Individual sheets for the Sun, Moon, eight planets, and Pluto.
 * [IAU 2015] Nominal solar radius 695 700 km.
 */

import { findPlanet, type BodyId, type PlanetId } from './bodies'
import { SATELLITE_PHYSICAL_FACTS } from './physicalMoons'

/** IAU definition of the astronomical unit, km. */
export const AU_KM = 149_597_870.7

/** Speed of light, km/s. */
export const SPEED_OF_LIGHT_KM_S = 299_792.458

/** Earth mass used for mass ratios, kg [NASA FS]. */
export const EARTH_MASS_KG = 5.9722e24

/** Earth equatorial diameter used for diameter ratios, km [NASA FS]. */
export const EARTH_EQUATORIAL_DIAMETER_KM = 12_756.274

/** Earth mean surface gravity, m/s² [NASA FS]. Used for g multiples. */
export const EARTH_SURFACE_GRAVITY_MS2 = 9.820

/** Earth volume used for volume ratios, km³ [NASA FS]. */
export const EARTH_VOLUME_KM3 = 1.08321e12

/** Mean Earth–Moon semi-major axis, km [NASA Moon FS]. */
export const MOON_SEMI_MAJOR_KM = 384_400

export const SATELLITE_COUNT_AS_OF = '2026 年 8 月'

/** Official NASA NSSDCA Planetary Fact Sheets index. */
export const NASA_FACTSHEET_INDEX_URL =
  'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'

/** Official International Astronomical Union site. */
export const IAU_OFFICIAL_URL = 'https://www.iau.org/'

const NASA_FACTSHEET_PAGES: Record<string, { label: string; url: string }> = {
  sun: {
    label: 'NASA NSSDCA 太阳数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html',
  },
  mercury: {
    label: 'NASA NSSDCA 水星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html',
  },
  venus: {
    label: 'NASA NSSDCA 金星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html',
  },
  earth: {
    label: 'NASA NSSDCA 地球数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html',
  },
  moon: {
    label: 'NASA NSSDCA 月球数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html',
  },
  mars: {
    label: 'NASA NSSDCA 火星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',
  },
  jupiter: {
    label: 'NASA NSSDCA 木星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html',
  },
  saturn: {
    label: 'NASA NSSDCA 土星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html',
  },
  uranus: {
    label: 'NASA NSSDCA 天王星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html',
  },
  neptune: {
    label: 'NASA NSSDCA 海王星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html',
  },
  pluto: {
    label: 'NASA NSSDCA 冥王星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html',
  },
  phobos: {
    label: 'NASA NSSDCA 火星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',
  },
  deimos: {
    label: 'NASA NSSDCA 火星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html',
  },
  io: {
    label: 'NASA NSSDCA 木星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html',
  },
  europa: {
    label: 'NASA NSSDCA 木星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html',
  },
  ganymede: {
    label: 'NASA NSSDCA 木星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html',
  },
  callisto: {
    label: 'NASA NSSDCA 木星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html',
  },
  mimas: {
    label: 'NASA NSSDCA 土星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html',
  },
  enceladus: {
    label: 'NASA NSSDCA 土星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html',
  },
  tethys: {
    label: 'NASA NSSDCA 土星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html',
  },
  dione: {
    label: 'NASA NSSDCA 土星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html',
  },
  rhea: {
    label: 'NASA NSSDCA 土星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html',
  },
  titan: {
    label: 'NASA NSSDCA 土星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html',
  },
  iapetus: {
    label: 'NASA NSSDCA 土星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html',
  },
  miranda: {
    label: 'NASA NSSDCA 天王星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/uraniansatfact.html',
  },
  ariel: {
    label: 'NASA NSSDCA 天王星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/uraniansatfact.html',
  },
  umbriel: {
    label: 'NASA NSSDCA 天王星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/uraniansatfact.html',
  },
  titania: {
    label: 'NASA NSSDCA 天王星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/uraniansatfact.html',
  },
  oberon: {
    label: 'NASA NSSDCA 天王星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/uraniansatfact.html',
  },
  proteus: {
    label: 'NASA NSSDCA 海王星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptuniansatfact.html',
  },
  triton: {
    label: 'NASA NSSDCA 海王星卫星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptuniansatfact.html',
  },
  charon: {
    label: 'NASA NSSDCA 冥王星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html',
  },
  styx: {
    label: 'NASA NSSDCA 冥王星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html',
  },
  nix: {
    label: 'NASA NSSDCA 冥王星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html',
  },
  kerberos: {
    label: 'NASA NSSDCA 冥王星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html',
  },
  hydra: {
    label: 'NASA NSSDCA 冥王星数据表',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html',
  },
}

export type OfficialSourceLink = { label: string; url: string }

/** Official pages behind the fact-panel numbers for a given body. */
export function officialFactSources(id: BodyId): OfficialSourceLink[] {
  const sheet = NASA_FACTSHEET_PAGES[id] ?? {
    label: 'NASA NSSDCA 行星数据表',
    url: NASA_FACTSHEET_INDEX_URL,
  }
  return [sheet, { label: 'IAU', url: IAU_OFFICIAL_URL }]
}


export type MeanTemperature = {
  kind: 'mean'
  kelvin: number
  note?: string
  /** e.g. 1 bar pressure level */
  atOneBar?: boolean
}

export type EffectiveTemperature = {
  kind: 'effective'
  kelvin: number
}

export type DiurnalTemperature = {
  kind: 'diurnalRange'
  minKelvin: number
  maxKelvin: number
  note?: string
}

export type SurfaceTemperatureRange = {
  kind: 'surfaceRange'
  minKelvin: number
  maxKelvin: number
  note?: string
}

export type TemperatureFact =
  | MeanTemperature
  | EffectiveTemperature
  | DiurnalTemperature
  | SurfaceTemperatureRange

export type SurfacePressureFact =
  | { kind: 'value'; bar: number; note?: string }
  | { kind: 'upper'; bar: number; note?: string }
  | { kind: 'mars'; meanMbar: number; minMbar: number; maxMbar: number }
  | { kind: 'tenuous'; bar: number; when?: string }
  | { kind: 'giant' }

export type DistanceKind = 'heliocentric' | 'geocentric' | 'planetocentric' | 'none'

export type BodyPhysicalFacts = {
  id: BodyId
  equatorialDiameterKm: number
  diameterNote?: string
  /** Omit when the official sheet does not publish a mass. */
  massKg?: number
  /** Official Earth-mass multiple from the fact sheet. */
  massEarth?: number
  /** Decimal places of the scientific-notation mantissa for mass. */
  massDigits?: number
  volumeKm3?: number
  /** Decimal places of the scientific-notation mantissa for volume. */
  volumeDigits?: number
  meanDensityKgM3?: number
  surfaceGravityMs2?: number
  gravityNote?: string
  escapeVelocityKmS?: number
  obliquityDeg?: number
  obliquityNote?: string
  temperature?: TemperatureFact
  surfacePressure?: SurfacePressureFact
  /** IAU-confirmed natural satellites; omit when the concept does not apply. */
  satelliteCount?: number
  /** Inclination of the heliocentric orbit to the ecliptic, degrees. */
  orbitInclinationDeg?: number
  /** Inclination of the Moon's orbit about Earth to the ecliptic. */
  lunarOrbitInclinationDeg?: number
  siderealOrbitDays?: number
  /** Tropical orbit period (days), from NASA fact sheets. Displayed as Orbital Period. */
  tropicalOrbitDays?: number
  /** Sidereal rotation period in hours; sign is dropped in the UI, see retrograde. */
  siderealRotationHours?: number
  rotationRetrograde?: boolean
  rotationNote?: string
  solarDayHours?: number
  solarDayNote?: string
  distanceKind: DistanceKind
  /** Parent planet, for moons other than the geocentric Moon. */
  parentBodyId?: PlanetId
  /** Reference plane of orbitInclinationDeg. Planets default to the ecliptic. */
  orbitInclinationFrame?: 'ecliptic' | 'planetEquator'
}

function diameterEarthOf(km: number): number {
  return km / EARTH_EQUATORIAL_DIAMETER_KM
}

export const PHYSICAL_FACTS: Record<Exclude<BodyId, Exclude<import('./bodies').MoonId, 'moon'>>, BodyPhysicalFacts> = {
  mercury: {
    id: 'mercury',
    equatorialDiameterKm: 4881,
    massKg: 3.301e23,
    massEarth: 0.0553,
    massDigits: 4,
    volumeKm3: 6.083e10,
    volumeDigits: 3,
    meanDensityKgM3: 5429,
    surfaceGravityMs2: 3.70,
    escapeVelocityKmS: 4.3,
    obliquityDeg: 0.034,
    temperature: {
      kind: 'mean',
      kelvin: 440,
      note: '昼夜极值的平均，不代表局部',
    },
    surfacePressure: {
      kind: 'upper',
      bar: 5e-15,
      note: '接近真空',
    },
    satelliteCount: 0,
    orbitInclinationDeg: 7.004,
    siderealOrbitDays: 87.969,
    tropicalOrbitDays: 87.968,
    siderealRotationHours: 1407.6,
    solarDayHours: 4222.6,
    distanceKind: 'heliocentric',
  },
  venus: {
    id: 'venus',
    equatorialDiameterKm: 12_103.6,
    massKg: 4.8673e24,
    massEarth: 0.815,
    massDigits: 4,
    volumeKm3: 9.2843e11,
    volumeDigits: 4,
    meanDensityKgM3: 5243,
    surfaceGravityMs2: 8.87,
    escapeVelocityKmS: 10.36,
    obliquityDeg: 177.36,
    obliquityNote: '几乎倒转，逆行',
    temperature: { kind: 'mean', kelvin: 737 },
    surfacePressure: { kind: 'value', bar: 92 },
    satelliteCount: 0,
    orbitInclinationDeg: 3.395,
    siderealOrbitDays: 224.701,
    tropicalOrbitDays: 224.695,
    siderealRotationHours: 5832.6,
    rotationRetrograde: true,
    solarDayHours: 2802.0,
    distanceKind: 'heliocentric',
  },
  earth: {
    id: 'earth',
    equatorialDiameterKm: EARTH_EQUATORIAL_DIAMETER_KM,
    massKg: EARTH_MASS_KG,
    massEarth: 1,
    massDigits: 4,
    volumeKm3: EARTH_VOLUME_KM3,
    volumeDigits: 5,
    meanDensityKgM3: 5513,
    surfaceGravityMs2: 9.820,
    escapeVelocityKmS: 11.186,
    obliquityDeg: 23.44,
    temperature: { kind: 'mean', kelvin: 288 },
    surfacePressure: { kind: 'value', bar: 1.014, note: '1014 mbar' },
    satelliteCount: 1,
    orbitInclinationDeg: 0,
    siderealOrbitDays: 365.256,
    tropicalOrbitDays: 365.242,
    siderealRotationHours: 23.9345,
    solarDayHours: 24.0,
    distanceKind: 'heliocentric',
  },
  mars: {
    id: 'mars',
    equatorialDiameterKm: 6792.4,
    massKg: 6.4169e23,
    massEarth: 0.107,
    massDigits: 4,
    volumeKm3: 1.6312e11,
    volumeDigits: 4,
    meanDensityKgM3: 3934,
    surfaceGravityMs2: 3.73,
    escapeVelocityKmS: 5.03,
    obliquityDeg: 25.19,
    temperature: { kind: 'mean', kelvin: 214 },
    surfacePressure: {
      kind: 'mars',
      meanMbar: 6.36,
      minMbar: 4.0,
      maxMbar: 8.7,
    },
    satelliteCount: 2,
    orbitInclinationDeg: 1.848,
    siderealOrbitDays: 686.980,
    tropicalOrbitDays: 686.972,
    siderealRotationHours: 24.6229,
    solarDayHours: 24.6597,
    distanceKind: 'heliocentric',
  },
  jupiter: {
    id: 'jupiter',
    equatorialDiameterKm: 142_984,
    diameterNote: '1 bar 气压面',
    massKg: 1.89813e27,
    massEarth: 317.83,
    massDigits: 5,
    volumeKm3: 1.43128e15,
    volumeDigits: 5,
    meanDensityKgM3: 1326,
    surfaceGravityMs2: 25.92,
    gravityNote: '1 bar 气压面',
    escapeVelocityKmS: 59.5,
    obliquityDeg: 3.13,
    temperature: { kind: 'mean', kelvin: 165, atOneBar: true },
    surfacePressure: { kind: 'giant' },
    satelliteCount: 115,
    orbitInclinationDeg: 1.304,
    siderealOrbitDays: 4332.589,
    tropicalOrbitDays: 4330.595,
    siderealRotationHours: 9.9250,
    solarDayHours: 9.9259,
    distanceKind: 'heliocentric',
  },
  saturn: {
    id: 'saturn',
    equatorialDiameterKm: 120_536,
    diameterNote: '1 bar 气压面',
    massKg: 5.6832e26,
    massEarth: 95.16,
    massDigits: 4,
    volumeKm3: 8.2713e14,
    volumeDigits: 4,
    meanDensityKgM3: 687,
    surfaceGravityMs2: 11.19,
    gravityNote: '1 bar 气压面',
    escapeVelocityKmS: 35.5,
    obliquityDeg: 26.73,
    temperature: { kind: 'mean', kelvin: 134, atOneBar: true },
    surfacePressure: { kind: 'giant' },
    satelliteCount: 293,
    orbitInclinationDeg: 2.486,
    siderealOrbitDays: 10_755.699,
    tropicalOrbitDays: 10_746.940,
    siderealRotationHours: 10.656,
    solarDayHours: 10.656,
    distanceKind: 'heliocentric',
  },
  uranus: {
    id: 'uranus',
    equatorialDiameterKm: 51_118,
    diameterNote: '1 bar 气压面',
    massKg: 8.6811e25,
    massEarth: 14.54,
    massDigits: 4,
    volumeKm3: 6.833e13,
    volumeDigits: 3,
    meanDensityKgM3: 1270,
    surfaceGravityMs2: 9.01,
    gravityNote: '1 bar 气压面',
    escapeVelocityKmS: 21.3,
    obliquityDeg: 97.77,
    obliquityNote: '几乎侧躺，自转逆行',
    temperature: { kind: 'mean', kelvin: 76, atOneBar: true },
    surfacePressure: { kind: 'giant' },
    satelliteCount: 29,
    orbitInclinationDeg: 0.770,
    siderealOrbitDays: 30_685.400,
    tropicalOrbitDays: 30_588.740,
    siderealRotationHours: 17.24,
    rotationRetrograde: true,
    solarDayHours: 17.24,
    distanceKind: 'heliocentric',
  },
  neptune: {
    id: 'neptune',
    equatorialDiameterKm: 49_528,
    diameterNote: '1 bar 气压面',
    massKg: 1.02409e26,
    massEarth: 17.15,
    massDigits: 5,
    volumeKm3: 6.254e13,
    volumeDigits: 3,
    meanDensityKgM3: 1638,
    surfaceGravityMs2: 11.27,
    gravityNote: '1 bar 气压面',
    escapeVelocityKmS: 23.5,
    obliquityDeg: 28.32,
    temperature: { kind: 'mean', kelvin: 72, atOneBar: true },
    surfacePressure: { kind: 'giant' },
    satelliteCount: 16,
    orbitInclinationDeg: 1.770,
    siderealOrbitDays: 60_189.018,
    tropicalOrbitDays: 59_799.900,
    siderealRotationHours: 16.11,
    solarDayHours: 16.11,
    distanceKind: 'heliocentric',
  },
  sun: {
    id: 'sun',
    equatorialDiameterKm: 695_700 * 2,
    diameterNote: 'IAU 2015 名义半径',
    massKg: 1.9884e30,
    massEarth: 332_900,
    massDigits: 4,
    volumeKm3: 1.412e18,
    volumeDigits: 3,
    meanDensityKgM3: 1408,
    surfaceGravityMs2: 274.0,
    gravityNote: '赤道',
    escapeVelocityKmS: 617.6,
    obliquityDeg: 7.25,
    obliquityNote: '相对黄道',
    temperature: { kind: 'effective', kelvin: 5772 },
    siderealRotationHours: 609.12,
    rotationNote: '16° 纬度的采用值，实际自转随纬度变化',
    distanceKind: 'none',
  },
  moon: {
    id: 'moon',
    equatorialDiameterKm: 1738.1 * 2,
    massKg: 7.346e22,
    massEarth: 0.0123,
    massDigits: 3,
    volumeKm3: 2.1968e10,
    volumeDigits: 4,
    meanDensityKgM3: 3344,
    surfaceGravityMs2: 1.62,
    escapeVelocityKmS: 2.38,
    obliquityDeg: 6.68,
    obliquityNote: '相对轨道面',
    temperature: {
      kind: 'diurnalRange',
      minKelvin: 95,
      maxKelvin: 390,
      note: '赤道昼夜',
    },
    surfacePressure: { kind: 'tenuous', bar: 3e-15, when: '夜间' },
    lunarOrbitInclinationDeg: 5.145,
    siderealOrbitDays: 27.3217,
    siderealRotationHours: 655.720,
    rotationNote: '潮汐锁定，自转周期与恒星轨道周期相同',
    solarDayHours: 29.53 * 24,
    solarDayNote: '与朔望月相同',
    distanceKind: 'geocentric',
  },
  pluto: {
    // NASA Pluto Fact Sheet. Tropical orbit period is listed as Unknown,
    // so the panel shows the sidereal period, not Orbital Period / 回归周期.
    id: 'pluto',
    equatorialDiameterKm: 2376,
    massKg: 1.303e22,
    massEarth: 0.0022,
    massDigits: 4,
    volumeKm3: 7.02e9,
    volumeDigits: 3,
    meanDensityKgM3: 1854,
    surfaceGravityMs2: 0.62,
    escapeVelocityKmS: 1.21,
    obliquityDeg: 119.51,
    obliquityNote: '大于 90°，自转逆行',
    temperature: { kind: 'surfaceRange', minKelvin: 24, maxKelvin: 38, note: '表面' },
    surfacePressure: { kind: 'value', bar: 1.3e-5, note: '约 13 μbar' },
    satelliteCount: 5,
    orbitInclinationDeg: 17.16,
    siderealOrbitDays: 90_560,
    siderealRotationHours: -153.2928,
    rotationRetrograde: true,
    rotationNote: '潮汐锁定，自转周期与卡戎公转周期相同',
    distanceKind: 'heliocentric',
  },
}

export function physicalFacts(id: BodyId): BodyPhysicalFacts {
  if (id !== 'moon' && id in SATELLITE_PHYSICAL_FACTS) {
    return SATELLITE_PHYSICAL_FACTS[id as keyof typeof SATELLITE_PHYSICAL_FACTS]
  }
  return PHYSICAL_FACTS[id as keyof typeof PHYSICAL_FACTS]
}

export function diameterEarthRatio(facts: BodyPhysicalFacts): number {
  return diameterEarthOf(facts.equatorialDiameterKm)
}

export function volumeEarthRatio(km3: number): number {
  return km3 / EARTH_VOLUME_KM3
}

/** Display semi-major axis in AU from the elements that drive the animation. */
export function displaySemiMajorAu(id: BodyId): number | null {
  const planet = findPlanet(id)
  return planet ? planet.kepler.a0 : null
}

export function displaySemiMajorKm(id: BodyId): number | null {
  const au = displaySemiMajorAu(id)
  return au == null ? null : au * AU_KM
}

export function kelvinToCelsius(kelvin: number): number {
  return kelvin - 273.15
}
