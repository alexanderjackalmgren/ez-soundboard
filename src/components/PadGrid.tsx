import { useI18n } from '../i18n/I18nContext'
import type { NumpadKey, PadSlot } from '../types/soundboard'
import { PadButton } from './PadButton'

interface PadGridProps {
  pads: PadSlot[]
  flashKey: string | null
  editMode: boolean
  onPlay: (hotkey: NumpadKey) => void
  onAssign: (hotkey: NumpadKey) => void
  onClear: (hotkey: NumpadKey) => void
  onVolume: (hotkey: NumpadKey, volume: number) => void
  onToggleEdit: () => void
}

export function PadGrid({
  pads,
  flashKey,
  editMode,
  onPlay,
  onAssign,
  onClear,
  onVolume,
  onToggleEdit,
}: PadGridProps) {
  const { t } = useI18n()

  return (
    <div className="board">
      <div className="board__tools">
        <button
          type="button"
          className={`edit-toggle ${editMode ? 'edit-toggle--on' : ''}`}
          onClick={onToggleEdit}
          title={t('edit')}
          aria-pressed={editMode}
        >
          <span className="edit-toggle__icon" aria-hidden>
            ✎
          </span>
          <span>{editMode ? t('editOn') : t('editOff')}</span>
        </button>
        {editMode ? <p className="board__hint">{t('editHint')}</p> : null}
      </div>

      <section className="grid grid--3x3" aria-label="Sound pads">
        {pads.map((pad) => (
          <PadButton
            key={pad.hotkey}
            pad={pad}
            flashing={flashKey === pad.hotkey}
            editMode={editMode}
            onPlay={() => onPlay(pad.hotkey)}
            onAssign={() => void onAssign(pad.hotkey)}
            onClear={() => void onClear(pad.hotkey)}
            onVolume={(v) => onVolume(pad.hotkey, v)}
          />
        ))}
      </section>
    </div>
  )
}
