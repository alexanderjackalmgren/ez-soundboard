import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { formatCombo } from '../lib/hotkeys'
import { PAD_HOLD_REPEAT_MS } from '../lib/audioEngine'
import { MEDIA_DRAG_MIME, readMediaDragData } from '../lib/mediaDrag'
import { useI18n } from '../i18n/I18nContext'
import type { MediaLibraryItem, PadSlot } from '../types/soundboard'
import { ColorSwatchPicker } from './ColorSwatchPicker'

interface PadButtonProps {
  pad: PadSlot
  flashing: boolean
  editMode: boolean
  binding: boolean
  onPlay: () => void
  onAssign: () => void
  onAssignMedia: (item: MediaLibraryItem) => void
  onClear: () => void
  onVolume: (volume: number) => void
  onRename: (name: string) => void
  onStartBind: () => void
  onClearBind: () => void
  onColor: (color: string | null) => void
}

export function PadButton({
  pad,
  flashing,
  editMode,
  binding,
  onPlay,
  onAssign,
  onAssignMedia,
  onClear,
  onVolume,
  onRename,
  onStartBind,
  onClearBind,
  onColor,
}: PadButtonProps) {
  const { t } = useI18n()
  const hasClip = Boolean(pad.clip)
  const tint = pad.color || undefined
  const holdTimer = useRef<number | null>(null)
  const renameRef = useRef<HTMLInputElement>(null)
  const [dropArmed, setDropArmed] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (!editMode) setRenaming(false)
  }, [editMode])

  useEffect(() => {
    if (!renaming) return
    renameRef.current?.focus()
    renameRef.current?.select()
  }, [renaming])

  function clearHold() {
    if (holdTimer.current != null) {
      window.clearInterval(holdTimer.current)
      holdTimer.current = null
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (editMode || renaming) return
    if (!hasClip) return
    if (event.button !== 0) return
    event.preventDefault()
    onPlay()
    clearHold()
    holdTimer.current = window.setInterval(() => onPlay(), PAD_HOLD_REPEAT_MS)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function handlePointerEnd(event: PointerEvent<HTMLButtonElement>) {
    clearHold()
    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      // ignore
    }
  }

  function handleMainClick() {
    if (renaming) return
    if (editMode) {
      void onAssign()
    }
  }

  function startRename() {
    if (!pad.clip) return
    setDraft(pad.clip.name)
    setRenaming(true)
  }

  function commitRename() {
    if (!renaming) return
    const next = draft.trim()
    if (next && next !== pad.clip?.name) onRename(next)
    setRenaming(false)
  }

  function cancelRename() {
    setRenaming(false)
  }

  function onRenameKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      commitRename()
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      cancelRename()
    }
  }

  function handleDragOver(event: DragEvent<HTMLElement>) {
    if (![...event.dataTransfer.types].includes(MEDIA_DRAG_MIME)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setDropArmed(true)
  }

  function handleDragLeave() {
    setDropArmed(false)
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    setDropArmed(false)
    const item = readMediaDragData(event.dataTransfer)
    if (item) onAssignMedia(item)
  }

  const label = binding
    ? t('pressKey')
    : hasClip
      ? pad.clip!.name
      : editMode
        ? t('assignAudio')
        : t('emptyPad')

  return (
    <article
      className={[
        'pad',
        flashing ? 'pad--flash' : '',
        editMode ? 'pad--edit' : '',
        binding ? 'pad--binding' : '',
        !hasClip ? 'pad--empty' : '',
        tint ? 'pad--tinted' : '',
        dropArmed ? 'pad--drop' : '',
        renaming ? 'pad--renaming' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={tint ? ({ '--pad-tint': tint } as CSSProperties) : undefined}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {renaming && hasClip ? (
        <div className="pad__rename-wrap">
          <span className="pad__hotkey-badge">{formatCombo(pad.hotkey)}</span>
          <input
            ref={renameRef}
            className="pad__rename-input"
            value={draft}
            aria-label={t('renamePad')}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={onRenameKey}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      ) : (
        <div className="pad__label">
          <button
            type="button"
            className="pad__trigger"
            onClick={handleMainClick}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onPointerLeave={handlePointerEnd}
            title={
              editMode
                ? t('assignAudio')
                : hasClip
                  ? `${pad.clip!.name} — ${t('padHoldHint')}`
                  : t('emptyPad')
            }
          >
            <span className="pad__hotkey-badge">{formatCombo(pad.hotkey)}</span>
            <span className="pad__name-display">{label}</span>
          </button>
          {editMode && hasClip ? (
            <button
              type="button"
              className="pad__pen"
              title={t('renamePad')}
              aria-label={t('renamePad')}
              onClick={(e) => {
                e.stopPropagation()
                startRename()
              }}
            >
              ✎
            </button>
          ) : null}
        </div>
      )}

      {editMode ? (
        <div className="pad__bind-row">
          <ColorSwatchPicker color={pad.color} onChange={onColor} label={t('pickPadColor')} />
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
            max={2}
            step={0.01}
            value={pad.clip!.volume}
            aria-label={`${t('padVolume')} ${formatCombo(pad.hotkey)}`}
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
