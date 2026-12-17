import { Html } from '@react-three/drei'
import type { BodyId } from '../data/bodies'
import { bodyDisplayName, useLocale } from '../i18n/locale'
import { t } from '../i18n/messages'
import { useSimStore } from '../state/simStore'
import { SpeakableText } from '../ui/SpeakableText'

export function BodyLabel({
  id,
  color,
  radius,
  visible,
  compact = false,
}: {
  id: BodyId
  color: string
  radius: number
  visible: boolean
  compact?: boolean
}) {
  const locale = useLocale()
  const focusBody = useSimStore((s) => s.focusBody)
  const name = bodyDisplayName(id, locale)

  if (!visible) return null

  const onLocate = (event: { stopPropagation: () => void }) => {
    event.stopPropagation()
    focusBody(id)
  }

  return (
    <Html
      position={[0, radius + Math.max(compact ? 0.12 : 0.18, radius * 0.35), 0]}
      center
      sprite
      style={{ pointerEvents: 'none' }}
      zIndexRange={[1, 0]}
    >
      <div
        className={compact ? 'body-label body-label-moon' : 'body-label'}
        style={{ borderColor: `${color}66` }}
        role="button"
        title={`${t(locale, 'clickToSpeak')} · ${locale === 'en' ? `Focus ${name}` : `定位到${name}`}`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={onLocate}
      >
        <SpeakableText text={name} locale={locale} />
      </div>
    </Html>
  )
}
