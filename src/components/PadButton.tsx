import { useI18n } from '../i18n/I18nContext'
import type { PadSlot } from '../types/soundboard'

interface PadButtonProps {
  pad: PadSlot
  flashing: boolean
  editMode: boolean
  onPlay: () => void
  onAssign: () => void
  onClear: () => void
  onVolume: (volume: number) => void
}

export function PadButton({
  pad,
  flashing,
  editMode,
  onPlay,
  onAssign,
  onClear,
  onVolume,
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
        <span className="pad__hotkey-badge">{pad.hotkey}</span>
        <span className="pad__name-display">
          {hasClip ? pad.clip!.name : editMode ? t('assignAudio') : t('emptyPad')}
        </span>
      </button>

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
            aria-label={`${t('padVolume')} ${pad.hotkey}`}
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
