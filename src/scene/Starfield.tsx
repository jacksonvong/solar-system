import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import {
  BackSide,
  CanvasTexture,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three'

const STARS_URL = `${import.meta.env.BASE_URL}textures/stars.jpg`

function mulberry32(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Equirectangular starfield used when `/textures/stars.jpg` is missing or fails to decode. */
export function createProceduralStarTexture(): CanvasTexture {
  const width = 2048
  const height = 1024
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Could not create starfield canvas')
  }

  ctx.fillStyle = '#05060b'
  ctx.fillRect(0, 0, width, height)

  const rand = mulberry32(0x5f1a7e3b)

  // Soft Milky Way band along a slightly tilted equatorial strip.
  const bandY = height * 0.5
  const gradient = ctx.createLinearGradient(0, bandY - height * 0.22, 0, bandY + height * 0.22)
  gradient.addColorStop(0, 'rgba(0,0,0,0)')
  gradient.addColorStop(0.35, 'rgba(92, 108, 148, 0.16)')
  gradient.addColorStop(0.5, 'rgba(168, 176, 210, 0.28)')
  gradient.addColorStop(0.65, 'rgba(92, 108, 148, 0.16)')
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  for (let i = 0; i < 2600; i++) {
    const x = rand() * width
    const y = bandY + (rand() - 0.5) * height * 0.28
    const radius = 0.4 + rand() * 1.1
    const alpha = 0.04 + rand() * 0.1
    ctx.fillStyle = `rgba(210, 220, 255, ${alpha})`
    ctx.beginPath()
    ctx.arc(x, y, radius * 3, 0, Math.PI * 2)
    ctx.fill()
  }

  const starCount = 9000
  for (let i = 0; i < starCount; i++) {
    const x = rand() * width
    const y = rand() * height
    const bright = rand()
    const radius =
      bright > 0.97 ? 1.4 + rand() * 1.2 : bright > 0.86 ? 0.8 + rand() * 0.6 : 0.35 + rand() * 0.4
    const alpha = 0.25 + bright * 0.75
    const tint = rand()
    const r = 235 + Math.floor(tint * 20)
    const g = 235 + Math.floor((1 - tint) * 15)
    const b = 255
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

function useStarfieldTexture(): Texture {
  const fallback = useMemo(() => createProceduralStarTexture(), [])
  const [map, setMap] = useState<Texture>(fallback)

  useEffect(() => {
    let cancelled = false
    let loaded: Texture | undefined
    const loader = new TextureLoader()
    loader.load(
      STARS_URL,
      (texture) => {
        if (cancelled) {
          texture.dispose()
          return
        }
        texture.colorSpace = SRGBColorSpace
        loaded = texture
        setMap(texture)
      },
      undefined,
      (error) => {
        console.warn('Starfield texture failed, using procedural fallback:', STARS_URL, error)
      },
    )
    return () => {
      cancelled = true
      loaded?.dispose()
    }
  }, [])

  useLayoutEffect(() => () => fallback.dispose(), [fallback])

  return map
}

export function Starfield() {
  const map = useStarfieldTexture()

  return (
    <mesh renderOrder={-1}>
      <sphereGeometry args={[800, 64, 32]} />
      <meshBasicMaterial map={map} side={BackSide} depthWrite={false} />
    </mesh>
  )
}
