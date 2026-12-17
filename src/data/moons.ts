/**
 * Major natural satellites shown in the scene, excluding Earth's Moon
 * (see MOON in bodies.ts, which is drawn with the planets).
 *
 * Inclusion
 * ---------
 * Mean diameter ≥ ~400 km, plus the required exception of Mars's two
 * moons, which are far smaller. Mimas (~396 km) is included as a
 * classic mid-sized Saturnian moon. Proteus (~420 km) meets the cutoff;
 * Nereid (~340 km) and smaller moons are omitted. Mercury and Venus
 * have no moons.
 *
 * Sources
 * -------
 * [NASA FS]  NSSDCA satellite fact sheets
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/uraniansatfact.html
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptuniansatfact.html
 *            https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html
 *
 * [JPL Elem] Planetary Satellite Mean Elements, epoch 2000-01-01.5 TDB,
 *            Laplace or equatorial frame as noted per row.
 *            https://ssd.jpl.nasa.gov/sats/elem/
 *
 * [JPL Phys] Planetary Satellite Physical Parameters
 *            https://ssd.jpl.nasa.gov/sats/phys_par/
 *
 * Periods, semi-major axes, inclinations, eccentricities and sizes
 * shown in the fact panel come from the NASA fact sheets. Animation
 * uses those periods and sizes together with JPL mean elements
 * (ω, M, node, and the sheet-scale e / i) at J2000 so the starting
 * orientation is documented. Mean elements are not a high-precision
 * ephemeris.
 *
 * Visual scale
 * ------------
 * Planet sizes in this scene are already compressed, so a true
 * moon/planet radius ratio would make most moons hard to click.
 * Large moons are drawn near the Moon's visual size, scaled by real
 * radius and capped so they stay clearly smaller than their planet.
 * Mid-sized moons have a modest floor. Phobos and Deimos are enlarged
 * enough to find next to Mars, but stay much smaller than Mars
 * (visual radius 0.36) and the Moon (0.15).
 *
 * Visual orbits are logarithmically compressed per system so the
 * innermost moon clears the visual planet (and rings), relative order
 * is preserved, and the set still fits inside a typical planet-focus
 * camera frame. Iapetus stays the outermost Saturnian moon. Periods
 * remain the real ones.
 */

import { findPlanet, type MoonId, type PlanetId } from './bodies'

export type MoonDef = {
  id: MoonId
  parentId: PlanetId
  /** Short label used in the scene, e.g. 火卫一 */
  nameZh: string
  /** Fact-panel title, e.g. 火卫一（福波斯） */
  nameZhFull: string
  nameEn: string
  /** Mean radius, km */
  meanRadiusKm: number
  /** Optional NASA triaxial radii (km): sub-planetary, along-orbit, polar */
  triaxialRadiiKm?: [number, number, number]
  /** Sidereal orbital period, days [NASA FS] */
  siderealOrbitDays: number
  /**
   * Sidereal rotation period, days. Equal to the orbital period when
   * tidally locked. Null when the NASA sheet does not list a period.
   */
  siderealRotationDays: number | null
  tidallyLocked: boolean
  eccentricity: number
  /** Inclination of the orbit to the parent's equatorial / Laplace plane, deg */
  inclinationDeg: number
  /** J2000 argument of periapsis, deg [JPL Elem] */
  argumentPeriDeg: number
  /** J2000 mean anomaly, deg [JPL Elem] */
  meanAnomalyDeg: number
  /** J2000 longitude of the ascending node, deg [JPL Elem] */
  longitudeNodeDeg: number
  /** Semi-major axis, km [NASA FS] */
  semiMajorKm: number
  /** Optional fact-panel note for the official SMA (e.g. barycentric). */
  semiMajorNote?: string
  color: string
  /** Equirectangular map in /public; omit for a procedural material */
  texture?: string
  visualRadius: number
  visualOrbitRadius: number
}


/** Official Pluto–Charon separation (mean distance from Pluto), km [NASA Pluto FS]. */
export const PLUTO_CHARON_SEPARATION_KM = 19_596
export const PLUTO_EQUATORIAL_RADIUS_KM = 1188
export const PLUTO_MASS_KG = 1.303e22
export const CHARON_MASS_KG = 1.586e21

const PLUTO_CHARON_MASS = PLUTO_MASS_KG + CHARON_MASS_KG
/** Pluto's distance from the system barycenter, km. */
export const PLUTO_BARYCENTER_OFFSET_KM =
  (PLUTO_CHARON_SEPARATION_KM * CHARON_MASS_KG) / PLUTO_CHARON_MASS
/** Charon's distance from the system barycenter, used for animation only. */
export const CHARON_BARYCENTER_OFFSET_KM =
  (PLUTO_CHARON_SEPARATION_KM * PLUTO_MASS_KG) / PLUTO_CHARON_MASS

/** Scene units per km inside the Pluto system, locked to Pluto's visual globe. */
export function plutoSystemVisualPerKm(): number {
  const pluto = findPlanet('pluto')
  return (pluto?.visualRadius ?? 0.16) / PLUTO_EQUATORIAL_RADIUS_KM
}

export function plutoBarycenterVisualRadius(): number {
  return PLUTO_BARYCENTER_OFFSET_KM * plutoSystemVisualPerKm()
}

const PLUTO_VIS_PER_KM = 0.16 / PLUTO_EQUATORIAL_RADIUS_KM

export const MOONS: MoonDef[] = [
  // ——— Mars (required despite tiny size) ———
  {
    id: 'phobos',
    parentId: 'mars',
    nameZh: '火卫一',
    nameZhFull: '火卫一（福波斯）',
    nameEn: 'Phobos',
    meanRadiusKm: 11.08,
    triaxialRadiiKm: [13.0, 11.4, 9.1],
    siderealOrbitDays: 0.31891,
    siderealRotationDays: 0.31891,
    tidallyLocked: true,
    eccentricity: 0.0151,
    inclinationDeg: 1.08,
    argumentPeriDeg: 216.3,
    meanAnomalyDeg: 189.7,
    longitudeNodeDeg: 169.2,
    semiMajorKm: 9378,
    color: '#8a7a6c',
    texture: '/textures/phobos.jpg',
    visualRadius: 0.048,
    visualOrbitRadius: 0.52,
  },
  {
    id: 'deimos',
    parentId: 'mars',
    nameZh: '火卫二',
    nameZhFull: '火卫二（得摩斯）',
    nameEn: 'Deimos',
    meanRadiusKm: 6.2,
    triaxialRadiiKm: [7.8, 6.0, 5.1],
    siderealOrbitDays: 1.26244,
    siderealRotationDays: 1.26244,
    tidallyLocked: true,
    eccentricity: 0.0005,
    inclinationDeg: 1.79,
    argumentPeriDeg: 0.0,
    meanAnomalyDeg: 205.0,
    longitudeNodeDeg: 54.3,
    semiMajorKm: 23459,
    color: '#9a8b7a',
    texture: '/textures/deimos.jpg',
    visualRadius: 0.036,
    visualOrbitRadius: 1.05,
  },

  // ——— Jupiter: Galilean moons only ———
  {
    id: 'io',
    parentId: 'jupiter',
    nameZh: '木卫一',
    nameZhFull: '木卫一（伊奥）',
    nameEn: 'Io',
    meanRadiusKm: 1821.5,
    siderealOrbitDays: 1.769138,
    siderealRotationDays: 1.769138,
    tidallyLocked: true,
    eccentricity: 0.004,
    inclinationDeg: 0.04,
    argumentPeriDeg: 49.1,
    meanAnomalyDeg: 330.9,
    longitudeNodeDeg: 0.0,
    semiMajorKm: 421_800,
    color: '#e8c45a',
    texture: '/textures/io.jpg',
    visualRadius: 0.14,
    visualOrbitRadius: 1.75,
  },
  {
    id: 'europa',
    parentId: 'jupiter',
    nameZh: '木卫二',
    nameZhFull: '木卫二（欧罗巴）',
    nameEn: 'Europa',
    meanRadiusKm: 1560.8,
    siderealOrbitDays: 3.551181,
    siderealRotationDays: 3.551181,
    tidallyLocked: true,
    eccentricity: 0.009,
    inclinationDeg: 0.47,
    argumentPeriDeg: 45.0,
    meanAnomalyDeg: 345.4,
    longitudeNodeDeg: 184.0,
    semiMajorKm: 671_100,
    color: '#d9c9a0',
    texture: '/textures/europa.jpg',
    visualRadius: 0.12,
    visualOrbitRadius: 2.38,
  },
  {
    id: 'ganymede',
    parentId: 'jupiter',
    nameZh: '木卫三',
    nameZhFull: '木卫三（加尼梅德）',
    nameEn: 'Ganymede',
    meanRadiusKm: 2631.2,
    siderealOrbitDays: 7.154553,
    siderealRotationDays: 7.154553,
    tidallyLocked: true,
    eccentricity: 0.001,
    inclinationDeg: 0.18,
    argumentPeriDeg: 198.3,
    meanAnomalyDeg: 324.8,
    longitudeNodeDeg: 58.5,
    semiMajorKm: 1_070_400,
    color: '#b7a48a',
    texture: '/textures/ganymede.jpg',
    visualRadius: 0.18,
    visualOrbitRadius: 3.11,
  },
  {
    id: 'callisto',
    parentId: 'jupiter',
    nameZh: '木卫四',
    nameZhFull: '木卫四（卡利斯托）',
    nameEn: 'Callisto',
    meanRadiusKm: 2410.3,
    siderealOrbitDays: 16.689017,
    siderealRotationDays: 16.689017,
    tidallyLocked: true,
    eccentricity: 0.007,
    inclinationDeg: 0.19,
    argumentPeriDeg: 43.8,
    meanAnomalyDeg: 87.4,
    longitudeNodeDeg: 309.1,
    semiMajorKm: 1_882_700,
    color: '#8a7d70',
    texture: '/textures/callisto.jpg',
    visualRadius: 0.17,
    visualOrbitRadius: 4.4,
  },

  // ——— Saturn: major mid-sized icy moons + Titan. Skip Hyperion, Phoebe. ———
  {
    id: 'mimas',
    parentId: 'saturn',
    nameZh: '土卫一',
    nameZhFull: '土卫一（米玛斯）',
    nameEn: 'Mimas',
    meanRadiusKm: 198.2,
    triaxialRadiiKm: [208, 197, 191],
    siderealOrbitDays: 0.9424218,
    siderealRotationDays: 0.9424218,
    tidallyLocked: true,
    eccentricity: 0.0202,
    inclinationDeg: 1.53,
    argumentPeriDeg: 160.4,
    meanAnomalyDeg: 275.3,
    longitudeNodeDeg: 66.2,
    semiMajorKm: 185_520,
    color: '#d8d4cc',
    visualRadius: 0.038,
    visualOrbitRadius: 3.0,
  },
  {
    id: 'enceladus',
    parentId: 'saturn',
    nameZh: '土卫二',
    nameZhFull: '土卫二（恩克拉多斯）',
    nameEn: 'Enceladus',
    meanRadiusKm: 252.1,
    triaxialRadiiKm: [257, 251, 248],
    siderealOrbitDays: 1.370218,
    siderealRotationDays: 1.370218,
    tidallyLocked: true,
    eccentricity: 0.0045,
    inclinationDeg: 0.0,
    argumentPeriDeg: 119.5,
    meanAnomalyDeg: 57.0,
    longitudeNodeDeg: 0.0,
    semiMajorKm: 238_020,
    color: '#f2f6fb',
    texture: '/textures/enceladus.jpg',
    visualRadius: 0.042,
    visualOrbitRadius: 3.32,
  },
  {
    id: 'tethys',
    parentId: 'saturn',
    nameZh: '土卫三',
    nameZhFull: '土卫三（特提斯）',
    nameEn: 'Tethys',
    meanRadiusKm: 531.1,
    triaxialRadiiKm: [538, 528, 526],
    siderealOrbitDays: 1.887802,
    siderealRotationDays: 1.887802,
    tidallyLocked: true,
    eccentricity: 0.0,
    inclinationDeg: 1.86,
    argumentPeriDeg: 335.3,
    meanAnomalyDeg: 0.0,
    longitudeNodeDeg: 273.0,
    semiMajorKm: 294_660,
    color: '#e6e4dc',
    texture: '/textures/tethys.jpg',
    visualRadius: 0.055,
    visualOrbitRadius: 3.6,
  },
  {
    id: 'dione',
    parentId: 'saturn',
    nameZh: '土卫四',
    nameZhFull: '土卫四（狄俄涅）',
    nameEn: 'Dione',
    meanRadiusKm: 561.4,
    triaxialRadiiKm: [563, 561, 560],
    siderealOrbitDays: 2.736915,
    siderealRotationDays: 2.736915,
    tidallyLocked: true,
    eccentricity: 0.0022,
    inclinationDeg: 0.02,
    argumentPeriDeg: 116.0,
    meanAnomalyDeg: 212.0,
    longitudeNodeDeg: 0.0,
    semiMajorKm: 377_400,
    color: '#ddd8d0',
    texture: '/textures/dione.jpg',
    visualRadius: 0.055,
    visualOrbitRadius: 3.94,
  },
  {
    id: 'rhea',
    parentId: 'saturn',
    nameZh: '土卫五',
    nameZhFull: '土卫五（瑞亚）',
    nameEn: 'Rhea',
    meanRadiusKm: 763.5,
    triaxialRadiiKm: [765, 763, 762],
    siderealOrbitDays: 4.5175,
    siderealRotationDays: 4.5175,
    tidallyLocked: true,
    eccentricity: 0.001,
    inclinationDeg: 0.35,
    argumentPeriDeg: 44.3,
    meanAnomalyDeg: 31.5,
    longitudeNodeDeg: 133.7,
    semiMajorKm: 527_040,
    color: '#d0cbc3',
    texture: '/textures/rhea.jpg',
    visualRadius: 0.07,
    visualOrbitRadius: 4.42,
  },
  {
    id: 'titan',
    parentId: 'saturn',
    nameZh: '土卫六',
    nameZhFull: '土卫六（泰坦）',
    nameEn: 'Titan',
    meanRadiusKm: 2575,
    siderealOrbitDays: 15.945421,
    siderealRotationDays: 15.945421,
    tidallyLocked: true,
    eccentricity: 0.0292,
    inclinationDeg: 0.33,
    argumentPeriDeg: 78.3,
    meanAnomalyDeg: 11.7,
    longitudeNodeDeg: 78.6,
    semiMajorKm: 1_221_870,
    color: '#d4924a',
    texture: '/textures/titan.jpg',
    visualRadius: 0.18,
    visualOrbitRadius: 5.68,
  },
  {
    id: 'iapetus',
    parentId: 'saturn',
    nameZh: '土卫八',
    nameZhFull: '土卫八（伊阿珀托斯）',
    nameEn: 'Iapetus',
    meanRadiusKm: 734.3,
    triaxialRadiiKm: [746, 746, 712],
    siderealOrbitDays: 79.330183,
    siderealRotationDays: 79.330183,
    tidallyLocked: true,
    eccentricity: 0.0283,
    inclinationDeg: 14.72,
    argumentPeriDeg: 254.5,
    meanAnomalyDeg: 74.8,
    longitudeNodeDeg: 86.5,
    semiMajorKm: 3_560_850,
    color: '#c4b8a4',
    texture: '/textures/iapetus.jpg',
    visualRadius: 0.07,
    visualOrbitRadius: 7.2,
  },

  // ——— Uranus: five major moons ———
  {
    id: 'miranda',
    parentId: 'uranus',
    nameZh: '天卫五',
    nameZhFull: '天卫五（米兰达）',
    nameEn: 'Miranda',
    meanRadiusKm: 235.8,
    triaxialRadiiKm: [240, 234.2, 232.9],
    siderealOrbitDays: 1.413479,
    siderealRotationDays: 1.413479,
    tidallyLocked: true,
    eccentricity: 0.0013,
    inclinationDeg: 4.34,
    argumentPeriDeg: 154.8,
    meanAnomalyDeg: 73.0,
    longitudeNodeDeg: 100.9,
    semiMajorKm: 129_900,
    color: '#c8c3b8',
    visualRadius: 0.04,
    visualOrbitRadius: 3.58,
  },
  {
    id: 'ariel',
    parentId: 'uranus',
    nameZh: '天卫一',
    nameZhFull: '天卫一（阿里埃尔）',
    nameEn: 'Ariel',
    meanRadiusKm: 578.9,
    siderealOrbitDays: 2.520379,
    siderealRotationDays: 2.520379,
    tidallyLocked: true,
    eccentricity: 0.0012,
    inclinationDeg: 0.04,
    argumentPeriDeg: 9.6,
    meanAnomalyDeg: 193.5,
    longitudeNodeDeg: 0.0,
    semiMajorKm: 190_900,
    color: '#c5c0b6',
    visualRadius: 0.055,
    visualOrbitRadius: 3.86,
  },
  {
    id: 'umbriel',
    parentId: 'uranus',
    nameZh: '天卫二',
    nameZhFull: '天卫二（翁布里埃尔）',
    nameEn: 'Umbriel',
    meanRadiusKm: 584.7,
    siderealOrbitDays: 4.144176,
    siderealRotationDays: 4.144176,
    tidallyLocked: true,
    eccentricity: 0.0039,
    inclinationDeg: 0.13,
    argumentPeriDeg: 183.4,
    meanAnomalyDeg: 253.0,
    longitudeNodeDeg: 174.8,
    semiMajorKm: 266_000,
    color: '#7a756c',
    visualRadius: 0.055,
    visualOrbitRadius: 4.12,
  },
  {
    id: 'titania',
    parentId: 'uranus',
    nameZh: '天卫三',
    nameZhFull: '天卫三（泰坦妮娅）',
    nameEn: 'Titania',
    meanRadiusKm: 788.9,
    siderealOrbitDays: 8.705867,
    siderealRotationDays: 8.705867,
    tidallyLocked: true,
    eccentricity: 0.0011,
    inclinationDeg: 0.08,
    argumentPeriDeg: 184.0,
    meanAnomalyDeg: 68.1,
    longitudeNodeDeg: 29.5,
    semiMajorKm: 436_300,
    color: '#b9b4aa',
    visualRadius: 0.07,
    visualOrbitRadius: 4.54,
  },
  {
    id: 'oberon',
    parentId: 'uranus',
    nameZh: '天卫四',
    nameZhFull: '天卫四（奥伯龙）',
    nameEn: 'Oberon',
    meanRadiusKm: 761.4,
    siderealOrbitDays: 13.463234,
    siderealRotationDays: 13.463234,
    tidallyLocked: true,
    eccentricity: 0.0014,
    inclinationDeg: 0.07,
    argumentPeriDeg: 132.2,
    meanAnomalyDeg: 143.6,
    longitudeNodeDeg: 76.8,
    semiMajorKm: 583_500,
    color: '#a8a39a',
    visualRadius: 0.07,
    visualOrbitRadius: 4.9,
  },

  // ——— Neptune: Triton; Proteus meets the ~400 km cutoff ———
  {
    id: 'proteus',
    parentId: 'neptune',
    nameZh: '海卫八',
    nameZhFull: '海卫八（普罗透斯）',
    nameEn: 'Proteus',
    meanRadiusKm: 210,
    triaxialRadiiKm: [220, 208, 202],
    siderealOrbitDays: 1.122315,
    siderealRotationDays: null,
    tidallyLocked: false,
    eccentricity: 0.0004,
    inclinationDeg: 0.04,
    argumentPeriDeg: 357.2,
    meanAnomalyDeg: 297.4,
    longitudeNodeDeg: 355.5,
    semiMajorKm: 117_647,
    color: '#6e6a66',
    visualRadius: 0.04,
    visualOrbitRadius: 1.05,
  },
  {
    id: 'triton',
    parentId: 'neptune',
    nameZh: '海卫一',
    nameZhFull: '海卫一（特里同）',
    nameEn: 'Triton',
    meanRadiusKm: 1353.4,
    siderealOrbitDays: 5.876854,
    siderealRotationDays: 5.876854,
    tidallyLocked: true,
    eccentricity: 0.000016,
    inclinationDeg: 157.345,
    argumentPeriDeg: 0.0,
    meanAnomalyDeg: 63.0,
    longitudeNodeDeg: 177.7,
    semiMajorKm: 354_760,
    color: '#c5d0d4',
    texture: '/textures/triton.jpg',
    visualRadius: 0.12,
    visualOrbitRadius: 2.7,
  },

  // ——— Pluto (dwarf planet). Small-moon i / e used only for animation
  // come from published barycentric solutions (PDS Ring-Moon Node /
  // Brozovic et al. 2015); the NASA sheet does not list them, so they
  // are omitted from the fact panel. Official SMAs are barycentric
  // except Charon's published "mean distance from Pluto".
  {
    id: 'charon',
    parentId: 'pluto',
    nameZh: '卡戎',
    nameZhFull: '冥卫一（卡戎）',
    nameEn: 'Charon',
    meanRadiusKm: 606,
    siderealOrbitDays: 6.3872,
    siderealRotationDays: 6.3872,
    tidallyLocked: true,
    eccentricity: 0.0,
    inclinationDeg: 0.00005,
    argumentPeriDeg: 0.0,
    meanAnomalyDeg: 0.0,
    longitudeNodeDeg: 0.0,
    semiMajorKm: 19_596,
    color: '#c5c0b8',
    texture: '/textures/charon.jpg',
    visualRadius: 606 * PLUTO_VIS_PER_KM,
    visualOrbitRadius: CHARON_BARYCENTER_OFFSET_KM * PLUTO_VIS_PER_KM,
  },
  {
    id: 'styx',
    parentId: 'pluto',
    nameZh: '斯蒂克斯',
    nameZhFull: '冥卫五（斯蒂克斯）',
    nameEn: 'Styx',
    meanRadiusKm: 5.25,
    siderealOrbitDays: 20.16,
    siderealRotationDays: 3.24,
    tidallyLocked: false,
    eccentricity: 0.00001,
    inclinationDeg: 0.0,
    argumentPeriDeg: 0.0,
    meanAnomalyDeg: 0.0,
    longitudeNodeDeg: 0.0,
    semiMajorKm: 42_413,
    semiMajorNote: '质心轨道半长轴',
    color: '#d8d4cc',
    visualRadius: 0.022,
    visualOrbitRadius: 42_413 * PLUTO_VIS_PER_KM,
  },
  {
    id: 'nix',
    parentId: 'pluto',
    nameZh: '尼克斯',
    nameZhFull: '冥卫二（尼克斯）',
    nameEn: 'Nix',
    meanRadiusKm: 18.6,
    triaxialRadiiKm: [24.2, 16.9, 15.7],
    siderealOrbitDays: 24.85,
    siderealRotationDays: 1.83,
    tidallyLocked: false,
    eccentricity: 0.0,
    inclinationDeg: 0.0,
    argumentPeriDeg: 0.0,
    meanAnomalyDeg: 0.0,
    longitudeNodeDeg: 0.0,
    semiMajorKm: 48_690,
    semiMajorNote: '质心轨道半长轴',
    color: '#ddd6cf',
    visualRadius: 0.032,
    visualOrbitRadius: 48_690 * PLUTO_VIS_PER_KM,
  },
  {
    id: 'kerberos',
    parentId: 'pluto',
    nameZh: '刻布罗斯',
    nameZhFull: '冥卫四（刻布罗斯）',
    nameEn: 'Kerberos',
    meanRadiusKm: 6.0,
    triaxialRadiiKm: [9.5, 5.0, 4.5],
    siderealOrbitDays: 32.17,
    siderealRotationDays: 5.31,
    tidallyLocked: false,
    eccentricity: 0.0,
    inclinationDeg: 0.4,
    argumentPeriDeg: 0.0,
    meanAnomalyDeg: 0.0,
    longitudeNodeDeg: 0.0,
    semiMajorKm: 57_750,
    semiMajorNote: '质心轨道半长轴',
    color: '#cfc8c0',
    visualRadius: 0.024,
    visualOrbitRadius: 57_750 * PLUTO_VIS_PER_KM,
  },
  {
    id: 'hydra',
    parentId: 'pluto',
    nameZh: '许德拉',
    nameZhFull: '冥卫三（许德拉）',
    nameEn: 'Hydra',
    meanRadiusKm: 20.24,
    triaxialRadiiKm: [31.0, 18.25, 14.65],
    siderealOrbitDays: 38.20,
    siderealRotationDays: 0.43,
    tidallyLocked: false,
    eccentricity: 0.00554,
    inclinationDeg: 0.3,
    argumentPeriDeg: 0.0,
    meanAnomalyDeg: 0.0,
    longitudeNodeDeg: 0.0,
    semiMajorKm: 64_721,
    semiMajorNote: '质心轨道半长轴',
    color: '#e0dbd4',
    visualRadius: 0.036,
    visualOrbitRadius: 64_721 * PLUTO_VIS_PER_KM,
  },
]

const BY_ID = new Map(MOONS.map((moon) => [moon.id, moon]))

export function findMoon(id: string): MoonDef | undefined {
  return BY_ID.get(id as MoonId)
}

export function moonsOf(planetId: PlanetId): MoonDef[] {
  return MOONS.filter((moon) => moon.parentId === planetId)
}

export function isSceneMoonId(id: string): boolean {
  return BY_ID.has(id as MoonId)
}
