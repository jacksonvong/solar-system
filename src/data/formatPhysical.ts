import {
  AU_KM,
  EARTH_SURFACE_GRAVITY_MS2,
  SPEED_OF_LIGHT_KM_S,
  diameterEarthRatio,
  volumeEarthRatio,
  kelvinToCelsius,
  type BodyPhysicalFacts,
  type SurfacePressureFact,
  type TemperatureFact,
} from './physical'

import type { Locale } from '../i18n/locale'

const SUPER: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
}

function superscript(n: number): string {
  return String(n).replace(/[0-9+-]/g, (c) => SUPER[c] ?? c)
}

function localeTag(locale: Locale = 'zh'): string {
  return locale === 'en' ? 'en-US' : 'zh-CN'
}

export function formatGrouped(value: number, fractionDigits: number, locale: Locale = 'zh'): string {
  return value.toLocaleString(localeTag(locale), {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })
}

export function formatGroupedAuto(value: number, maxFractionDigits: number, locale: Locale = 'zh'): string {
  return value.toLocaleString(localeTag(locale), {
    maximumFractionDigits: maxFractionDigits,
  })
}

/** Scientific notation with Unicode superscripts, e.g. 3.3010×10²³. */
export function formatSci(value: number, mantissaDigits: number): string {
  if (value === 0) return '0'
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  const exp = Math.floor(Math.log10(abs) + 1e-12)
  const mant = abs / 10 ** exp
  return `${sign}${mant.toFixed(mantissaDigits)}×10${superscript(exp)}`
}

/** Ordinary decimals in the fact panel use at most one fraction digit. */
const MAX_FRACTION_DIGITS = 1

/** Format a number with at most one decimal; use sci if 1-decimal rounding would become 0. */
export function formatMaxFraction(value: number, maxDigits = MAX_FRACTION_DIGITS, locale: Locale = 'zh'): string {
  if (!Number.isFinite(value)) return String(value)
  const rounded = Number(value.toFixed(maxDigits))
  if (value !== 0 && rounded === 0) return formatSci(value, maxDigits)
  return formatGroupedAuto(value, maxDigits, locale)
}

export function formatMassKg(massKg: number, _digits?: number): string {
  return `${formatSci(massKg, MAX_FRACTION_DIGITS)} kg`
}

export function formatMassEarth(massEarth: number, locale: Locale = 'zh'): string {
  const unit = locale === 'en' ? 'Earth masses' : '地球质量'
  if (massEarth === 1) return locale === 'en' ? '1× Earth mass' : '1× 地球质量'
  return `${formatMaxFraction(massEarth, MAX_FRACTION_DIGITS, locale)} ${unit}`
}

export function formatVolume(km3: number, _digits?: number): string {
  return `${formatSci(km3, MAX_FRACTION_DIGITS)} km³`
}

export function formatVolumeEarth(ratio: number, locale: Locale = 'zh'): string {
  const formatted = formatMaxFraction(ratio, MAX_FRACTION_DIGITS, locale)
  if (Math.abs(ratio - 1) < 1e-9) return locale === 'en' ? '1× Earth volume' : '1× 地球体积'
  return locale === 'en' ? `${formatted}× Earth volumes` : `${formatted}× 地球体积`
}

export function earthVolumeLabel(km3: number, locale: Locale = 'zh'): string {
  return formatVolumeEarth(volumeEarthRatio(km3), locale)
}

export function formatDiameterKm(km: number, locale: Locale = 'zh'): string {
  return `${formatMaxFraction(km, MAX_FRACTION_DIGITS, locale)} km`
}

export function formatDiameterEarth(ratio: number, locale: Locale = 'zh'): string {
  const formatted = formatMaxFraction(ratio, MAX_FRACTION_DIGITS, locale)
  if (Math.abs(ratio - 1) < 1e-9) return locale === 'en' ? '1× Earth diameter' : '1× 地球直径'
  return locale === 'en' ? `${formatted}× Earth diameters` : `${formatted}× 地球直径`
}

export function earthDiameterLabel(facts: BodyPhysicalFacts, locale: Locale = 'zh'): string {
  return formatDiameterEarth(diameterEarthRatio(facts), locale)
}

export function formatAu(au: number, locale: Locale = 'zh'): string {
  return `${formatMaxFraction(au, MAX_FRACTION_DIGITS, locale)} AU`
}

export function formatDistanceKm(km: number, locale: Locale = 'zh'): string {
  return `${formatGrouped(Math.round(km), 0, locale)} km`
}

export function formatDistanceAuKm(au: number, locale: Locale = 'zh'): string {
  return `${formatDistanceKm(au * AU_KM, locale)} · ${formatAu(au, locale)}`
}

export function formatOrbitInclination(deg: number, locale: Locale = 'zh'): string {
  return `${formatMaxFraction(deg, MAX_FRACTION_DIGITS, locale)}°`
}

function minusNumber(n: number, formatted: string): string {
  return n < 0 ? `−${formatted.replace(/^-/, '')}` : formatted
}

export function formatTemperatureC(kelvin: number): string {
  const c = kelvinToCelsius(kelvin)
  const rounded = Math.round(c)
  // Published means are integer °C (167, 464, 15, −59, …).
  return `${minusNumber(rounded, String(rounded))}°C`
}

export function formatKelvin(kelvin: number, locale: Locale = 'zh'): string {
  if (Number.isInteger(kelvin)) return `${kelvin} K`
  return `${formatGroupedAuto(kelvin, 1, locale)} K`
}

export function formatMeanTemperature(temp: TemperatureFact, locale: Locale = 'zh'): { value: string; note?: string } {
  const atOneBar = locale === 'en' ? 'at 1 bar' : '1 bar 处'
  const effective = locale === 'en' ? 'Effective temperature' : '有效温度'
  if (temp.kind === 'mean') {
    const c = formatTemperatureC(temp.kelvin)
    const k = formatKelvin(temp.kelvin, locale)
    const noteParts = [
      temp.atOneBar ? atOneBar : undefined,
      temp.note,
    ].filter(Boolean)
    return { value: `${c}（${k}）`, note: noteParts.length ? noteParts.join(' · ') : undefined }
  }
  if (temp.kind === 'effective') {
    const c = formatTemperatureC(temp.kelvin)
    return { value: `${formatKelvin(temp.kelvin, locale)}（${c}）`, note: effective }
  }
  const minC = Math.round(kelvinToCelsius(temp.minKelvin))
  const maxC = Math.round(kelvinToCelsius(temp.maxKelvin))
  const minCStr = minusNumber(minC, String(minC))
  const maxCStr = minusNumber(maxC, String(maxC))
  return {
    value: `${temp.minKelvin}–${temp.maxKelvin} K（${minCStr}–${maxCStr}°C）`,
    note: temp.note,
  }
}

export function formatHoursAsPeriod(hours: number, locale: Locale = 'zh'): string {
  const abs = Math.abs(hours)
  const daysLabel = locale === 'en' ? 'days' : '日'
  const hoursLabel = locale === 'en' ? 'hours' : '小时'
  if (abs >= 48) {
    const days = abs / 24
    return `${formatMaxFraction(days, MAX_FRACTION_DIGITS, locale)} ${daysLabel}（${formatMaxFraction(abs, MAX_FRACTION_DIGITS, locale)} ${hoursLabel}）`
  }
  return `${formatMaxFraction(abs, MAX_FRACTION_DIGITS, locale)} ${hoursLabel}`
}

export function formatOrbitPeriod(days: number, locale: Locale = 'zh'): string {
  const daysLabel = locale === 'en' ? 'days' : '日'
  const yearsLabel = locale === 'en' ? 'years' : '年'
  const dayStr = `${formatMaxFraction(days, MAX_FRACTION_DIGITS, locale)} ${daysLabel}`
  if (days < 400) return dayStr
  const years = days / 365.25
  return `${dayStr}（${formatMaxFraction(years, MAX_FRACTION_DIGITS, locale)} ${yearsLabel}）`
}

export function formatDensity(kgM3: number, locale: Locale = 'zh'): string {
  return `${formatGrouped(kgM3, 0, locale)} kg/m³`
}

export function formatGravity(ms2: number, locale: Locale = 'zh'): string {
  const g = ms2 / EARTH_SURFACE_GRAVITY_MS2
  const gLabel = Math.abs(g - 1) < 1e-9 ? '1 g' : `${formatMaxFraction(g, MAX_FRACTION_DIGITS, locale)} g`
  return `${formatMaxFraction(ms2, MAX_FRACTION_DIGITS, locale)} m/s²（${gLabel}）`
}

export function formatEscape(kmS: number, locale: Locale = 'zh'): string {
  return `${formatMaxFraction(kmS, MAX_FRACTION_DIGITS, locale)} km/s`
}

export function formatPressure(pressure: SurfacePressureFact, locale: Locale = 'zh'): { value: string; note?: string } {
  if (pressure.kind === 'value') {
    return { value: `${formatMaxFraction(pressure.bar, MAX_FRACTION_DIGITS, locale)} bar`, note: pressure.note }
  }
  if (pressure.kind === 'upper') {
    return {
      value: `≲ ${formatSci(pressure.bar, 0)} bar`,
      note: pressure.note,
    }
  }
  if (pressure.kind === 'mars') {
    const range = `${formatMaxFraction(pressure.minMbar, MAX_FRACTION_DIGITS, locale)}–${formatMaxFraction(pressure.maxMbar, MAX_FRACTION_DIGITS, locale)} mbar`
    return {
      value: `${formatMaxFraction(pressure.meanMbar, MAX_FRACTION_DIGITS, locale)} mbar`,
      note: locale === 'en'
        ? `At the mean radius; seasonal range about ${range}`
        : `平均半径处；季节变化约 ${range}`,
    }
  }
  if (pressure.kind === 'tenuous') {
    const when = pressure.when
      ? locale === 'en'
        ? `${pressure.when === '夜间' ? 'nighttime' : pressure.when} about `
        : `${pressure.when}约 `
      : ''
    return {
      value: `${when}${formatSci(pressure.bar, 0)} bar`,
      note: locale === 'en' ? 'Extremely tenuous, nearly a vacuum' : '极稀薄，接近真空',
    }
  }
  return {
    value: '≫ 1000 bar',
    note: locale === 'en' ? 'Solid surface level unknown' : '固体表面位置未知',
  }
}

export function formatLightTime(seconds: number, locale: Locale = 'zh'): string {
  if (seconds < 60) {
    const digits = seconds < 10 ? 1 : 0
    const unit = locale === 'en' ? 's' : '秒'
    return `${formatGrouped(seconds, digits, locale)} ${unit}`
  }
  if (seconds < 3600) {
    const total = Math.round(seconds)
    const m = Math.floor(total / 60)
    const s = total % 60
    if (locale === 'en') return s === 0 ? `${m} min` : `${m} min ${s} s`
    return s === 0 ? `${m} 分` : `${m} 分 ${s} 秒`
  }
  const minutesTotal = Math.round(seconds / 60)
  const h = Math.floor(minutesTotal / 60)
  const m = minutesTotal % 60
  if (locale === 'en') return m === 0 ? `${h} h` : `${h} h ${m} min`
  return m === 0 ? `${h} 小时` : `${h} 小时 ${m} 分`
}

export function lightTimeFromAu(au: number, locale: Locale = 'zh'): string {
  return formatLightTime((au * AU_KM) / SPEED_OF_LIGHT_KM_S, locale)
}
