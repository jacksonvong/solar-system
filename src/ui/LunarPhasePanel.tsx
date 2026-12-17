import { useEffect, useId, useMemo, useState } from 'react'
import { lunarPhaseFromPositions, PHASE_NAMES, type LunarPhase } from '../astro/lunarPhase'
import { bodyPosition } from '../scene/positions'
import { simClock } from '../state/simStore'
import { useLocale } from '../i18n/locale'
import { PHASE_NAME_KEYS, t } from '../i18n/messages'
import { SpeakableText } from './SpeakableText'

const SUN = { x: 0, y: 0, z: 0 }

function readPhase(jd: number): LunarPhase {
  return lunarPhaseFromPositions(SUN, bodyPosition('earth', jd), bodyPosition('moon', jd))
}

function LunarDisk({
  fraction,
  waxing,
  size = 88,
}: {
  fraction: number
  waxing: boolean
  size?: number
}) {
  const gradId = useId()
  const k = Math.min(1, Math.max(0, fraction))
  const cx = 50
  const cy = 50
  const r = 40
  const steps = 64

  const litPath = useMemo(() => {
    if (k <= 0.001 || k >= 0.999) return ''
    const limbSign = waxing ? 1 : -1
    const termScale = waxing ? 1 - 2 * k : 2 * k - 1
    const parts: string[] = []
    for (let i = 0; i <= steps; i += 1) {
      const y = cy - r + (2 * r * i) / steps
      const half = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy)))
      const x = cx + limbSign * half
      parts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`)
    }
    for (let i = steps; i >= 0; i -= 1) {
      const y = cy - r + (2 * r * i) / steps
      const half = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy)))
      const x = cx + termScale * half
      parts.push(`L ${x.toFixed(3)} ${y.toFixed(3)}`)
    }
    return `${parts.join(' ')} Z`
  }, [k, waxing])

  return (
    <svg
      className="lunar-disk"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="34%" cy="30%">
          <stop offset="0%" stopColor="#f7f3e8" />
          <stop offset="55%" stopColor="#d9d0bc" />
          <stop offset="100%" stopColor="#9a927f" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill="#161820" />
      <circle cx={cx} cy={cy} r={r} fill="#2a2d38" opacity={0.95} />
      {k >= 0.999 ? <circle cx={cx} cy={cy} r={r} fill={`url(#${gradId})`} /> : null}
      {k > 0.001 && k < 0.999 ? <path d={litPath} fill={`url(#${gradId})`} /> : null}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.2"
      />
    </svg>
  )
}

export function LunarPhasePanel() {
  const locale = useLocale()
  const [phase, setPhase] = useState(() => readPhase(simClock.jd))

  useEffect(() => {
    const id = window.setInterval(() => {
      setPhase(readPhase(simClock.jd))
    }, 150)
    return () => window.clearInterval(id)
  }, [])

  const percent = (phase.illuminatedFraction * 100).toFixed(phase.illuminatedFraction > 0.995 || phase.illuminatedFraction < 0.005 ? 0 : 1)
  const age = phase.ageDays.toFixed(1)

  const phaseName = t(locale, PHASE_NAME_KEYS[PHASE_NAMES.indexOf(phase.nameZh)] ?? 'phaseNew')
  const ageUnit = locale === 'en' ? 'days' : '日'

  return (
    <section className="phase-block" aria-label={t(locale, 'phaseTitle')}>
      <h2>{t(locale, 'phaseTitle')}</h2>
      <p className="phase-note">{t(locale, 'phaseNote')}</p>
      <div className="phase-body">
        <LunarDisk fraction={phase.illuminatedFraction} waxing={phase.waxing} />
        <div className="phase-meta">
          <p className="phase-name">
            <SpeakableText text={phaseName} locale={locale} />
          </p>
          <p>
            {t(locale, 'illuminated')} <strong>{percent}%</strong>
          </p>
          <p>
            {t(locale, 'phaseAge')} <strong>{age} {ageUnit}</strong>
          </p>
        </div>
      </div>
    </section>
  )
}
