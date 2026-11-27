import { OptionsPanel } from './components/OptionsPanel'
import { PadGrid } from './components/PadGrid'
import { Toolbar } from './components/Toolbar'
import { useNumpadHotkeys } from './hooks/useNumpadHotkeys'
import { useSoundboard } from './hooks/useSoundboard'
import { I18nProvider, useI18n } from './i18n/I18nContext'
import type { MessageKey } from './i18n/locales'

function AppContent({ sb }: { sb: ReturnType<typeof useSoundboard> }) {
  const { t } = useI18n()
  useNumpadHotkeys(sb.triggerByHotkey, sb.ready && !sb.optionsOpen)

  if (!sb.ready) {
    return (
      <div className="boot">
        <p>{t('loading')}</p>
      </div>
    )
  }

  const errorText =
    sb.error && (['needsDesktop'] as MessageKey[]).includes(sb.error as MessageKey)
      ? t(sb.error as MessageKey)
      : sb.error

  return (
    <div className="app">
      <Toolbar
        masterVolume={sb.board.masterVolume}
        meterLevel={sb.meterLevel}
        appVersion={sb.appVersion}
        onMasterVolume={sb.setMasterVolume}
        onStopAll={sb.stopAll}
        onOpenOptions={() => sb.setOptionsOpen(true)}
      />

      {errorText ? (
        <div className="banner banner--error" role="alert">
          <span>{errorText}</span>
          <button type="button" onClick={() => sb.setError(null)}>
            {t('errorDismiss')}
          </button>
        </div>
      ) : null}

      <PadGrid
        pads={sb.board.pads}
        flashKey={sb.flashKey}
        editMode={sb.editMode}
        onPlay={sb.triggerPad}
        onAssign={sb.assignToPad}
        onClear={sb.clearPad}
        onVolume={sb.setPadVolume}
        onToggleEdit={() => sb.setEditMode((v) => !v)}
      />

      <footer className="footer">
        <span>{t('footer')}</span>
      </footer>

      <OptionsPanel
        open={sb.optionsOpen}
        locale={sb.board.locale}
        appVersion={sb.appVersion}
        onLocale={sb.setLocale}
        onClose={() => sb.setOptionsOpen(false)}
      />
    </div>
  )
}

export default function App() {
  const sb = useSoundboard()

  return (
    <I18nProvider locale={sb.board.locale}>
      <AppContent sb={sb} />
    </I18nProvider>
  )
}
