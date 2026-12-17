import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { readStoredLocale } from './i18n/locale'
import { t } from './i18n/messages'

const locale = readStoredLocale()
document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN'
document.title = t(locale, 'docTitle')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
