import { useEffect, useRef, useState } from 'react'
import { BODY_LIST } from '../data/bodies'
import { formatElapsed, formatSimDate } from '../astro/time'
import { bodyDisplayName, useLocale, useLocaleStore, type Locale } from '../i18n/locale'
import { PRESET_MESSAGE_KEYS, t } from '../i18n/messages'
import {
  REALTIME_DAYS_PER_SECOND,
  TIME_PRESETS,
  TIME_SPEED_CENTER_INDEX,
  TIME_SPEED_MAX_INDEX,
  TIME_SPEED_STEPS,
  isRealtimeSpeed,
  isSameSpeed,
  simClock,
  speedStepIndex,
  useSimStore,
} from '../state/simStore'
import { cancelSpeech } from './speak'
import { BodyFactPanel } from './BodyFactPanel'
import { LunarPhasePanel } from './LunarPhasePanel'
import { ScaleComparePanel, type ScaleCompareMode } from './ScaleComparePanel'
import { SpeakableText } from './SpeakableText'

type RightPanelTab = 'time' | 'facts' | 'phase'

const RIGHT_TABS: { id: RightPanelTab; labelKey: 'tabTime' | 'tabFacts' | 'tabPhase' }[] = [
  { id: 'time', labelKey: 'tabTime' },
  { id: 'facts', labelKey: 'tabFacts' },
  { id: 'phase', labelKey: 'tabPhase' },
]

const TIME_ADJUST_GRACE_MS = 2500

function almostInteger(value: number): boolean {
  return Math.abs(value - Math.round(value)) < 1e-6
}

function formatSpeedMagnitude(daysPerSecond: number, locale: Locale): string {
  const preset = TIME_PRESETS.find((item) => isSameSpeed(daysPerSecond, item.daysPerSecond))
  if (preset) return t(locale, PRESET_MESSAGE_KEYS[preset.id])
  if (daysPerSecond < 1) {
    const hours = daysPerSecond * 24
    const n = almostInteger(hours) ? String(Math.round(hours)) : hours.toFixed(1)
    return `${n} ${t(locale, 'unitHourPerSec')}`
  }
  if (daysPerSecond < 365) {
    const n = almostInteger(daysPerSecond) ? String(Math.round(daysPerSecond)) : daysPerSecond.toFixed(1)
    return `${n} ${t(locale, 'unitDayPerSec')}`
  }
  const years = daysPerSecond / 365.25
  const n = almostInteger(years) ? String(Math.round(years)) : years.toFixed(1)
  return `${n} ${t(locale, 'unitYearPerSec')}`
}

function formatSpeed(daysPerSecond: number, locale: Locale): string {
  if (isRealtimeSpeed(daysPerSecond)) return t(locale, 'realtime')
  const direction = daysPerSecond < 0 ? t(locale, 'past') : t(locale, 'future')
  return `${direction} ${formatSpeedMagnitude(Math.abs(daysPerSecond), locale)}`
}

function speedValueClass(daysPerSecond: number): string {
  if (isRealtimeSpeed(daysPerSecond)) return 'speed-value is-realtime'
  if (daysPerSecond < 0) return 'speed-value is-past'
  return 'speed-value'
}

function DateReadout({ locale }: { locale: Locale }) {
  const [label, setLabel] = useState(() => formatSimDate(simClock.jd, locale))
  const [elapsed, setElapsed] = useState(() => formatElapsed(simClock.jd, simClock.startJd, locale))

  useEffect(() => {
    const id = window.setInterval(() => {
      setLabel(formatSimDate(simClock.jd, locale))
      setElapsed(formatElapsed(simClock.jd, simClock.startJd, locale))
    }, 150)
    return () => window.clearInterval(id)
  }, [locale])

  return (
    <div className="date-readout">
      <span className="date-main">{label}</span>
      <span className="date-sub">
        {t(locale, 'relativeToNow')} {elapsed}
      </span>
    </div>
  )
}

function LanguageToggle({ locale }: { locale: Locale }) {
  const setLocale = useLocaleStore((s) => s.setLocale)
  const set = (next: Locale) => {
    if (next === locale) return
    cancelSpeech()
    setLocale(next)
  }
  return (
    <div className="lang-toggle" role="group" aria-label={t(locale, 'langGroup')}>
      <button
        type="button"
        className={locale === 'zh' ? 'is-active' : ''}
        aria-pressed={locale === 'zh'}
        onClick={() => set('zh')}
      >
        中
      </button>
      <button
        type="button"
        className={locale === 'en' ? 'is-active' : ''}
        aria-pressed={locale === 'en'}
        onClick={() => set('en')}
      >
        EN
      </button>
    </div>
  )
}

export function Hud() {
  const daysPerSecond = useSimStore((s) => s.daysPerSecond)
  const paused = useSimStore((s) => s.paused)
  const showOrbits = useSimStore((s) => s.showOrbits)
  const showLabels = useSimStore((s) => s.showLabels)
  const showMoon = useSimStore((s) => s.showMoon)
  const focusedId = useSimStore((s) => s.focusedId)
  const focusSerial = useSimStore((s) => s.focusSerial)
  const setDaysPerSecond = useSimStore((s) => s.setDaysPerSecond)
  const togglePaused = useSimStore((s) => s.togglePaused)
  const toggleOrbits = useSimStore((s) => s.toggleOrbits)
  const toggleLabels = useSimStore((s) => s.toggleLabels)
  const toggleMoon = useSimStore((s) => s.toggleMoon)
  const focusBody = useSimStore((s) => s.focusBody)
  const resetOverview = useSimStore((s) => s.resetOverview)
  const resetTime = useSimStore((s) => s.resetTime)
  const locale = useLocale()

  const [activeTab, setActiveTab] = useState<RightPanelTab>('time')
  const [compareMode, setCompareMode] = useState<ScaleCompareMode | null>(null)
  const [leftOpen, setLeftOpen] = useState(false)
  const [rightOpen, setRightOpen] = useState(false)
  const activeTabRef = useRef(activeTab)
  activeTabRef.current = activeTab
  const timeAdjustingRef = useRef(false)
  const timeAdjustTimerRef = useRef(0)
  const prevFocusRef = useRef({ focusedId, focusSerial })

  const markTimeAdjusting = () => {
    timeAdjustingRef.current = true
    window.clearTimeout(timeAdjustTimerRef.current)
    timeAdjustTimerRef.current = window.setTimeout(() => {
      timeAdjustingRef.current = false
    }, TIME_ADJUST_GRACE_MS)
  }

  useEffect(() => {
    return () => window.clearTimeout(timeAdjustTimerRef.current)
  }, [])

  useEffect(() => {
    const prev = prevFocusRef.current
    const idChanged = prev.focusedId !== focusedId
    const focusChanged = prev.focusSerial !== focusSerial
    prevFocusRef.current = { focusedId, focusSerial }

    if (!idChanged && !focusChanged) return
    // Stay on 时间 while the user is adjusting the speed bar or presets.
    if (activeTabRef.current === 'time' && timeAdjustingRef.current) return

    if ((focusedId === 'earth' || focusedId === 'moon') && idChanged) {
      setActiveTab('phase')
      return
    }

    if (focusedId && idChanged) {
      setActiveTab('facts')
    }
  }, [focusedId, focusSerial])

  const sliderIndex = speedStepIndex(daysPerSecond)
  const speedLabel = formatSpeed(daysPerSecond, locale)
  const showPhase = focusedId === 'earth' || focusedId === 'moon'

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN'
    document.title = t(locale, 'docTitle')
  }, [locale])

  return (
    <div className="hud">
      <header className="hud-top">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <h1>{t(locale, 'brandTitle')}</h1>
            <p>{t(locale, 'brandSubtitle')}</p>
          </div>
        </div>
        <DateReadout locale={locale} />
        <div className="hud-actions">
          <button type="button" className="btn" onClick={togglePaused}>
            {paused ? t(locale, 'resume') : t(locale, 'pause')}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              resetTime()
            }}
          >
            {t(locale, 'jumpToNow')}
          </button>
          <button
            type="button"
            className="btn btn-accent"
            onClick={resetOverview}
          >
            {t(locale, 'resetView')}
          </button>
          <LanguageToggle locale={locale} />
        </div>
      </header>

      <aside className={leftOpen ? 'panel panel-left' : 'panel panel-left is-collapsed'}>
        <button
          type="button"
          className="panel-fold"
          aria-expanded={leftOpen}
          aria-controls="panel-left-body"
          title={leftOpen ? t(locale, 'collapseBodies') : t(locale, 'expandBodies')}
          onClick={() => setLeftOpen((open) => !open)}
        >
          <span className="panel-fold-text">{t(locale, 'bodies')}</span>
          <span className="panel-fold-chevron" aria-hidden="true">
            {leftOpen ? '‹' : '›'}
          </span>
        </button>
        <div id="panel-left-body" className="panel-body">
        <h2>{t(locale, 'bodies')}</h2>
        <ul className="body-list">
          {BODY_LIST.map((body) => {
            const name = bodyDisplayName(body.id, locale)
            return (
            <li key={body.id}>
              <button
                type="button"
                className={focusedId === body.id ? 'is-active' : ''}
                onClick={() => focusBody(body.id)}
              >
                <span className="swatch" style={{ background: body.color }} />
                <SpeakableText text={name} locale={locale} />
              </button>
            </li>
            )
          })}
        </ul>
        <div className="panel-left-tools">
          <button type="button" className="btn" onClick={() => setCompareMode('size')}>
            {t(locale, 'compareSize')}
          </button>
          <button type="button" className="btn" onClick={() => setCompareMode('distance')}>
            {t(locale, 'compareDistance')}
          </button>
        </div>
        </div>
      </aside>

      <aside className={rightOpen ? 'panel panel-right' : 'panel panel-right is-collapsed'}>
        <button
          type="button"
          className="panel-fold"
          aria-expanded={rightOpen}
          aria-controls="panel-right-body"
          title={rightOpen ? t(locale, 'collapseInfo') : t(locale, 'expandInfo')}
          onClick={() => setRightOpen((open) => !open)}
        >
          <span className="panel-fold-text">{t(locale, 'info')}</span>
          <span className="panel-fold-chevron" aria-hidden="true">
            {rightOpen ? '›' : '‹'}
          </span>
        </button>
        <div id="panel-right-body" className="panel-body">
        <div className="panel-tabs" role="tablist" aria-label={t(locale, 'rightPanel')}>
          {RIGHT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`right-tab-${tab.id}`}
              className={activeTab === tab.id ? 'panel-tab is-active' : 'panel-tab'}
              aria-selected={activeTab === tab.id}
              aria-controls={`right-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
            >
              {t(locale, tab.labelKey)}
            </button>
          ))}
        </div>

        <div className="panel-tab-panels">
          {activeTab === 'time' ? (
            <div
              className="tab-pane"
              role="tabpanel"
              id="right-panel-time"
              aria-labelledby="right-tab-time"
            >
              <h2>{t(locale, 'timeSpeed')}</h2>
              <div onPointerDown={markTimeAdjusting}>
                <p className={speedValueClass(daysPerSecond)}>{speedLabel}</p>
                <div className="speed-slider">
                  <input
                    className="slider"
                    type="range"
                    min={0}
                    max={TIME_SPEED_MAX_INDEX}
                    step={1}
                    value={sliderIndex}
                    onChange={(e) => {
                      markTimeAdjusting()
                      const index = Number(e.target.value)
                      setDaysPerSecond(TIME_SPEED_STEPS[index] ?? REALTIME_DAYS_PER_SECOND)
                    }}
                    aria-label={t(locale, 'speedSliderAria')}
                    aria-valuemin={0}
                    aria-valuemax={TIME_SPEED_MAX_INDEX}
                    aria-valuenow={sliderIndex}
                    aria-valuetext={speedLabel}
                  />
                  <span className="speed-slider-detent" aria-hidden="true" />
                  <div className="speed-slider-labels" aria-hidden="true">
                    <span>{t(locale, 'past')}</span>
                    <span className={sliderIndex === TIME_SPEED_CENTER_INDEX ? 'is-active' : undefined}>
                      {t(locale, 'noSpeedup')}
                    </span>
                    <span>{t(locale, 'future')}</span>
                  </div>
                </div>
                <div className="presets presets-realtime">
                  <button
                    type="button"
                    className={isRealtimeSpeed(daysPerSecond) ? 'chip is-active' : 'chip'}
                    onClick={() => setDaysPerSecond(REALTIME_DAYS_PER_SECOND)}
                  >
                    {t(locale, 'noSpeedup')}
                  </button>
                </div>
                <div className="preset-group is-past">
                  <span className="preset-dir">{t(locale, 'past')}</span>
                  <div className="presets">
                    {TIME_PRESETS.map((preset) => (
                      <button
                        key={`past-${preset.id}`}
                        type="button"
                        className={isSameSpeed(daysPerSecond, -preset.daysPerSecond) ? 'chip is-active' : 'chip'}
                        onClick={() => setDaysPerSecond(-preset.daysPerSecond)}
                      >
                        {t(locale, PRESET_MESSAGE_KEYS[preset.id])}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="preset-group is-future">
                  <span className="preset-dir">{t(locale, 'future')}</span>
                  <div className="presets">
                    {TIME_PRESETS.map((preset) => (
                      <button
                        key={`future-${preset.id}`}
                        type="button"
                        className={isSameSpeed(daysPerSecond, preset.daysPerSecond) ? 'chip is-active' : 'chip'}
                        onClick={() => setDaysPerSecond(preset.daysPerSecond)}
                      >
                        {t(locale, PRESET_MESSAGE_KEYS[preset.id])}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <h2 className="section">{t(locale, 'display')}</h2>
              <label className="toggle">
                <input type="checkbox" checked={showOrbits} onChange={toggleOrbits} />
                {t(locale, 'orbits')}
              </label>
              <label className="toggle">
                <input type="checkbox" checked={showLabels} onChange={toggleLabels} />
                {t(locale, 'nameLabels')}
              </label>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={showMoon}
                  onChange={toggleMoon}
                />
                {t(locale, 'satellitesToggle')}
              </label>
            </div>
          ) : null}

          {activeTab === 'facts' ? (
            <div
              className="tab-pane"
              role="tabpanel"
              id="right-panel-facts"
              aria-labelledby="right-tab-facts"
            >
              {focusedId ? (
                <BodyFactPanel id={focusedId} />
              ) : (
                <p className="panel-empty">{t(locale, 'factsEmpty')}</p>
              )}
            </div>
          ) : null}

          {activeTab === 'phase' ? (
            <div
              className="tab-pane"
              role="tabpanel"
              id="right-panel-phase"
              aria-labelledby="right-tab-phase"
            >
              {showPhase ? (
                <LunarPhasePanel />
              ) : (
                <p className="panel-empty">{t(locale, 'phaseEmpty')}</p>
              )}
            </div>
          ) : null}
        </div>
        </div>
      </aside>

      <footer className="hud-hint">
        {t(locale, 'hint')}
      </footer>

      <ScaleComparePanel
        mode={compareMode}
        onClose={() => setCompareMode(null)}
        onLocate={(id) => {
          focusBody(id)
          setCompareMode(null)
        }}
      />
    </div>
  )
}
