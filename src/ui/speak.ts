import type { Locale } from '../i18n/locale'

export type SpeechLang = 'zh-CN' | 'en-US'

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function speechLangFor(locale: Locale): SpeechLang {
  return locale === 'en' ? 'en-US' : 'zh-CN'
}

function normalizeLang(lang: string): string {
  return lang.replaceAll('_', '-').toLowerCase()
}

function pickVoice(voices: SpeechSynthesisVoice[], lang: SpeechLang): SpeechSynthesisVoice | undefined {
  const wanted = lang.toLowerCase()
  const prefix = wanted.split('-')[0]
  return (
    voices.find((voice) => normalizeLang(voice.lang) === wanted) ??
    voices.find((voice) => normalizeLang(voice.lang).startsWith(wanted)) ??
    voices.find((voice) => normalizeLang(voice.lang) === prefix) ??
    voices.find((voice) => normalizeLang(voice.lang).startsWith(`${prefix}-`))
  )
}

type SpeakState = { speaking: boolean; text: string | null }
type SpeakListener = (state: SpeakState) => void

const listeners = new Set<SpeakListener>()
let activeUtterance: SpeechSynthesisUtterance | null = null
let speakTimer = 0
let voicesHooked = false

function currentState(): SpeakState {
  return { speaking: activeUtterance != null, text: activeUtterance?.text ?? null }
}

function notify() {
  const state = currentState()
  for (const listener of listeners) listener(state)
}

function ensureVoicesHook() {
  if (!speechSupported() || voicesHooked) return
  voicesHooked = true
  const synth = window.speechSynthesis
  const refresh = () => {
    synth.getVoices()
  }
  refresh()
  synth.addEventListener('voiceschanged', refresh)
  synth.onvoiceschanged = refresh
}

function clearSpeakTimer() {
  if (!speakTimer) return
  window.clearTimeout(speakTimer)
  speakTimer = 0
}

export function cancelSpeech() {
  if (!speechSupported()) {
    activeUtterance = null
    notify()
    return
  }
  clearSpeakTimer()
  activeUtterance = null
  window.speechSynthesis.cancel()
  notify()
}

export function speechText(): string | null {
  return activeUtterance?.text ?? null
}

export function isSpeaking(): boolean {
  return activeUtterance != null
}

export function subscribeSpeech(listener: SpeakListener): () => void {
  listeners.add(listener)
  listener(currentState())
  return () => {
    listeners.delete(listener)
  }
}

export function speakText(text: string, locale: Locale): boolean {
  if (!speechSupported()) return false
  const trimmed = text.trim()
  if (!trimmed) return false

  ensureVoicesHook()

  if (activeUtterance && activeUtterance.text === trimmed) {
    cancelSpeech()
    return false
  }

  cancelSpeech()

  const utterance = new SpeechSynthesisUtterance(trimmed)
  utterance.lang = speechLangFor(locale)
  const voice = pickVoice(window.speechSynthesis.getVoices(), utterance.lang as SpeechLang)
  if (voice) utterance.voice = voice

  utterance.onend = () => {
    if (activeUtterance === utterance) {
      activeUtterance = null
      notify()
    }
  }
  utterance.onerror = () => {
    if (activeUtterance === utterance) {
      activeUtterance = null
      notify()
    }
  }

  activeUtterance = utterance
  notify()
  // Chrome may drop a speak() that runs in the same turn as cancel().
  speakTimer = window.setTimeout(() => {
    speakTimer = 0
    if (activeUtterance !== utterance) return
    window.speechSynthesis.speak(utterance)
  }, 0)
  return true
}
