import { useI18n } from '../i18n/I18nContext'
import { MAX_COLS, MAX_ROWS, type MediaLibraryItem, type PadSlot } from '../types/soundboard'
import { PadButton } from './PadButton'

interface PadGridProps {
  pads: PadSlot[]
  rows: number
  cols: number
  flashId: string | null
  editMode: boolean
  bindingPadId: string | null
  onPlay: (padId: string) => void
  onAssign: (padId: string) => void
  onAssignMedia: (padId: string, item: MediaLibraryItem) => void
  onClear: (padId: string) => void
  onVolume: (padId: string, volume: number) => void
  onRename: (padId: string, name: string) => void
  onStartBind: (padId: string) => void
  onClearBind: (padId: string) => void
  onColor: (padId: string, color: string | null) => void
  onRandomizeColors: () => void
  onToggleEdit: () => void
  onAddRow: () => void
  onAddCol: () => void
  onRemoveRow: () => void
  onRemoveCol: () => void
}

export function PadGrid({
  pads,
  rows,
  cols,
  flashId,
  editMode,
  bindingPadId,
  onPlay,
  onAssign,
  onAssignMedia,
  onClear,
  onVolume,
  onRename,
  onStartBind,
  onClearBind,
  onColor,
  onRandomizeColors,
  onToggleEdit,
  onAddRow,
  onAddCol,
  onRemoveRow,
  onRemoveCol,
}: PadGridProps) {
  const { t } = useI18n()
  const canAddRow = rows < MAX_ROWS
  const canAddCol = cols < MAX_COLS
  const canRemoveRow = rows > 1
  const canRemoveCol = cols > 1

  return (
    <div className="board">
      <div className="grid-shell">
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
          <button
            type="button"
            className="board__randomize"
            onClick={onRandomizeColors}
            title={t('randomizePadColorsHint')}
          >
            {t('randomizePadColors')}
          </button>
          {editMode ? <p className="board__hint">{t('editHint')}</p> : null}
          {bindingPadId ? <p className="board__hint board__hint--bind">{t('pressKey')}</p> : null}
        </div>

        <section
          className="grid"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          aria-label="Sound pads"
        >
          {pads.map((pad) => (
            <PadButton
              key={pad.id}
              pad={pad}
              flashing={flashId === pad.id}
              editMode={editMode}
              binding={bindingPadId === pad.id}
              onPlay={() => onPlay(pad.id)}
              onAssign={() => void onAssign(pad.id)}
              onAssignMedia={(item) => onAssignMedia(pad.id, item)}
              onClear={() => void onClear(pad.id)}
              onVolume={(v) => onVolume(pad.id, v)}
              onRename={(name) => onRename(pad.id, name)}
              onStartBind={() => onStartBind(pad.id)}
              onClearBind={() => onClearBind(pad.id)}
              onColor={(color) => onColor(pad.id, color)}
            />
          ))}
        </section>

        <div className="grid-add-group grid-add-group--col">
          <button
            type="button"
            className="grid-add"
            onClick={onAddCol}
            disabled={!canAddCol}
            title={t('addCol')}
            aria-label={t('addCol')}
          >
            +
          </button>
          <button
            type="button"
            className="grid-add"
            onClick={onRemoveCol}
            disabled={!canRemoveCol}
            title={t('removeCol')}
            aria-label={t('removeCol')}
          >
            −
          </button>
        </div>

        <div className="grid-add-group grid-add-group--row">
          <button
            type="button"
            className="grid-add"
            onClick={onAddRow}
            disabled={!canAddRow}
            title={t('addRow')}
            aria-label={t('addRow')}
          >
            +
          </button>
          <button
            type="button"
            className="grid-add"
            onClick={onRemoveRow}
            disabled={!canRemoveRow}
            title={t('removeRow')}
            aria-label={t('removeRow')}
          >
            −
          </button>
        </div>
      </div>
    </div>
  )
}
