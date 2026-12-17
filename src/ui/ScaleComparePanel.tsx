import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { PLANETS, SUN, type BodyId } from '../data/bodies'
import { bodyDisplayName, useLocale, type Locale } from '../i18n/locale'
import { t } from '../i18n/messages'
import { locateBodyTitle } from '../i18n/copy'
import { SpeakableText } from './SpeakableText'
import {
  AU_KM,
  PHYSICAL_FACTS,
  diameterEarthRatio,
  displaySemiMajorAu,
} from '../data/physical'
import {
  formatAu,
  formatDiameterEarth,
  formatDiameterKm,
  formatDistanceKm,
  formatGrouped,
} from '../data/formatPhysical'
import './ScaleComparePanel.css'

export type ScaleCompareMode = 'size' | 'distance'

type Props = {
  mode: ScaleCompareMode | null
  onClose: () => void
  onLocate: (id: BodyId) => void
}

type SizeBody = {
  id: BodyId
  color: string
  texture: string
  diameterKm: number
  oneBar: boolean
  earthRatio: number
}

type DistPlanet = {
  id: BodyId
  color: string
  au: number
  km: number
}

const SIZE_BODIES: SizeBody[] = [
  {
    id: 'sun',
    color: SUN.color,
    texture: SUN.texture,
    diameterKm: PHYSICAL_FACTS.sun.equatorialDiameterKm,
    oneBar: false,
    earthRatio: diameterEarthRatio(PHYSICAL_FACTS.sun),
  },
  ...PLANETS.map((planet) => {
    const facts = PHYSICAL_FACTS[planet.id]
    return {
      id: planet.id,
      color: planet.color,
      texture: planet.texture,
      diameterKm: facts.equatorialDiameterKm,
      oneBar: Boolean(facts.diameterNote?.includes('1 bar')),
      earthRatio: diameterEarthRatio(facts),
    }
  }),
]

const PLANET_BODIES = SIZE_BODIES.filter((body) => body.id !== 'sun')

const DIST_PLANETS: DistPlanet[] = PLANETS.map((planet) => {
  const au = displaySemiMajorAu(planet.id) ?? planet.kepler.a0
  return {
    id: planet.id,
    color: planet.color,
    au,
    km: au * AU_KM,
  }
})

const AU_KM_LABEL = `${formatGrouped(AU_KM, 1)} km`

const DIST_PAD_L = 58
const DIST_PAD_R = 40
const DIST_BASE_PX_PER_AU = 56
const DIST_ZOOM_MIN = 0.5
const DIST_ZOOM_DEFAULT = 1
const DIST_ZOOM_MAX = 8
const DIST_INNER_AU = 2

function clampZoom(value: number): number {
  const rounded = Math.round(value * 10) / 10
  return Math.min(DIST_ZOOM_MAX, Math.max(DIST_ZOOM_MIN, rounded))
}

function distanceViewportInner(width: number): number {
  return Math.max(width - DIST_PAD_L - DIST_PAD_R, 1)
}

/** 1× scale: the previous full 0–Pluto view (at least 56 px/AU). */
function distanceBasePxPerAu(width: number, planetMaxAu: number): number {
  return Math.max(distanceViewportInner(width) / planetMaxAu, DIST_BASE_PX_PER_AU)
}

function distancePxPerAu(width: number, planetMaxAu: number, zoom: number): number {
  return distanceBasePxPerAu(width, planetMaxAu) * zoom
}

function distanceDrawMaxAu(width: number, planetMaxAu: number, pxPerAu: number): number {
  const viewportAu = distanceViewportInner(width) / Math.max(pxPerAu, 1e-6)
  return Math.max(planetMaxAu, viewportAu)
}

function tickSettings(pxPerAu: number): { tickEvery: number; labeledEvery: number } {
  if (pxPerAu >= 280) return { tickEvery: 0.1, labeledEvery: 0.5 }
  if (pxPerAu >= 140) return { tickEvery: 0.25, labeledEvery: 0.5 }
  if (pxPerAu >= 80) return { tickEvery: 0.5, labeledEvery: 1 }
  if (pxPerAu >= 20) return { tickEvery: 1, labeledEvery: 5 }
  return { tickEvery: 5, labeledEvery: 10 }
}

function innerSystemZoom(width: number, planetMaxAu: number): number {
  const needed = distanceViewportInner(width) / DIST_INNER_AU
  return clampZoom(needed / distanceBasePxPerAu(width, planetMaxAu))
}

function formatTickAu(au: number): string {
  if (Math.abs(au) < 1e-9) return '0'
  const rounded = Math.round(au * 1000) / 1000
  const label = Number.isInteger(rounded) || Math.abs(rounded * 2 - Math.round(rounded * 2)) < 1e-9
    ? String(rounded)
    : rounded.toFixed(rounded >= 10 ? 3 : 4).replace(/\.?0+$/, '')
  return `${label} AU`
}

function assignLabelLanes(planets: DistPlanet[], pxPerAu: number, minSepPx = 78): number[] {
  const lastAtLane: number[] = []
  return planets.map((planet) => {
    let lane = 0
    while (lane < lastAtLane.length && (planet.au - lastAtLane[lane]) * pxPerAu < minSepPx) {
      lane += 1
    }
    if (lane === lastAtLane.length) lastAtLane.push(planet.au)
    else lastAtLane[lane] = planet.au
    return lane
  })
}

function useElementWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setWidth(el.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return [ref, width]
}

function niceScaleValue(pxPerUnit: number, candidates: number[], targetPx = 84): { value: number; px: number } {
  let best = candidates[0]
  let bestScore = Infinity
  for (const value of candidates) {
    const px = value * pxPerUnit
    const inRange = px >= 40 && px <= 160
    const score = Math.abs(px - targetPx) + (inRange ? 0 : 400)
    if (score < bestScore) {
      best = value
      bestScore = score
    }
  }
  return { value: best, px: best * pxPerUnit }
}

function SizeScaleBar({ pxPerKm, locale }: { pxPerKm: number; locale: Locale }) {
  const bar = niceScaleValue(pxPerKm, [
    1_000, 2_000, 5_000, 10_000, 20_000, 50_000, 100_000, 200_000, 500_000, 1_000_000, 2_000_000,
    5_000_000,
  ])
  return (
    <div className="scale-bar" title={t(locale, 'scaleBarSizeTitle')}>
      <span className="scale-bar-track" style={{ width: bar.px }} />
      <span>{formatDiameterKm(bar.value, locale)}</span>
    </div>
  )
}

function DistanceScaleBar({ pxPerAu, locale }: { pxPerAu: number; locale: Locale }) {
  const bar = niceScaleValue(pxPerAu, [0.1, 0.25, 0.5, 1, 2, 5, 10, 20])
  const km = bar.value * AU_KM
  return (
    <div className="scale-bar" title={t(locale, 'scaleBarDistTitle')}>
      <span className="scale-bar-track" style={{ width: bar.px }} />
      <span>
        {formatAu(bar.value, locale)}
        <em> · {formatDistanceKm(km, locale)}</em>
      </span>
    </div>
  )
}

function SizeDisc({ body, sizePx }: { body: SizeBody; sizePx: number }) {
  const useTexture = sizePx >= 16
  const style: CSSProperties = {
    width: Math.max(sizePx, 0),
    height: Math.max(sizePx, 0),
    backgroundColor: body.color,
    backgroundImage: useTexture ? `url(${body.texture})` : undefined,
  }
  return (
    <div
      className={body.id === 'sun' ? 'scale-disc is-sun' : 'scale-disc'}
      style={style}
      aria-hidden="true"
    />
  )
}

function SizeRow({
  bodies,
  referenceDiameterKm,
  referencePx,
  title,
  hint,
  zoom,
  onZoomChange,
  onLocate,
  locale,
}: {
  bodies: SizeBody[]
  referenceDiameterKm: number
  referencePx: number
  title: string
  hint: string
  zoom?: number
  onZoomChange?: (value: number) => void
  onLocate: (id: BodyId) => void
  locale: Locale
}) {
  const pxPerKm = referencePx / referenceDiameterKm
  return (
    <section className="scale-row">
      <div className="scale-row-head">
        <div>
          <h3>{title}</h3>
          <p>{hint}</p>
        </div>
        <div className="scale-row-tools">
          {onZoomChange && zoom != null ? (
            <label className="scale-zoom">
              {t(locale, 'zoom')}
              <input
                type="range"
                min={1}
                max={5}
                step={0.1}
                value={zoom}
                onChange={(event) => onZoomChange(Number(event.target.value))}
              />
              <span>{zoom.toFixed(1)}×</span>
            </label>
          ) : null}
          <SizeScaleBar pxPerKm={pxPerKm} locale={locale} />
        </div>
      </div>
      <div className="scale-row-scroll">
        <div className="scale-row-track" style={{ minHeight: referencePx + 12 }}>
          {bodies.map((body) => {
            const diameterPx = body.diameterKm * pxPerKm
            const name = bodyDisplayName(body.id, locale)
            return (
              <button
                type="button"
                key={body.id}
                className="scale-item"
                style={{ minWidth: Math.max(diameterPx, 78) }}
                title={locateBodyTitle(name, locale)}
                onClick={() => onLocate(body.id)}
              >
                <div className="scale-item-stage" style={{ height: referencePx }}>
                  <SizeDisc body={body} sizePx={diameterPx} />
                </div>
                <div className="scale-item-label">
                  <strong>
                    <SpeakableText text={name} locale={locale} />
                  </strong>
                  <span>{formatDiameterKm(body.diameterKm, locale)}</span>
                  <span className="is-muted">{formatDiameterEarth(body.earthRatio, locale)}</span>
                  {body.oneBar ? <span className="is-note">{t(locale, 'oneBarSurface')}</span> : null}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function DistanceTrack({
  planets,
  maxAu,
  width,
  zoom,
  scrollRef,
  onLocate,
  locale,
}: {
  planets: DistPlanet[]
  maxAu: number
  width: number
  zoom: number
  scrollRef: RefObject<HTMLDivElement | null>
  onLocate: (id: BodyId) => void
  locale: Locale
}) {
  const padL = DIST_PAD_L
  const sunName = bodyDisplayName('sun', locale)
  const padR = DIST_PAD_R
  const pxPerAu = distancePxPerAu(width, maxAu, zoom)
  const drawMaxAu = distanceDrawMaxAu(width, maxAu, pxPerAu)
  const { tickEvery, labeledEvery } = tickSettings(pxPerAu)
  const trackW = pxPerAu * drawMaxAu
  const totalW = trackW + padL + padR

  const ticks: number[] = []
  const steps = Math.round(drawMaxAu / tickEvery)
  for (let i = 0; i <= steps; i += 1) {
    const au = i * tickEvery
    if (au <= drawMaxAu + 1e-9) ticks.push(Number(au.toFixed(4)))
  }
  if (ticks.length > 0 && drawMaxAu - ticks[ticks.length - 1] > tickEvery * 0.35) {
    ticks.push(Number(drawMaxAu.toFixed(4)))
  }

  const visible = planets.filter((planet) => planet.au <= maxAu + 1e-6)
  const lanes = assignLabelLanes(visible, pxPerAu)
  const laneCount = lanes.reduce((max, lane) => Math.max(max, lane + 1), 1)
  const aboveLanes = Math.ceil(laneCount / 2)
  const belowLanes = Math.floor(laneCount / 2)
  const laneStep = 58
  const axisTop = 16 + aboveLanes * laneStep
  const innerHeight = axisTop + 20 + Math.max(belowLanes, 1) * laneStep + 8

  return (
    <div className="scale-dist-scroll" ref={scrollRef}>
      <div className="scale-dist-inner" style={{ width: totalW, height: innerHeight }}>
        <div className="scale-dist-axis" style={{ left: padL, width: trackW, top: axisTop }} />
        {ticks.map((au) => {
          const major = Math.abs(au / labeledEvery - Math.round(au / labeledEvery)) < 1e-6
          return (
            <div
              key={`tick-${au}`}
              className={major ? 'scale-dist-tick is-major' : 'scale-dist-tick'}
              style={{ left: padL + au * pxPerAu, top: axisTop - (major ? 8 : 5) }}
            >
              {major && au !== 0 ? <span>{formatTickAu(au)}</span> : null}
            </div>
          )
        })}
        <div className="scale-dist-sun" style={{ left: padL, top: axisTop - 8 }}>
          <button
            type="button"
            className="scale-dist-sun-caption"
            title={locateBodyTitle(sunName, locale)}
            onClick={() => onLocate('sun')}
          >
            <strong>
              <SpeakableText text={sunName} locale={locale} />
            </strong>
            <span>0 AU</span>
          </button>
          <button
            type="button"
            className="scale-dist-sun-dot"
            aria-label={locateBodyTitle(sunName, locale)}
            title={locateBodyTitle(sunName, locale)}
            onClick={() => onLocate('sun')}
          />
        </div>
        {visible.map((planet, index) => {
          const lane = lanes[index]
          const above = lane % 2 === 0
          const depth = Math.floor(lane / 2)
          const className = above ? 'scale-dist-planet is-above' : 'scale-dist-planet is-below'
          const offset = (above ? 22 : 40) + depth * laneStep
          return (
            <div
              key={planet.id}
              className={className}
              style={{
                left: padL + planet.au * pxPerAu,
                top: axisTop - 8,
                ['--swatch' as string]: planet.color,
                ['--label-offset' as string]: `${offset}px`,
              }}
            >
              <button
                type="button"
                className="scale-dist-marker"
                aria-label={locateBodyTitle(bodyDisplayName(planet.id, locale), locale)}
                title={locateBodyTitle(bodyDisplayName(planet.id, locale), locale)}
                onClick={() => onLocate(planet.id)}
              />
              <button
                type="button"
                className="scale-dist-label"
                title={locateBodyTitle(bodyDisplayName(planet.id, locale), locale)}
                onClick={() => onLocate(planet.id)}
              >
                <strong>
                  <SpeakableText text={bodyDisplayName(planet.id, locale)} locale={locale} />
                </strong>
                <span>{formatAu(planet.au, locale)}</span>
                <span className="is-muted">{formatDistanceKm(planet.km, locale)}</span>
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function SizeCompare({
  baseSunPx,
  onLocate,
  locale,
}: {
  baseSunPx: number
  onLocate: (id: BodyId) => void
  locale: Locale
}) {
  const [zoom, setZoom] = useState(1)
  const sun = SIZE_BODIES[0]
  const jupiter = PLANET_BODIES.find((body) => body.id === 'jupiter') ?? PLANET_BODIES[4]
  const sunPx = baseSunPx * zoom
  const planetRefPx = Math.min(260, Math.max(200, baseSunPx * 0.85))

  return (
    <>
      <SizeRow
        bodies={SIZE_BODIES}
        referenceDiameterKm={sun.diameterKm}
        referencePx={sunPx}
        title={t(locale, 'sizeRowSunPlanets')}
        hint={t(locale, 'sizeRowSunPlanetsHint')}
        zoom={zoom}
        onZoomChange={setZoom}
        onLocate={onLocate}
        locale={locale}
      />
      <SizeRow
        bodies={PLANET_BODIES}
        referenceDiameterKm={jupiter.diameterKm}
        referencePx={planetRefPx}
        title={t(locale, 'sizeRowPlanetsOnly')}
        hint={t(locale, 'sizeRowPlanetsOnlyHint')}
        onLocate={onLocate}
        locale={locale}
      />
    </>
  )
}

function DistanceCompare({ onLocate, locale }: { onLocate: (id: BodyId) => void; locale: Locale }) {
  const [mainRef, mainWidth] = useElementWidth<HTMLDivElement>()
  const scrollRef = useRef<HTMLDivElement>(null)
  const prevPxRef = useRef(0)
  const pinToStartRef = useRef(false)
  const [zoom, setZoom] = useState(DIST_ZOOM_DEFAULT)
  const outerAu = DIST_PLANETS[DIST_PLANETS.length - 1]?.au ?? 39.48
  const mainMaxAu = Math.ceil(outerAu + 0.8)
  const pxPerAu = distancePxPerAu(mainWidth, mainMaxAu, zoom)
  const innerZoom = innerSystemZoom(mainWidth, mainMaxAu)
  const atOverview = Math.abs(zoom - DIST_ZOOM_DEFAULT) < 0.05
  const atInner = Math.abs(zoom - innerZoom) < 0.05

  useLayoutEffect(() => {
    const el = scrollRef.current
    const prev = prevPxRef.current
    prevPxRef.current = pxPerAu
    if (!el || pxPerAu <= 0) return
    if (pinToStartRef.current) {
      pinToStartRef.current = false
      el.scrollLeft = 0
      return
    }
    if (prev > 0 && Math.abs(prev - pxPerAu) > 1e-6) {
      const centerX = el.scrollLeft + el.clientWidth / 2
      const auAtCenter = (centerX - DIST_PAD_L) / prev
      el.scrollLeft = DIST_PAD_L + auAtCenter * pxPerAu - el.clientWidth / 2
    }
  }, [pxPerAu])

  const goOverview = () => {
    pinToStartRef.current = true
    setZoom(DIST_ZOOM_DEFAULT)
  }

  const goInner = () => {
    pinToStartRef.current = true
    setZoom(innerZoom)
  }

  return (
    <section className="scale-row">
      <div className="scale-row-head">
        <div>
          <h3>{t(locale, 'distOverviewTitle')}</h3>
          <p>
            {t(locale, 'distOverviewHint')}
          </p>
        </div>
        <div className="scale-row-tools">
          <label className="scale-zoom">
            {t(locale, 'zoom')}
            <input
              type="range"
              min={DIST_ZOOM_MIN}
              max={DIST_ZOOM_MAX}
              step={0.1}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
            />
            <span>{zoom.toFixed(1)}×</span>
          </label>
          <div className="scale-presets">
            <button
              type="button"
              className={atOverview ? 'scale-preset is-active' : 'scale-preset'}
              onClick={goOverview}
            >
              {t(locale, 'viewOverview')}
            </button>
            <button
              type="button"
              className={atInner ? 'scale-preset is-active' : 'scale-preset'}
              onClick={goInner}
              disabled={mainWidth === 0}
            >
              {t(locale, 'viewInner')}
            </button>
          </div>
          {mainWidth > 0 ? <DistanceScaleBar pxPerAu={pxPerAu} locale={locale} /> : null}
        </div>
      </div>
      <div ref={mainRef}>
        {mainWidth > 0 ? (
          <DistanceTrack
            planets={DIST_PLANETS}
            maxAu={mainMaxAu}
            width={mainWidth}
            zoom={zoom}
            scrollRef={scrollRef}
            onLocate={onLocate}
            locale={locale}
          />
        ) : null}
      </div>
    </section>
  )
}

export function ScaleComparePanel({ mode, onClose, onLocate }: Props) {
  const locale = useLocale()
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const [sunPx, setSunPx] = useState(280)

  useEffect(() => {
    if (!mode) return
    const prev = document.activeElement
    dialogRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    const updateSunPx = () => {
      const cap = Math.min(320, Math.max(220, window.innerHeight * 0.32))
      setSunPx(cap)
    }
    updateSunPx()
    window.addEventListener('resize', updateSunPx)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', updateSunPx)
      if (prev instanceof HTMLElement) prev.focus()
    }
  }, [mode, onClose])

  if (!mode) return null

  const isSize = mode === 'size'

  return (
    <div className="scale-overlay" onClick={onClose}>
      <div
        ref={dialogRef}
        className="scale-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="scale-dialog-head">
          <div>
            <h2 id={titleId}>{isSize ? t(locale, 'compareSizeTitle') : t(locale, 'compareDistanceTitle')}</h2>
            <p>
              {isSize
                ? t(locale, 'compareSizeLead')
                : locale === 'en'
                  ? `The eight planets and Pluto are placed by true semi-major axis. 1 AU = ${AU_KM_LABEL}. This chart does not use the scene's a^0.65 compressed spacing.`
                  : `八大行星和冥王星按轨道半长轴的真实距离排列。1 AU = ${AU_KM_LABEL}。图中不用场景里 a^0.65 的压缩间距。`}
            </p>
          </div>
          <button type="button" className="scale-close" onClick={onClose} aria-label={t(locale, 'close')}>
            ×
          </button>
        </header>
        <div className="scale-dialog-body">
          {isSize ? (
            <SizeCompare baseSunPx={sunPx} onLocate={onLocate} locale={locale} />
          ) : (
            <DistanceCompare onLocate={onLocate} locale={locale} />
          )}
          <p className="scale-source">
            {isSize ? t(locale, 'compareSizeSource') : t(locale, 'compareDistanceSource')}
          </p>
        </div>
      </div>
    </div>
  )
}
