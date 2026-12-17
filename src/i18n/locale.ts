import { create } from 'zustand'
import { BODY_LIST, MOON, SUN, findPlanet, type BodyId } from '../data/bodies'
import { findMoon } from '../data/moons'
export type Locale = 'zh' | 'en'

export const LOCALE_STORAGE_KEY = 'solar-system-locale'

export function isLocale(value: unknown): value is Locale {
  return value === 'zh' || value === 'en'
}

export function readStoredLocale(): Locale {
  try {
    const value = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    if (isLocale(value)) return value
  } catch {
    // Ignore blocked or unavailable storage.
  }
  return 'zh'
}

function persistLocale(locale: Locale) {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // Ignore blocked or unavailable storage.
  }
}

type LocaleState = {
  locale: Locale
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
}

export const useLocaleStore = create<LocaleState>((set) => ({
  locale: typeof window === 'undefined' ? 'zh' : readStoredLocale(),
  setLocale: (locale) => {
    persistLocale(locale)
    set({ locale })
  },
  toggleLocale: () =>
    set((state) => {
      const locale: Locale = state.locale === 'zh' ? 'en' : 'zh'
      persistLocale(locale)
      return { locale }
    }),
}))

export function useLocale(): Locale {
  return useLocaleStore((state) => state.locale)
}

export function bodyDisplayName(id: BodyId, locale: Locale, full = false): string {
  const moon = findMoon(id)
  if (moon) {
    if (locale === 'en') return moon.nameEn
    return full ? moon.nameZhFull : moon.nameZh
  }
  if (id === 'sun') return locale === 'en' ? SUN.nameEn : SUN.nameZh
  if (id === 'moon') return locale === 'en' ? MOON.nameEn : MOON.nameZh
  const planet = findPlanet(id)
  if (planet) return locale === 'en' ? planet.nameEn : planet.nameZh
  const listed = BODY_LIST.find((body) => body.id === id)
  if (listed) return locale === 'en' ? listed.nameEn : listed.nameZh
  return id
}
