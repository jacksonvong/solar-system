import type { OfficialSourceLink } from '../data/physical'
import { bodyDisplayName, type Locale } from './locale'
import type { BodyId } from '../data/bodies'

const NOTE_EN: Record<string, string> = {
  '昼夜极值的平均，不代表局部': 'Average of day/night extremes, not a local value',
  '接近真空': 'Nearly a vacuum',
  '几乎倒转，逆行': 'Almost upside down, retrograde',
  '1 bar 气压面': '1 bar pressure level',
  '几乎侧躺，自转逆行': 'Almost on its side, retrograde rotation',
  'IAU 2015 名义半径': 'IAU 2015 nominal radius',
  '赤道': 'Equatorial',
  '相对黄道': 'Relative to the ecliptic',
  '16° 纬度的采用值，实际自转随纬度变化':
    'Adopted value at 16° latitude; actual rotation varies with latitude',
  '相对轨道面': 'Relative to the orbital plane',
  '赤道昼夜': 'Equatorial day/night',
  '夜间': 'nighttime',
  '潮汐锁定，自转周期与恒星轨道周期相同':
    'Tidally locked; the rotation period equals the sidereal orbit period',
  '与朔望月相同': 'Same as the synodic month',
  '潮汐锁定；轨道逆行': 'Tidally locked; retrograde orbit',
  '潮汐锁定，自转周期与卡戎公转周期相同':
    "Tidally locked; the rotation period equals Charon's orbital period",
  '大于 90°，自转逆行': 'Greater than 90°, retrograde rotation',
  '约 13 μbar': 'about 13 μbar',
  '表面': 'surface',
  '质心轨道半长轴': 'Barycentric semimajor axis',
  '平均直径': 'Mean diameter',
  '极稀薄，接近真空': 'Extremely tenuous, nearly a vacuum',
  '固体表面位置未知': 'Solid surface level unknown',
}

const SOURCE_EN: Record<string, string> = {
  'NASA NSSDCA 太阳数据表': 'NASA NSSDCA Sun Fact Sheet',
  'NASA NSSDCA 水星数据表': 'NASA NSSDCA Mercury Fact Sheet',
  'NASA NSSDCA 金星数据表': 'NASA NSSDCA Venus Fact Sheet',
  'NASA NSSDCA 地球数据表': 'NASA NSSDCA Earth Fact Sheet',
  'NASA NSSDCA 月球数据表': 'NASA NSSDCA Moon Fact Sheet',
  'NASA NSSDCA 火星数据表': 'NASA NSSDCA Mars Fact Sheet',
  'NASA NSSDCA 木星数据表': 'NASA NSSDCA Jupiter Fact Sheet',
  'NASA NSSDCA 土星数据表': 'NASA NSSDCA Saturn Fact Sheet',
  'NASA NSSDCA 天王星数据表': 'NASA NSSDCA Uranus Fact Sheet',
  'NASA NSSDCA 海王星数据表': 'NASA NSSDCA Neptune Fact Sheet',
  'NASA NSSDCA 冥王星数据表': 'NASA NSSDCA Pluto Fact Sheet',
  'NASA NSSDCA 木星卫星数据表': 'NASA NSSDCA Jovian Satellite Fact Sheet',
  'NASA NSSDCA 土星卫星数据表': 'NASA NSSDCA Saturnian Satellite Fact Sheet',
  'NASA NSSDCA 天王星卫星数据表': 'NASA NSSDCA Uranian Satellite Fact Sheet',
  'NASA NSSDCA 海王星卫星数据表': 'NASA NSSDCA Neptunian Satellite Fact Sheet',
  'NASA NSSDCA 行星数据表': 'NASA NSSDCA Planetary Fact Sheet',
}

const MEAN_DIAMETER_ZH = '平均直径；三轴 '

export function localizeNote(text: string | undefined, locale: Locale): string | undefined {
  if (!text) return undefined
  if (locale === 'zh') return text
  if (NOTE_EN[text]) return NOTE_EN[text]
  if (text.startsWith(MEAN_DIAMETER_ZH)) {
    return `Mean diameter; triaxial ${text.slice(MEAN_DIAMETER_ZH.length)}`
  }
  const VOL_DIAMETER_ZH = '体积等效直径；三轴 '
  if (text.startsWith(VOL_DIAMETER_ZH)) {
    return `Volumetric equivalent diameter; triaxial ${text.slice(VOL_DIAMETER_ZH.length)}`
  }
  if (text.includes(' · ')) {
    const parts = text.split(' · ').map((part) => localizeNote(part, locale) ?? part)
    return parts.join(' · ')
  }
  return text
}

export function localizeSourceLabel(label: string, locale: Locale): string {
  if (locale === 'zh') return label
  return SOURCE_EN[label] ?? label
}

export function officialSourcesLocalized(sources: OfficialSourceLink[], locale: Locale): OfficialSourceLink[] {
  return sources.map((source) => ({ ...source, label: localizeSourceLabel(source.label, locale) }))
}

export function distanceFromParentLabel(parent: string, locale: Locale): string {
  return locale === 'en' ? `Distance from ${parent}` : `距${parent}的距离`
}

export function currentDistanceFromParentLabel(parent: string, locale: Locale): string {
  return locale === 'en' ? `Current Distance from ${parent}` : `当前距${parent}的距离`
}

export function lightTimeNote(bodyName: string, locale: Locale): string {
  return locale === 'en'
    ? `From the current Sun–${bodyName} distance`
    : `按日–${bodyName}当前距离`
}

export function aroundParentNote(parent: string, locale: Locale): string {
  return locale === 'en' ? `Around ${parent}` : `绕${parent}`
}

export function planetRankValue(rank: number, locale: Locale): string {
  return locale === 'en' ? `#${rank} of 8 planets` : `八大行星第 ${rank}`
}

export function planetRankNote(total: number, locale: Locale): string {
  return locale === 'en' ? `${total} planets, by mass` : `共 ${total} 颗，按质量`
}

export function parentMoonRankValue(parent: string, rank: number, locale: Locale): string {
  return locale === 'en' ? `#${rank} among ${parent} moons` : `${parent}卫星第 ${rank}`
}

export function parentMoonRankNote(total: number, locale: Locale): string {
  return locale === 'en' ? `${total} moons, by mass` : `共 ${total} 颗，按质量`
}

export function systemMoonRankValue(rank: number, locale: Locale): string {
  return locale === 'en' ? `#${rank}` : `第 ${rank}`
}

export function systemMoonRankNote(total: number, locale: Locale): string {
  return locale === 'en'
    ? `${total} planetary moons with a published NASA mass`
    : `NASA 已公布质量的行星卫星中，共 ${total} 颗`
}

export function satelliteCountValue(count: number, locale: Locale): string {
  return locale === 'en' ? `${count}` : `${count} 颗`
}

export function locateBodyTitle(name: string, locale: Locale): string {
  return locale === 'en' ? `Focus ${name}` : `定位到${name}`
}

export function factsAriaLabel(name: string, locale: Locale): string {
  return locale === 'en' ? `${name} facts` : `${name}参数`
}

export function parentBodyName(parentId: BodyId | undefined, locale: Locale): string | undefined {
  if (!parentId) return undefined
  return bodyDisplayName(parentId, locale)
}

export function joinNotes(parts: Array<string | undefined>): string | undefined {
  const text = parts.filter(Boolean).join(' · ')
  return text || undefined
}
