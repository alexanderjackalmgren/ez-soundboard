import { formatHotkey } from '../lib/hotkeys'
import { useI18n } from '../i18n/I18nContext'
import type { PadSlot } from '../types/soundboard'

interface PadButtonProps {
  pad: PadSlot
  flashing: boolean
  editMode: boolean
  binding: boolean
  onPlay: () => void
  onAssign: () => void
  onClear: () => void
  onVolume: (volume: number) => void
  onStartBind: () => void
  onClearBind: () => void
}

export function PadButton({
  pad,
  flashing,
  editMode,
  binding,
  onPlay,
  onAssign,
  onClear,
  onVolume,
  onStartBind,
  onClearBind,
}: PadButtonProps) {
  const { t } = useI18n()
  const hasClip = Boolean(pad.clip)

  function handleMainClick() {
    if (editMode) {
      void onAssign()
      return
    }
    if (hasClip) onPlay()
  }

  return (
    <article
      className={[
        'pad',
        flashing ? 'pad--flash' : '',
        editMode ? 'pad--edit' : '',
        binding ? 'pad--binding' : '',
        !hasClip ? 'pad--empty' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        className="pad__trigger"
        onClick={handleMainClick}
        title={editMode ? t('assignAudio') : hasClip ? pad.clip!.name : t('emptyPad')}
      >
        <span className="pad__hotkey-badge">{formatHotkey(pad.hotkey)}</span>
        <span className="pad__name-display">
          {binding
            ? t('pressKey')
            : hasClip
              ? pad.clip!.name
              : editMode
                ? t('assignAudio')
                : t('emptyPad')}
        </span>
      </button>

      {editMode ? (
        <div className="pad__bind-row">
          <button
            type="button"
            className={`pad__bind ${binding ? 'pad__bind--active' : ''}`}
            onClick={(e) => {
              e.stopPropagation()
              onStartBind()
            }}
            title={t('bindKey')}
            aria-label={t('bindKey')}
          >
            <span aria-hidden>⌨</span>
          </button>
          {pad.hotkey ? (
            <button
              type="button"
              className="pad__unbind"
              onClick={(e) => {
                e.stopPropagation()
                onClearBind()
              }}
              title={t('clearBind')}
            >
              {t('clearBind')}
            </button>
          ) : null}
        </div>
      ) : null}

      {hasClip ? (
        <div className="pad__volume">
          <span>
            {t('padVolume')} {Math.round(pad.clip!.volume * 100)}%
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={pad.clip!.volume}
            aria-label={`${t('padVolume')} ${formatHotkey(pad.hotkey)}`}
            onChange={(e) => onVolume(Number(e.target.value))}
            onClick={(e) => e.stopPropagation()}
          />
          {editMode ? (
            <button type="button" className="pad__clear" onClick={onClear}>
              {t('clearPad')}
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}
