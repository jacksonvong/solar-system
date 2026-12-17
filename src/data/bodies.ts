/**
 * Solar-system physical and orbital data used by the visualization.
 *
 * Periods, directions, axial tilts, inclinations and eccentricities are
 * real published values. Linear distances and radii are compressed for
 * a readable viewport (see visual scale fields and README).
 *
 * Sources
 * -------
 * [JPL Phys]  https://ssd.jpl.nasa.gov/planets/phys_par.html
 *             Sidereal rotation / orbital periods and equatorial radii.
 *             Rotation periods from IAU/IAG WGCCRE 2006 (Seidelmann et al. 2007);
 *             radii from IAU/IAG WGCCRE 2015 (Archinal et al. 2018);
 *             sidereal orbital periods from the Explanatory Supplement
 *             to the Astronomical Almanac (Seidelmann 1992).
 *
 * [JPL Approx] https://ssd.jpl.nasa.gov/planets/approx_pos.html
 *             Keplerian elements and century rates, mean ecliptic and
 *             equinox of J2000, valid 1800–2050 (Standish / JPL).
 *
 * [NASA FS]   NSSDCA Planetary Fact Sheets
 *             https://nssdc.gsfc.nasa.gov/planetary/planetfact.html
 *             Obliquity, polar radii, Sun parameters, Moon parameters.
 *             Individual sheets: sun, mercury, venus, earth, moon, mars,
 *             jupiter, saturn, uranus, neptune, pluto fact sheets.
 *
 * [IAU 2015]  IAU Resolution B3 (2015): nominal solar radius 695 700 km.
 */

export type PlanetId =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'pluto'

export type MoonId =
  | 'moon'
  | 'phobos'
  | 'deimos'
  | 'io'
  | 'europa'
  | 'ganymede'
  | 'callisto'
  | 'mimas'
  | 'enceladus'
  | 'tethys'
  | 'dione'
  | 'rhea'
  | 'titan'
  | 'iapetus'
  | 'miranda'
  | 'ariel'
  | 'umbriel'
  | 'titania'
  | 'oberon'
  | 'triton'
  | 'proteus'
  | 'charon'
  | 'styx'
  | 'nix'
  | 'kerberos'
  | 'hydra'

export type BodyId = 'sun' | PlanetId | MoonId

export type KeplerElements = {
  /** Semi-major axis at J2000, AU */
  a0: number
  /** AU / century */
  da: number
  /** Eccentricity at J2000 (dimensionless; JPL table header says "rad") */
  e0: number
  de: number
  /** Inclination at J2000, degrees */
  I0: number
  dI: number
  /** Mean longitude at J2000, degrees */
  L0: number
  dL: number
  /** Longitude of perihelion at J2000, degrees */
  varpi0: number
  dvarpi: number
  /** Longitude of the ascending node at J2000, degrees */
  Omega0: number
  dOmega: number
}

export type PlanetDef = {
  id: PlanetId
  nameZh: string
  nameEn: string
  /** Equatorial radius, km [JPL Phys] */
  equatorialRadiusKm: number
  /** Polar radius, km [NASA FS] */
  polarRadiusKm: number
  /** Sidereal orbital period, Julian years [JPL Phys] */
  siderealOrbitYears: number
  /**
   * Sidereal rotation period, days [JPL Phys].
   * A negative value means retrograde rotation in the source tables
   * (Venus, Uranus). See the spin note on SUN / planet rendering:
   * official obliquity already encodes the orientation of the pole
   * (Venus 177.36°, Uranus 97.77°), so the mesh spins right-handed
   * around +Y (texture north) at |period|.
   */
  siderealRotationDays: number
  /** Obliquity to the orbit (Sun: to the ecliptic), degrees [NASA FS] */
  obliquityDeg: number
  /** Dwarf planet (Pluto). Not one of the eight planets. */
  dwarfPlanet?: boolean
  /** Accent color for UI and orbit traces */
  color: string
  texture: string
  /** Compressed visual radius in scene units */
  visualRadius: number
  kepler: KeplerElements
  rings?: {
    /** Inner / outer edge in units of the planet's equatorial radius */
    innerRe: number
    outerRe: number
    texture: string
    /** Multiplies the ring map. Bright cream for icy rings; muted gray for dark ones. */
    color?: string
    /**
     * Optional unlit lift (the ring map is also used as emissiveMap) so rings
     * stay visible when the Sun sits only a few degrees above the ring plane.
     * Leave unset for dark rings such as Uranus.
     */
    emissive?: string
    emissiveIntensity?: number
  }
}

/**
 * Visual scale: Earth sits at 10 scene units, other semi-major axes follow
 * a^0.65 so order and rough spacing stay correct while Neptune still fits
 * in the default camera view. Sizes are independently compressed so every
 * planet is identifiable and the Sun is clearly larger, without swallowing
 * Mercury's orbit.
 */
export const VISUAL_DISTANCE_POWER = 0.65
export const VISUAL_EARTH_ORBIT = 10

export const SUN = {
  id: 'sun' as const,
  nameZh: '太阳',
  nameEn: 'Sun',
  /** Volumetric mean / nominal solar radius [IAU 2015] [NASA FS] */
  equatorialRadiusKm: 695_700,
  polarRadiusKm: 695_700,
  /**
   * Adopted sidereal rotation at 16° latitude: 609.12 h = 25.38 d [NASA FS].
   * Real solar rotation is differential with latitude.
   */
  siderealRotationDays: 609.12 / 24,
  /** Obliquity to the ecliptic [NASA FS] */
  obliquityDeg: 7.25,
  color: '#ffd36a',
  texture: '/textures/sun.jpg',
  visualRadius: 3.2,
}

/**
 * JPL "Approximate Positions of the Planets" Table 1 (1800–2050),
 * mean ecliptic and equinox of J2000. Rates are per Julian century.
 */
export const PLANETS: PlanetDef[] = [
  {
    id: 'mercury',
    nameZh: '水星',
    nameEn: 'Mercury',
    equatorialRadiusKm: 2440.53,
    polarRadiusKm: 2438.3,
    siderealOrbitYears: 0.2408467,
    siderealRotationDays: 58.6462,
    obliquityDeg: 0.034,
    color: '#b9b3aa',
    texture: '/textures/mercury.jpg',
    visualRadius: 0.28,
    kepler: {
      a0: 0.38709927,
      da: 0.00000037,
      e0: 0.20563593,
      de: 0.00001906,
      I0: 7.00497902,
      dI: -0.00594749,
      L0: 252.2503235,
      dL: 149472.67411175,
      varpi0: 77.45779628,
      dvarpi: 0.16047689,
      Omega0: 48.33076593,
      dOmega: -0.12534081,
    },
  },
  {
    id: 'venus',
    nameZh: '金星',
    nameEn: 'Venus',
    equatorialRadiusKm: 6051.8,
    polarRadiusKm: 6051.8,
    siderealOrbitYears: 0.61519726,
    siderealRotationDays: -243.018,
    obliquityDeg: 177.36,
    color: '#e8cda0',
    texture: '/textures/venus.jpg',
    visualRadius: 0.48,
    kepler: {
      a0: 0.72333566,
      da: 0.0000039,
      e0: 0.00677672,
      de: -0.00004107,
      I0: 3.39467605,
      dI: -0.0007889,
      L0: 181.9790995,
      dL: 58517.81538729,
      varpi0: 131.60246718,
      dvarpi: 0.00268329,
      Omega0: 76.67984255,
      dOmega: -0.27769418,
    },
  },
  {
    id: 'earth',
    nameZh: '地球',
    nameEn: 'Earth',
    equatorialRadiusKm: 6378.1366,
    polarRadiusKm: 6356.8,
    siderealOrbitYears: 1.0000174,
    siderealRotationDays: 0.99726968,
    obliquityDeg: 23.44,
    color: '#6ba6ff',
    texture: '/textures/earth.jpg',
    visualRadius: 0.52,
    kepler: {
      a0: 1.00000261,
      da: 0.00000562,
      e0: 0.01671123,
      de: -0.00004392,
      I0: -0.00001531,
      dI: -0.01294668,
      L0: 100.46457166,
      dL: 35999.37244981,
      varpi0: 102.93768193,
      dvarpi: 0.32327364,
      Omega0: 0.0,
      dOmega: 0.0,
    },
  },
  {
    id: 'mars',
    nameZh: '火星',
    nameEn: 'Mars',
    equatorialRadiusKm: 3396.19,
    polarRadiusKm: 3376.2,
    siderealOrbitYears: 1.8808476,
    siderealRotationDays: 1.02595676,
    obliquityDeg: 25.19,
    color: '#d0714f',
    texture: '/textures/mars.jpg',
    visualRadius: 0.36,
    kepler: {
      a0: 1.52371034,
      da: 0.00001847,
      e0: 0.0933941,
      de: 0.00007882,
      I0: 1.84969142,
      dI: -0.00813131,
      L0: -4.55343205,
      dL: 19140.30268499,
      varpi0: -23.94362959,
      dvarpi: 0.44441088,
      Omega0: 49.55953891,
      dOmega: -0.29257343,
    },
  },
  {
    id: 'jupiter',
    nameZh: '木星',
    nameEn: 'Jupiter',
    equatorialRadiusKm: 71492,
    polarRadiusKm: 66854,
    siderealOrbitYears: 11.862615,
    siderealRotationDays: 0.41354,
    obliquityDeg: 3.13,
    color: '#d8b07a',
    texture: '/textures/jupiter.jpg',
    visualRadius: 1.45,
    kepler: {
      a0: 5.202887,
      da: -0.00011607,
      e0: 0.04838624,
      de: -0.00013253,
      I0: 1.30439695,
      dI: -0.00183714,
      L0: 34.39644051,
      dL: 3034.74612775,
      varpi0: 14.72847983,
      dvarpi: 0.21252668,
      Omega0: 100.47390909,
      dOmega: 0.20469106,
    },
  },
  {
    id: 'saturn',
    nameZh: '土星',
    nameEn: 'Saturn',
    equatorialRadiusKm: 60268,
    polarRadiusKm: 54364,
    siderealOrbitYears: 29.447498,
    siderealRotationDays: 0.44401,
    obliquityDeg: 26.73,
    color: '#e6d3a3',
    texture: '/textures/saturn.jpg',
    visualRadius: 1.22,
    /**
     * Main rings D-inner to A-outer, in units of Saturn's equatorial radius.
     * D ring inner ≈ 66 900 km, A ring outer ≈ 136 775 km
     * (NASA Saturnian Rings Fact Sheet).
     */
    rings: {
      innerRe: 66_900 / 60_268,
      outerRe: 136_775 / 60_268,
      texture: '/textures/saturn_rings.png',
      // Warm ice; the map itself is fairly dark, and the Sun only sits
      // ~27° above the ring plane, so a cream tint plus a modest emissive
      // lift keeps A/B/C and the Cassini Division readable.
      color: '#fff3dc',
      emissive: '#e8d2a8',
      emissiveIntensity: 0.42,
    },
    kepler: {
      a0: 9.53667594,
      da: -0.0012506,
      e0: 0.05386179,
      de: -0.00050991,
      I0: 2.48599187,
      dI: 0.00193609,
      L0: 49.95424423,
      dL: 1222.49362201,
      varpi0: 92.59887831,
      dvarpi: -0.41897216,
      Omega0: 113.66242448,
      dOmega: -0.28867794,
    },
  },
  {
    id: 'uranus',
    nameZh: '天王星',
    nameEn: 'Uranus',
    equatorialRadiusKm: 25559,
    polarRadiusKm: 24973,
    siderealOrbitYears: 84.016846,
    siderealRotationDays: -0.71833,
    obliquityDeg: 97.77,
    color: '#8fd4d8',
    texture: '/textures/uranus.jpg',
    visualRadius: 0.82,
    /**
     * All 13 known rings, from zeta's inward extension to mu's outer edge,
     * in units of Uranus's equatorial radius (25 559 km).
     *
     * Main rings 6–epsilon and the 2003 outer rings (nu = R/2003 U 2,
     * mu = R/2003 U 1): NASA Uranian Rings Fact Sheet.
     * Zeta is not on that sheet; mid-radius 39 600 km, width 3 500 km,
     * plus a 5 000 km inward extension, follow the USGS Gazetteer and
     * the PDS Ring-Moon Systems Node (Nicholson et al. 2018).
     *
     *   zeta inward  32 850 km
     *   mu outer     97 700 + 17 000/2 = 106 200 km
     */
    rings: {
      innerRe: 32_850 / 25_559,
      outerRe: 106_200 / 25_559,
      texture: '/textures/uranus_rings.png',
      // Neutral gray, well below Saturn's cream ice. A modest emissive
      // lift keeps the narrow, often edge-on rings readable without
      // turning them into a bright disk.
      color: '#e8e4dc',
      emissive: '#d4d0c8',
      emissiveIntensity: 0.26,
    },
    kepler: {
      a0: 19.18916464,
      da: -0.00196176,
      e0: 0.04725744,
      de: -0.00004397,
      I0: 0.77263783,
      dI: -0.00242939,
      L0: 313.23810451,
      dL: 428.48202785,
      varpi0: 170.9542763,
      dvarpi: 0.40805281,
      Omega0: 74.01692503,
      dOmega: 0.04240589,
    },
  },
  {
    id: 'neptune',
    nameZh: '海王星',
    nameEn: 'Neptune',
    equatorialRadiusKm: 24764,
    polarRadiusKm: 24341,
    siderealOrbitYears: 164.79132,
    siderealRotationDays: 0.67125,
    obliquityDeg: 28.32,
    color: '#4b70d6',
    texture: '/textures/neptune.jpg',
    visualRadius: 0.8,
    kepler: {
      a0: 30.06992276,
      da: 0.00026291,
      e0: 0.00859048,
      de: 0.00005105,
      I0: 1.77004347,
      dI: 0.00035372,
      L0: -55.12002969,
      dL: 218.45945325,
      varpi0: 44.96476227,
      dvarpi: -0.32241464,
      Omega0: 131.78422574,
      dOmega: -0.00508664,
    },
  },
  {
    // Dwarf planet. J2000 Keplerian elements from the NASA Pluto Fact Sheet
    // (century rates are not published there and are left at 0).
    id: 'pluto',
    nameZh: '冥王星',
    nameEn: 'Pluto',
    dwarfPlanet: true,
    equatorialRadiusKm: 1188,
    polarRadiusKm: 1188,
    siderealOrbitYears: 247.94,
    siderealRotationDays: -153.2928 / 24,
    obliquityDeg: 119.51,
    color: '#d2b48c',
    texture: '/textures/pluto.jpg',
    visualRadius: 0.16,
    kepler: {
      a0: 39.48168677,
      da: 0,
      e0: 0.24880766,
      de: 0,
      I0: 17.14175,
      dI: 0,
      L0: 238.92881,
      dL: 0,
      varpi0: 224.06676,
      dvarpi: 0,
      Omega0: 110.30347,
      dOmega: 0,
    },
  },
]

/**
 * Lunar parameters [NASA Moon Fact Sheet].
 * The visual orbital radius is enlarged; the real SMA is only ~60 Earth
 * radii and would sit inside Earth's visual sphere at this scale.
 */
export const MOON = {
  id: 'moon' as const,
  nameZh: '月球',
  nameEn: 'Moon',
  equatorialRadiusKm: 1737.4,
  polarRadiusKm: 1736.0,
  siderealOrbitDays: 27.321661,
  siderealRotationDays: 27.321661,
  eccentricity: 0.0549,
  /** Inclination of the orbit to the ecliptic */
  inclinationDeg: 5.145,
  /** Mean elements at J2000 (standard lunar mean elements). */
  longitudeNodeDeg: 125.04452,
  longitudePeriDeg: 83.3532465,
  meanLongitudeDeg: 218.3164477,
  color: '#c9c9c9',
  texture: '/textures/moon.jpg',
  visualRadius: 0.15,
  visualOrbitRadius: 1.45,
}

export const BODY_LIST: { id: BodyId; nameZh: string; nameEn: string; color: string }[] = [
  { id: 'sun', nameZh: SUN.nameZh, nameEn: SUN.nameEn, color: SUN.color },
  ...PLANETS.map((p) => ({ id: p.id, nameZh: p.nameZh, nameEn: p.nameEn, color: p.color })),
  { id: 'moon', nameZh: MOON.nameZh, nameEn: MOON.nameEn, color: MOON.color },
]

export function findPlanet(id: BodyId): PlanetDef | undefined {
  return PLANETS.find((p) => p.id === id)
}
