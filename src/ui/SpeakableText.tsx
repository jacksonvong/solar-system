import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { useLocale, type Locale } from '../i18n/locale'
import { cancelSpeech, speechSupported, speakText, subscribeSpeech } from './speak'

function speakTitle(locale: Locale, supported: boolean): string {
  if (!supported) return locale === 'en' ? 'Speech not supported' : '当前浏览器不支持朗读'
  return locale === 'en' ? 'Click to speak' : '点击朗读'
}

export function useSpeechState() {
  const [state, setState] = useState(() => ({ speaking: false, text: null as string | null }))
  useEffect(() => subscribeSpeech(setState), [])
  return state
}

/** Cancel speech when `watchKey` changes or the host unmounts, but not on first mount. */
export function useCancelSpeech(watchKey?: string) {
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return () => cancelSpeech()
    }
    cancelSpeech()
    return () => cancelSpeech()
  }, [watchKey])
}

type SpeakableTextProps = {
  text: string
  locale?: Locale
  className?: string
  children?: ReactNode
  title?: string
  as?: 'span' | 'strong' | 'em' | 'p'
}

export function SpeakableText({
  text,
  locale: localeProp,
  className,
  children,
  title,
  as = 'span',
}: SpeakableTextProps) {
  const localeFromStore = useLocale()
  const locale = localeProp ?? localeFromStore
  const supported = speechSupported()
  const { speaking, text: currentText } = useSpeechState()
  const active = speaking && currentText === text.trim()
  const label = title ?? speakTitle(locale, supported)
  const Tag = as

  const activate = () => {
    if (!supported) return
    speakText(text, locale)
  }

  const onClick = (_event: MouseEvent<HTMLElement>) => {
    // Let click bubble so a parent button can still focus the body.
    activate()
  }

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    event.stopPropagation()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    event.stopPropagation()
    activate()
  }

  return (
    <Tag
      className={['speakable', active ? 'is-speaking' : '', className].filter(Boolean).join(' ')}
      role="button"
      tabIndex={0}
      title={label}
      aria-label={`${text} · ${label}`}
      onPointerDown={onPointerDown}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      {children ?? text}
    </Tag>
  )
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M4 9.5h3.2L12 5.8v12.4l-4.8-3.7H4V9.5zm9.25.15c.82.46 1.35 1.33 1.35 2.35s-.53 1.89-1.35 2.35V9.65zm0-3.05A5.76 5.76 0 0 1 18.5 12a5.76 5.76 0 0 1-5.25 5.4v-2.08A3.68 3.68 0 0 0 16.4 12a3.68 3.68 0 0 0-3.15-3.32V6.6z"
      />
    </svg>
  )
}

function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <rect fill="currentColor" x="7" y="7" width="10" height="10" rx="1.5" />
    </svg>
  )
}

export function SpeakIntroButton({ text }: { text: string }) {
  const locale = useLocale()
  const supported = speechSupported()
  const { speaking, text: currentText } = useSpeechState()
  const active = speaking && currentText === text.trim()
  const label = supported
    ? active
      ? locale === 'en'
        ? 'Stop speaking'
        : '停止朗读'
      : locale === 'en'
        ? 'Play introduction'
        : '朗读简介'
    : locale === 'en'
      ? 'Speech not supported'
      : '当前浏览器不支持朗读'

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    if (!supported) return
    speakText(text, 'zh')
  }

  return (
    <button
      type="button"
      className={`fact-speak${active ? ' is-speaking' : ''}`}
      onClick={toggle}
      onPointerDown={(event) => event.stopPropagation()}
      disabled={!supported}
      aria-label={label}
      title={label}
    >
      {active ? <StopIcon /> : <SpeakerIcon />}
    </button>
  )
}
