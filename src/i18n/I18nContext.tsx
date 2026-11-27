import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { messages, type Locale, type MessageKey } from './locales'

interface I18nValue {
  locale: Locale
  t: (key: MessageKey) => string
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({
  locale,
  children,
}: {
  locale: Locale
  children: ReactNode
}) {
  const value = useMemo<I18nValue>(
    () => ({
      locale,
      t: (key) => messages[locale][key] ?? messages.en[key] ?? key,
    }),
    [locale],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
