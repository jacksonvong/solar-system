import { useProgress } from '@react-three/drei'
import { useEffect, useState } from 'react'
import { useLocale } from '../i18n/locale'
import { t } from '../i18n/messages'

export function LoadingOverlay() {
  const locale = useLocale()
  const { progress, active } = useProgress()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (progress >= 100 && !active) {
      const id = window.setTimeout(() => setReady(true), 250)
      return () => window.clearTimeout(id)
    }
  }, [progress, active])

  if (ready) return null

  return (
    <div className="loader" role="status" aria-live="polite">
      <div className="loader-inner">
        <div className="loader-sun" />
        <p>{t(locale, 'loading')}</p>
        <div className="loader-bar">
          <span style={{ width: `${Math.min(100, progress)}%` }} />
        </div>
        <small>{Math.round(Math.min(100, progress))}%</small>
      </div>
    </div>
  )
}
