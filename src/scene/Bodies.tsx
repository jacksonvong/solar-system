import { Line, useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import {
  BackSide,
  DoubleSide,
  Group,
  Quaternion,
  RingGeometry,
  SRGBColorSpace,
  Vector3,
  type Texture,
} from 'three'
import {
  elementsAt,
  sampleOrbitPoints,
} from '../astro/kepler'
import { J2000_JD, greenwichMeanSiderealTime } from '../astro/time'
import { BodyLabel } from './BodyLabel'
import { useMoonLabelsVisible } from './moonLabelVisibility'
import { Satellites } from './Satellites'
import { MOON, PLANETS, SUN, type PlanetDef } from '../data/bodies'
import {
  CHARON_BARYCENTER_OFFSET_KM,
  PLUTO_BARYCENTER_OFFSET_KM,
  findMoon,
} from '../data/moons'
import { simClock, useSimStore } from '../state/simStore'
import {
  moonOffset,
  planetPosition,
  planetVisualA,
  plutoGlobeOffset,
  earthPoleQuaternion,
  poleQuaternion,
  satelliteEquatorialOffset,
} from './positions'

function useColorMap(path: string): Texture {
  const texture = useTexture(path)
  useLayoutEffect(() => {
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
  }, [texture])
  return texture
}

function AxialSpin({
  periodDays,
  earth = false,
  children,
}: {
  periodDays: number
  /** Earth: spin angle is Greenwich sidereal time, so the prime meridian faces its real direction. */
  earth?: boolean
  children: ReactNode
}) {
  const ref = useRef<Group>(null)
  useFrame(() => {
    if (!ref.current) return
    if (earth) {
      ref.current.rotation.y = greenwichMeanSiderealTime(simClock.jd)
      return
    }
    const rate = (Math.PI * 2) / Math.abs(periodDays)
    ref.current.rotation.y = (simClock.jd - J2000_JD) * rate
  })
  return <group ref={ref}>{children}</group>
}

function TiltedGroup({
  I,
  Omega,
  obliquityDeg,
  earth = false,
  children,
}: {
  I: number
  Omega: number
  obliquityDeg: number
  /** Earth: pole points to the north celestial pole (ecliptic longitude 90°). */
  earth?: boolean
  children: ReactNode
}) {
  const q = useMemo(
    () =>
      earth
        ? earthPoleQuaternion(obliquityDeg, new Quaternion())
        : poleQuaternion(I, Omega, obliquityDeg, new Quaternion()),
    [I, Omega, obliquityDeg, earth],
  )
  return <group quaternion={q}>{children}</group>
}

/** Pluto's globe orbits the system barycenter, opposite Charon, in the equator frame. */
function PlutoBaryOffset({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null)
  const charon = findMoon('charon')

  useFrame(() => {
    if (!ref.current || !charon) return
    satelliteEquatorialOffset(charon, simClock.jd, ref.current.position)
    ref.current.position.multiplyScalar(-PLUTO_BARYCENTER_OFFSET_KM / CHARON_BARYCENTER_OFFSET_KM)
  })

  return <group ref={ref}>{children}</group>
}

/** World-frame counterpart of PlutoBaryOffset, for labels outside TiltedGroup. */
function PlutoLabelOffset({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null)

  useFrame(() => {
    if (!ref.current) return
    plutoGlobeOffset(simClock.jd, ref.current.position)
  })

  return <group ref={ref}>{children}</group>
}

function PlanetMesh({ planet, map }: { planet: PlanetDef; map: Texture }) {
  const flatten = planet.polarRadiusKm / planet.equatorialRadiusKm
  const focused = useSimStore((s) => s.focusedId === planet.id)
  const focusBody = useSimStore((s) => s.focusBody)

  const onSelect = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    focusBody(planet.id)
  }

  const pointerProps = {
    onClick: onSelect,
    onPointerOver: () => {
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      document.body.style.cursor = 'auto'
    },
  }

  return (
    <group {...pointerProps}>
      <mesh
        scale={[1, flatten, 1]}
      >
        <sphereGeometry args={[planet.visualRadius, 64, 48]} />
        {planet.id === 'pluto' ? (
          <meshBasicMaterial map={map} color="#ffffff" toneMapped={false} />
        ) : (
          <meshStandardMaterial
            map={map}
            roughness={0.85}
            metalness={0.02}
            emissive={focused ? planet.color : '#000000'}
            emissiveIntensity={focused ? 0.08 : 0}
          />
        )}
      </mesh>
      {planet.id === 'earth' ? (
        <mesh scale={[1.04, 1.04, 1.04]}>
          <sphereGeometry args={[planet.visualRadius, 32, 24]} />
          <meshBasicMaterial
            color="#7ec8ff"
            transparent
            opacity={0.11}
            side={BackSide}
            depthWrite={false}
          />
        </mesh>
      ) : null}
    </group>
  )
}

function PlanetRings({ planet }: { planet: PlanetDef }) {
  const ringDef = planet.rings
  const texture = useTexture(ringDef!.texture)
  const geometry = useMemo(() => {
    const inner = planet.visualRadius * ringDef!.innerRe
    const outer = planet.visualRadius * ringDef!.outerRe
    const geo = new RingGeometry(inner, outer, 256)
    const pos = geo.attributes.position
    const uv = geo.attributes.uv
    const span = outer - inner
    // RingGeometry's default UVs are a planar projection, not radial.
    // Remap u to (r - inner) / (outer - inner) so a 1D ring slice
    // (Saturn A/B/C + Cassini, Uranus's narrow ringlets) stays concentric.
    for (let i = 0; i < uv.count; i += 1) {
      const r = Math.hypot(pos.getX(i), pos.getY(i))
      uv.setXY(i, (r - inner) / span, 0.5)
    }
    uv.needsUpdate = true
    return geo
  }, [planet.visualRadius, ringDef])

  useLayoutEffect(() => {
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
  }, [texture])

  const color = ringDef?.color ?? '#d8c7a6'
  const emissive = ringDef?.emissive
  const emissiveIntensity = ringDef?.emissiveIntensity ?? 0

  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
      <meshStandardMaterial
        map={texture}
        transparent
        side={DoubleSide}
        depthWrite={false}
        roughness={emissive ? 0.72 : 0.95}
        metalness={0.05}
        color={color}
        emissive={emissive ?? '#000000'}
        emissiveMap={emissive ? texture : undefined}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  )
}

function PlanetBody({ planet }: { planet: PlanetDef }) {
  const map = useColorMap(planet.texture)
  const group = useRef<Group>(null)
  const showLabels = useSimStore((s) => s.showLabels)
  const el0 = useMemo(() => elementsAt(simClock.jd, planet.kepler), [planet])

  useFrame(() => {
    if (!group.current) return
    planetPosition(planet, simClock.jd, group.current.position)
  })

  return (
    <group ref={group}>
      <TiltedGroup
        I={el0.I}
        Omega={el0.Omega}
        obliquityDeg={planet.obliquityDeg}
        earth={planet.id === 'earth'}
      >
        {planet.id === 'pluto' ? (
          <PlutoBaryOffset>
            <AxialSpin periodDays={planet.siderealRotationDays}>
              <PlanetMesh planet={planet} map={map} />
            </AxialSpin>
          </PlutoBaryOffset>
        ) : (
          <AxialSpin periodDays={planet.siderealRotationDays} earth={planet.id === 'earth'}>
            <PlanetMesh planet={planet} map={map} />
          </AxialSpin>
        )}
        {planet.rings ? <PlanetRings planet={planet} /> : null}
      </TiltedGroup>
      {planet.id === 'pluto' ? (
        <PlutoLabelOffset>
          <BodyLabel
            id={planet.id}
            color={planet.color}
            radius={planet.visualRadius}
            visible={showLabels}
          />
        </PlutoLabelOffset>
      ) : (
        <BodyLabel
          id={planet.id}
          color={planet.color}
          radius={
            planet.visualRadius *
            (planet.rings ? planet.rings.outerRe * 0.55 : 1)
          }
          visible={showLabels}
        />
      )}
    </group>
  )
}

function MoonBody() {
  const map = useColorMap(MOON.texture)
  const group = useRef<Group>(null)
  const face = useRef<Group>(null)
  const showMoon = useSimStore((s) => s.showMoon)
  const focusBody = useSimStore((s) => s.focusBody)
  const moonLabelsVisible = useMoonLabelsVisible('earth')
  const earthPos = useRef(new Vector3())
  const offset = useRef(new Vector3())
  const moonVisible = showMoon

  useFrame(() => {
    if (!group.current || !moonVisible) return
    const earth = PLANETS.find((p) => p.id === 'earth')!
    planetPosition(earth, simClock.jd, earthPos.current)
    moonOffset(simClock.jd, offset.current)
    group.current.position.copy(earthPos.current).add(offset.current)
    if (face.current) {
      face.current.lookAt(earthPos.current)
    }
  })

  if (!moonVisible) return null

  return (
    <group ref={group}>
      <group ref={face}>
        <mesh
          onClick={(e) => {
            e.stopPropagation()
            focusBody('moon')
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto'
          }}
        >
          <sphereGeometry args={[MOON.visualRadius, 48, 32]} />
          <meshStandardMaterial map={map} roughness={1} metalness={0} />
        </mesh>
      </group>
      <BodyLabel
        id="moon"
        color={MOON.color}
        radius={MOON.visualRadius}
        visible={moonLabelsVisible}
      />
    </group>
  )
}

function OrbitPaths() {
  const showOrbits = useSimStore((s) => s.showOrbits)
  const showMoon = useSimStore((s) => s.showMoon)
  const paths = useMemo(
    () =>
      PLANETS.map((planet) => {
        const el = elementsAt(simClock.jd, planet.kepler)
        return {
          id: planet.id,
          color: planet.color,
          points: sampleOrbitPoints(el, planetVisualA(planet), 512),
        }
      }),
    [],
  )

  const moonPath = useMemo(() => {
    const I = (MOON.inclinationDeg * Math.PI) / 180
    const Omega = (MOON.longitudeNodeDeg * Math.PI) / 180
    const omega = ((MOON.longitudePeriDeg - MOON.longitudeNodeDeg) * Math.PI) / 180
    return sampleOrbitPoints(
      { a: MOON.visualOrbitRadius, e: MOON.eccentricity, I, Omega, omega, M: 0 },
      MOON.visualOrbitRadius,
      180,
    )
  }, [])

  const earthRef = useRef<Group>(null)
  useFrame(() => {
    if (!earthRef.current) return
    const earth = PLANETS.find((p) => p.id === 'earth')!
    planetPosition(earth, simClock.jd, earthRef.current.position)
  })

  const showMoonOrbit = showMoon
  if (!showOrbits) return null

  return (
    <group>
      {showOrbits
        ? paths.map((path) => (
            <Line
              key={path.id}
              points={path.points}
              color={path.color}
              transparent
              opacity={0.18}
              lineWidth={1}
            />
          ))
        : null}
      {showMoonOrbit ? (
        <group ref={earthRef}>
          <Line
            points={moonPath}
            color={MOON.color}
            transparent
            opacity={0.16}
            lineWidth={1}
          />
        </group>
      ) : null}
    </group>
  )
}

function SunBody() {
  const map = useColorMap(SUN.texture)
  const showLabels = useSimStore((s) => s.showLabels)
  const focusBody = useSimStore((s) => s.focusBody)

  return (
    <group>
      <pointLight color="#fff4d5" intensity={95} distance={0} decay={1.15} />
      <TiltedGroup I={0} Omega={0} obliquityDeg={SUN.obliquityDeg}>
        <AxialSpin periodDays={SUN.siderealRotationDays}>
          <mesh
            onClick={(e) => {
              e.stopPropagation()
              focusBody('sun')
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto'
            }}
          >
            <sphereGeometry args={[SUN.visualRadius, 64, 48]} />
            <meshBasicMaterial map={map} toneMapped={false} color="#fff1c8" />
          </mesh>
        </AxialSpin>
      </TiltedGroup>
      <BodyLabel id="sun" color={SUN.color} radius={SUN.visualRadius} visible={showLabels} />
    </group>
  )
}

export function Bodies() {
  return (
    <group>
      <SunBody />
      <OrbitPaths />
      {PLANETS.map((planet) => (
        <PlanetBody key={planet.id} planet={planet} />
      ))}
      <MoonBody />
      <Satellites />
    </group>
  )
}

