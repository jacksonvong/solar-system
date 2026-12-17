import type { Locale } from '../i18n/locale'

/** Julian Date helpers. Unix epoch is JD 2440587.5. */

export const J2000_JD = 2451545.0

export function dateToJulian(date: Date): number {
  return date.getTime() / 86_400_000 + 2_440_587.5
}

export function julianToDate(jd: number): Date {
  return new Date((jd - 2_440_587.5) * 86_400_000)
}

/**
 * Greenwich mean sidereal time, radians in [0, 2π).
 * IAU 1982 expression (UT1 ≈ UTC for this visualization). At J2000.0 it is
 * 280.46061837°, and it advances 360.98564736629° per day, so the Earth's
 * prime meridian keeps its real direction relative to the stars and the Sun.
 */
export function greenwichMeanSiderealTime(jd: number): number {
  const d = jd - J2000_JD
  const T = d / 36_525
  const deg = 280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - (T * T * T) / 38_710_000
  const wrapped = ((deg % 360) + 360) % 360
  return (wrapped * Math.PI) / 180
}

/** Julian centuries from J2000.0 (TT ≈ UTC for this visualization). */
export function centuriesSinceJ2000(jd: number): number {
  return (jd - J2000_JD) / 36_525
}

/** Civil display zone. Beijing time is always UTC+8, with no DST. */
const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000

export function formatSimDate(jd: number, locale: Locale = 'zh'): string {
  // Round JD back to the nearest millisecond so binary float error
  // cannot flip the displayed minute at exact hour boundaries.
  const utcMs = Math.round((jd - 2_440_587.5) * 86_400_000)
  // Shift by +8h, then read UTC fields of the shifted instant so the
  // calendar date rolls correctly around midnight.
  const beijing = new Date(utcMs + BEIJING_OFFSET_MS)
  const y = beijing.getUTCFullYear()
  const m = beijing.getUTCMonth() + 1
  const day = beijing.getUTCDate()
  const hh = String(beijing.getUTCHours()).padStart(2, '0')
  const mm = String(beijing.getUTCMinutes()).padStart(2, '0')
  const ss = String(beijing.getUTCSeconds()).padStart(2, '0')
  if (locale === 'en') {
    const month = String(m).padStart(2, '0')
    const d = String(day).padStart(2, '0')
    return `${y}-${month}-${d} ${hh}:${mm}:${ss} Beijing Time`
  }
  return `${y}年${m}月${day}日 ${hh}:${mm}:${ss} 北京时间`
}

export function formatElapsed(jd: number, startJd: number, locale: Locale = 'zh'): string {
  const days = jd - startJd
  const abs = Math.abs(days)
  const years = Math.floor(abs / 365.25)
  const remDays = Math.floor(abs - years * 365.25)
  const en = locale === 'en'
  let duration: string
  if (years > 0) {
    duration = en ? `${years} yr ${remDays} d` : `${years} 年 ${remDays} 天`
  } else if (remDays >= 1) {
    duration = en ? `${remDays} d` : `${remDays} 天`
  } else {
    const hours = Math.floor(abs * 24)
    if (hours >= 1) duration = en ? `${hours} h` : `${hours} 小时`
    else {
      const minutes = Math.floor(abs * 24 * 60)
      if (minutes >= 1) duration = en ? `${minutes} min` : `${minutes} 分钟`
      else return en ? 'Now' : '此刻'
    }
  }
  if (en) return days < 0 ? `${duration} ago` : `${duration} from now`
  return days < 0 ? `前 ${duration}` : `后 ${duration}`
}
