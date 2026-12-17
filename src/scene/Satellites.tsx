import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, useState, useEffect, type ReactNode } from 'react'
import {
  CanvasTexture,
  Color,
  Group,
  Quaternion,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Texture,
} from 'three'
import { elementsAt, sampleOrbitPoints } from '../astro/kepler'
import { PLANETS } from '../data/bodies'
import { MOONS, moonsOf, type MoonDef } from '../data/moons'
import { simClock, useSimStore } from '../state/simStore'
import { BodyLabel } from './BodyLabel'
import { useMoonLabelsVisible } from './moonLabelVisibility'
import {
  planetPosition,
  poleQuaternion,
  satelliteWorldOffset,
} from './positions'

function mulberry32(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashColor(color: string): number {
  let h = 2166136261
  for (let i = 0; i < color.length; i += 1) {
    h ^= color.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h
}

/** Tasteful cratered fallback used when a real map is missing or fails to load. */
export function createProceduralMoonTexture(color: string): CanvasTexture {
  const width = 1024
  const height = 512
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create moon canvas')

  const base = new Color(color)
  ctx.fillStyle = `#${base.getHexString()}`
  ctx.fillRect(0, 0, width, height)

  const rand = mulberry32(hashColor(color))
  for (let i = 0; i < 1800; i += 1) {
    const x = rand() * width
    const y = rand() * height
    const r = 0.6 + rand() * 2.2
    const shade = (rand() - 0.5) * 0.16
    const c = base.clone().offsetHSL(0, 0, shade)
    ctx.fillStyle = `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, 0.55)`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 48; i += 1) {
    const x = rand() * width
    const y = rand() * height
    const r = 4 + rand() * 18
    ctx.strokeStyle = `rgba(0,0,0,${0.12 + rand() * 0.2})`
    ctx.lineWidth = 1 + rand() * 1.5
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = `rgba(0,0,0,${0.06 + rand() * 0.1})`
    ctx.fill()
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

function textureUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
}

/**
 * Optional color map with a procedural fallback. Never uses drei's useTexture,
 * which can crash the scene if a file is missing (see Starfield).
 */
function useOptionalColorMap(path: string | undefined, fallbackColor: string): Texture {
  const fallback = useMemo(() => createProceduralMoonTexture(fallbackColor), [fallbackColor])
  const [map, setMap] = useState<Texture>(fallback)

  useEffect(() => {
    setMap(fallback)
    if (!path) return
    let cancelled = false
    let loaded: Texture | undefined
    const loader = new TextureLoader()
    loader.load(
      textureUrl(path),
      (texture) => {
        if (cancelled) {
          texture.dispose()
          return
        }
        texture.colorSpace = SRGBColorSpace
        texture.anisotropy = 8
        loaded = texture
        setMap(texture)
      },
      undefined,
      (error) => {
        console.warn('Moon texture failed, using procedural fallback:', path, error)
      },
    )
    return () => {
      cancelled = true
      loaded?.dispose()
    }
  }, [path, fallback])

  useLayoutEffect(() => () => fallback.dispose(), [fallback])
  return map
}

function triaxialScale(moon: MoonDef): [number, number, number] {
  const axes = moon.triaxialRadiiKm
  if (!axes) return [1, 1, 1]
  const mean = (axes[0] + axes[1] + axes[2]) / 3
  // lookAt points local -Z at the parent, so the sub-planetary axis is Z.
  const along = axes[1] / mean
  const polar = axes[2] / mean
  const sub = axes[0] / mean
  return [along, polar, sub]
}

function SatelliteMesh({ moon }: { moon: MoonDef }) {
  const map = useOptionalColorMap(moon.texture, moon.color)
  const focusBody = useSimStore((s) => s.focusBody)
  const focused = useSimStore((s) => s.focusedId === moon.id)
  const scale = triaxialScale(moon)
  const segments = moon.visualRadius >= 0.1 ? 48 : 32

  return (
    <mesh
      scale={scale}
      onClick={(e) => {
        e.stopPropagation()
        focusBody(moon.id)
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      <sphereGeometry args={[moon.visualRadius, segments, Math.max(24, segments - 8)]} />
      <meshStandardMaterial
        map={map}
        color="#ffffff"
        roughness={0.95}
        metalness={0}
        emissive={focused ? moon.color : '#000000'}
        emissiveIntensity={focused ? 0.1 : 0}
      />
    </mesh>
  )
}

function SatelliteBody({ moon }: { moon: MoonDef }) {
  const group = useRef<Group>(null)
  const face = useRef<Group>(null)
  const showMoon = useSimStore((s) => s.showMoon)
  const moonLabelsVisible = useMoonLabelsVisible(moon.parentId)
  const parentPos = useRef(new Vector3())
  const offset = useRef(new Vector3())
  const planet = PLANETS.find((item) => item.id === moon.parentId)
  const visible = showMoon

  useFrame(() => {
    if (!group.current || !planet || !visible) return
    planetPosition(planet, simClock.jd, parentPos.current)
    satelliteWorldOffset(moon, planet, simClock.jd, offset.current)
    group.current.position.copy(parentPos.current).add(offset.current)
    if (moon.tidallyLocked && face.current) {
      face.current.lookAt(parentPos.current)
    }
  })

  if (!visible || !planet) return null

  const mesh: ReactNode = <SatelliteMesh moon={moon} />

  return (
    <group ref={group}>
      {moon.tidallyLocked ? <group ref={face}>{mesh}</group> : mesh}
      <BodyLabel
        id={moon.id}
        color={moon.color}
        radius={moon.visualRadius}
        visible={moonLabelsVisible}
        compact
      />
    </group>
  )
}

function SatelliteOrbits() {
  const showOrbits = useSimStore((s) => s.showOrbits)
  const showMoon = useSimStore((s) => s.showMoon)
  const visible = showOrbits && showMoon

  const pathsByPlanet = useMemo(() => {
    return PLANETS.flatMap((planet) => {
      const moons = moonsOf(planet.id)
      if (moons.length === 0) return []
      return [
        {
          planet,
          paths: moons.map((moon) => ({
            id: moon.id,
            color: moon.color,
            points: sampleOrbitPoints(
              {
                a: moon.visualOrbitRadius,
                e: moon.eccentricity,
                I: (moon.inclinationDeg * Math.PI) / 180,
                Omega: (moon.longitudeNodeDeg * Math.PI) / 180,
                omega: (moon.argumentPeriDeg * Math.PI) / 180,
                M: 0,
              },
              moon.visualOrbitRadius,
              160,
            ),
          })),
        },
      ]
    })
  }, [])

  if (!visible) return null

  return (
    <group>
      {pathsByPlanet.map((entry) => (
        <PlanetMoonOrbits key={entry.planet.id} planet={entry.planet} paths={entry.paths} />
      ))}
    </group>
  )
}

function PlanetMoonOrbits({
  planet,
  paths,
}: {
  planet: (typeof PLANETS)[number]
  paths: { id: string; color: string; points: Vector3[] }[]
}) {
  const group = useRef<Group>(null)
  const q = useRef(new Quaternion())

  useFrame(() => {
    if (!group.current) return
    planetPosition(planet, simClock.jd, group.current.position)
    const el = elementsAt(simClock.jd, planet.kepler)
    poleQuaternion(el.I, el.Omega, planet.obliquityDeg, q.current)
    group.current.quaternion.copy(q.current)
  })

  return (
    <group ref={group}>
      {paths.map((path) => (
        <Line
          key={path.id}
          points={path.points}
          color={path.color}
          transparent
          opacity={0.16}
          lineWidth={1}
        />
      ))}
    </group>
  )
}

export function Satellites() {
  return (
    <group>
      <SatelliteOrbits />
      {MOONS.map((moon) => (
        <SatelliteBody key={moon.id} moon={moon} />
      ))}
    </group>
  )
}

