import { useEffect, useState } from 'react'
import { BODY_LIST, type BodyId } from '../data/bodies'
import { kidsIntro } from '../data/kidsIntros'
import { findMoon } from '../data/moons'
import {
  AU_KM,
  MOON_SEMI_MAJOR_KM,
  SPEED_OF_LIGHT_KM_S,
  displaySemiMajorAu,
  officialFactSources,
  physicalFacts,
} from '../data/physical'
import {
  planetMassRank,
  satelliteParentMassRank,
  solarSystemMoonMassRank,
} from '../data/massRanks'
import {
  earthDiameterLabel,
  formatDensity,
  formatDiameterKm,
  formatDistanceAuKm,
  formatDistanceKm,
  formatEscape,
  formatGravity,
  formatHoursAsPeriod,
  formatLightTime,
  formatMassEarth,
  formatMassKg,
  formatMeanTemperature,
  formatOrbitInclination,
  formatOrbitPeriod,
  formatPressure,
  earthVolumeLabel,
  formatVolume,
  lightTimeFromAu,
} from '../data/formatPhysical'
import {
  bodyHeliocentricDistanceAu,
  moonGeocentricDistanceKm,
  satellitePlanetocentricDistanceKm,
} from '../astro/physicalDistance'
import { simClock } from '../state/simStore'
import {
  aroundParentNote,
  currentDistanceFromParentLabel,
  distanceFromParentLabel,
  factsAriaLabel,
  joinNotes,
  lightTimeNote,
  localizeNote,
  officialSourcesLocalized,
  parentMoonRankNote,
  parentMoonRankValue,
  planetRankNote,
  planetRankValue,
  satelliteCountValue,
  systemMoonRankNote,
  systemMoonRankValue,
} from '../i18n/copy'
import { bodyDisplayName, useLocale, type Locale } from '../i18n/locale'
import { t } from '../i18n/messages'
import { SpeakIntroButton, SpeakableText, useCancelSpeech } from './SpeakableText'

function bodyColor(id: BodyId): string {
  return findMoon(id)?.color ?? BODY_LIST.find((b) => b.id === id)?.color ?? '#fff'
}

function parentName(id: BodyId, locale: Locale): string | undefined {
  const parentId = physicalFacts(id).parentBodyId ?? findMoon(id)?.parentId ?? (id === 'moon' ? 'earth' : undefined)
  if (!parentId) return undefined
  return bodyDisplayName(parentId, locale)
}

function FactRow({
  label,
  value,
  note,
  hint,
  locale,
}: {
  label: string
  value: string
  note?: string
  hint?: string
  locale: Locale
}) {
  return (
    <div className="fact-row">
      <div className="fact-label">
        <SpeakableText text={label} locale={locale} />
        {hint ? <span className="fact-hint">{hint}</span> : null}
      </div>
      <div className="fact-value">
        <span>{value}</span>
        {note ? <span className="fact-note">{note}</span> : null}
      </div>
    </div>
  )
}

function LiveMetrics({ id, locale }: { id: BodyId; locale: Locale }) {
  const facts = physicalFacts(id)
  const [jd, setJd] = useState(() => simClock.jd)

  useEffect(() => {
    const timer = window.setInterval(() => setJd(simClock.jd), 150)
    return () => window.clearInterval(timer)
  }, [])

  if (facts.distanceKind === 'none') return null

  if (facts.distanceKind === 'geocentric') {
    const earthKm = moonGeocentricDistanceKm(jd)
    const sunMoonAu = bodyHeliocentricDistanceAu('moon', jd) ?? 0
    const lightSeconds = (sunMoonAu * AU_KM) / SPEED_OF_LIGHT_KM_S
    return (
      <>
        <FactRow
          locale={locale}
          label={t(locale, 'labelDistEarth')}
          value={formatDistanceKm(MOON_SEMI_MAJOR_KM, locale)}
        />
        <FactRow
          locale={locale}
          label={currentDistanceFromParentLabel(parentName(id, locale) ?? (locale === 'en' ? 'Earth' : '地球'), locale)}
          value={formatDistanceKm(earthKm, locale)}
        />
        <FactRow
          locale={locale}
          label={t(locale, 'labelLightTime')}
          value={formatLightTime(lightSeconds, locale)}
          note={lightTimeNote(bodyDisplayName('moon', locale), locale)}
        />
      </>
    )
  }

  if (facts.distanceKind === 'planetocentric') {
    const moon = findMoon(id)
    const parent = parentName(id, locale) ?? (locale === 'en' ? 'parent planet' : '母星')
    const smaKm = moon?.semiMajorKm
    const currentKm = moon ? satellitePlanetocentricDistanceKm(moon, jd) : null
    const sunMoonAu = bodyHeliocentricDistanceAu(id, jd)
    const lightSeconds = sunMoonAu != null ? (sunMoonAu * AU_KM) / SPEED_OF_LIGHT_KM_S : null
    return (
      <>
        {smaKm != null ? (
          <FactRow
            locale={locale}
            label={distanceFromParentLabel(parent, locale)}
            value={formatDistanceKm(smaKm, locale)}
            note={localizeNote(moon?.semiMajorNote, locale)}
          />
        ) : null}
        {currentKm != null ? (
          <FactRow
            locale={locale}
            label={currentDistanceFromParentLabel(parent, locale)}
            value={formatDistanceKm(currentKm, locale)}
          />
        ) : null}
        {lightSeconds != null ? (
          <FactRow
            locale={locale}
            label={t(locale, 'labelLightTime')}
            value={formatLightTime(lightSeconds, locale)}
            note={lightTimeNote(bodyDisplayName(id, locale), locale)}
          />
        ) : null}
      </>
    )
  }

  const smaAu = displaySemiMajorAu(id)
  const currentAu = bodyHeliocentricDistanceAu(id, jd)
  return (
    <>
      {smaAu != null ? (
        <FactRow
          locale={locale}
          label={t(locale, 'labelDistSun')}
          value={formatDistanceAuKm(smaAu, locale)}
        />
      ) : null}
      {currentAu != null ? (
        <FactRow
          locale={locale}
          label={t(locale, 'labelLightTime')}
          value={lightTimeFromAu(currentAu, locale)}
        />
      ) : null}
    </>
  )
}

export function BodyFactPanel({ id }: { id: BodyId }) {
  const locale = useLocale()
  useCancelSpeech(id)
  const facts = physicalFacts(id)
  const name = bodyDisplayName(id, locale, true)
  const intro = locale === 'zh' ? kidsIntro(id) : undefined
  const temp = facts.temperature ? formatMeanTemperature(facts.temperature, locale) : null
  const pressure = facts.surfacePressure ? formatPressure(facts.surfacePressure, locale) : null
  const rotationValue =
    facts.siderealRotationHours != null ? formatHoursAsPeriod(facts.siderealRotationHours, locale) : null
  const rotationNote = joinNotes([
    facts.rotationRetrograde ? t(locale, 'noteRetrograde') : undefined,
    localizeNote(facts.rotationNote, locale),
  ])
  const parent = parentName(id, locale)
  const planetRank = planetMassRank(id)
  const parentRank = satelliteParentMassRank(id)
  const systemRank = solarSystemMoonMassRank(id)
  const tempLabel =
    facts.temperature?.kind === 'effective'
      ? t(locale, 'labelEffectiveTemp')
      : facts.temperature?.kind === 'diurnalRange'
        ? t(locale, 'labelDiurnalTemp')
        : facts.temperature?.kind === 'surfaceRange'
          ? t(locale, 'labelSurfaceTemp')
          : t(locale, 'labelMeanTemp')

  return (
    <section className="fact-card" aria-label={factsAriaLabel(name, locale)}>
      <div className="fact-heading">
        <span className="swatch" style={{ background: bodyColor(id) }} />
        <div className="fact-heading-name">
          <h2 className="fact-title">
            <SpeakableText text={name} locale={locale} />
          </h2>
          {intro ? <SpeakIntroButton key={id} text={intro} /> : null}
        </div>
      </div>

      <FactRow
        locale={locale}
        label={t(locale, 'labelEqDiameter')}
        value={formatDiameterKm(facts.equatorialDiameterKm, locale)}
        note={joinNotes([earthDiameterLabel(facts, locale), localizeNote(facts.diameterNote, locale)])}
      />
      {facts.massKg != null ? (
        <FactRow
          locale={locale}
          label={t(locale, 'labelMass')}
          value={formatMassKg(facts.massKg, facts.massDigits)}
          note={facts.massEarth != null ? formatMassEarth(facts.massEarth, locale) : undefined}
          hint={t(locale, 'labelMassHint')}
        />
      ) : null}
      {facts.volumeKm3 != null ? (
        <FactRow
          locale={locale}
          label={t(locale, 'labelVolume')}
          value={formatVolume(facts.volumeKm3, facts.volumeDigits)}
          note={earthVolumeLabel(facts.volumeKm3, locale)}
        />
      ) : null}
      {planetRank ? (
        <FactRow
          locale={locale}
          label={t(locale, 'labelMassRank')}
          value={planetRankValue(planetRank.rank, locale)}
          note={planetRankNote(planetRank.total, locale)}
        />
      ) : null}
      {parentRank ? (
        <FactRow
          locale={locale}
          label={t(locale, 'labelMassRank')}
          value={parentMoonRankValue(bodyDisplayName(parentRank.parentId, locale), parentRank.rank, locale)}
          note={parentMoonRankNote(parentRank.total, locale)}
        />
      ) : null}
      {systemRank ? (
        <FactRow
          locale={locale}
          label={t(locale, 'labelSystemMoonRank')}
          value={systemMoonRankValue(systemRank.rank, locale)}
          note={systemMoonRankNote(systemRank.total, locale)}
        />
      ) : null}
      <LiveMetrics id={id} locale={locale} />
      {temp ? (
        <FactRow
          locale={locale}
          label={tempLabel}
          value={temp.value}
          note={facts.temperature?.kind === 'effective' ? undefined : localizeNote(temp.note, locale)}
        />
      ) : null}
      {facts.satelliteCount != null ? (
        <FactRow
          locale={locale}
          label={t(locale, 'labelSatellites')}
          value={satelliteCountValue(facts.satelliteCount, locale)}
        />
      ) : null}
      {facts.orbitInclinationDeg != null ? (
        <FactRow
          locale={locale}
          label={t(locale, 'labelInclination')}
          value={formatOrbitInclination(facts.orbitInclinationDeg, locale)}
          note={
            facts.orbitInclinationFrame === 'planetEquator'
              ? t(locale, 'notePlanetEquator')
              : t(locale, 'noteEcliptic')
          }
        />
      ) : null}
      {facts.lunarOrbitInclinationDeg != null ? (
        <FactRow
          locale={locale}
          label={t(locale, 'labelInclination')}
          value={formatOrbitInclination(facts.lunarOrbitInclinationDeg, locale)}
          note={t(locale, 'noteMoonOrbitEcliptic')}
        />
      ) : null}
      {facts.obliquityDeg != null ? (
        <FactRow
          locale={locale}
          label={t(locale, facts.id === 'sun' ? 'labelObliquityEcliptic' : 'labelObliquity')}
          value={formatOrbitInclination(facts.obliquityDeg, locale)}
          note={facts.id === 'sun' ? undefined : localizeNote(facts.obliquityNote, locale)}
        />
      ) : null}

      <details className="fact-group" open>
        <summary>{t(locale, 'groupOrbitSpin')}</summary>
        {facts.tropicalOrbitDays != null ? (
          <FactRow
            locale={locale}
            label={t(locale, 'labelOrbitalPeriod')}
            value={formatOrbitPeriod(facts.tropicalOrbitDays, locale)}
          />
        ) : facts.siderealOrbitDays != null ? (
          <FactRow
            locale={locale}
            label={t(locale, 'labelSiderealOrbit')}
            value={formatOrbitPeriod(facts.siderealOrbitDays, locale)}
            note={
              facts.distanceKind === 'geocentric'
                ? t(locale, 'noteAroundEarth')
                : facts.distanceKind === 'planetocentric' && parent
                  ? aroundParentNote(parent, locale)
                  : undefined
            }
          />
        ) : null}
        {rotationValue ? (
          <FactRow
            locale={locale}
            label={t(locale, 'labelSiderealRotation')}
            value={rotationValue}
            note={rotationNote}
          />
        ) : null}
      </details>

      {facts.surfaceGravityMs2 != null ||
      facts.meanDensityKgM3 != null ||
      facts.escapeVelocityKmS != null ||
      pressure ? (
        <details className="fact-group">
          <summary>{t(locale, 'groupSurface')}</summary>
          {facts.surfaceGravityMs2 != null ? (
            <FactRow
              locale={locale}
              label={t(locale, 'labelGravity')}
              value={formatGravity(facts.surfaceGravityMs2, locale)}
              note={localizeNote(facts.gravityNote, locale)}
            />
          ) : null}
          {facts.meanDensityKgM3 != null ? (
            <FactRow
              locale={locale}
              label={t(locale, 'labelDensity')}
              value={formatDensity(facts.meanDensityKgM3, locale)}
            />
          ) : null}
          {facts.escapeVelocityKmS != null ? (
            <FactRow
              locale={locale}
              label={t(locale, 'labelEscape')}
              value={formatEscape(facts.escapeVelocityKmS, locale)}
            />
          ) : null}
          {pressure ? (
            <FactRow
              locale={locale}
              label={t(locale, 'labelPressure')}
              value={pressure.value}
              note={localizeNote(pressure.note, locale)}
            />
          ) : null}
        </details>
      ) : null}

      <p className="fact-source">
        {t(locale, 'sourcePrefix')}
        {officialSourcesLocalized(officialFactSources(id), locale).map((source, index) => (
          <span key={source.url + source.label}>
            {index > 0 ? ' · ' : null}
            <a href={source.url} target="_blank" rel="noopener noreferrer">
              {source.label}
            </a>
          </span>
        ))}
      </p>
    </section>
  )
}
