import type { SoundClip } from '../types/soundboard'

const HOTKEY_OPTIONS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '*', '-', '+', '.', '/', 'Enter'] as const

interface ClipPadProps {
  clip: SoundClip
  flashing: boolean
  onPlay: () => void
  onRemove: () => void
  onVolume: (volume: number) => void
  onName: (name: string) => void
  onHotkey: (hotkey: string | null) => void
}

export function ClipPad({
  clip,
  flashing,
  onPlay,
  onRemove,
  onVolume,
  onName,
  onHotkey,
}: ClipPadProps) {
  return (
    <article className={`pad ${flashing ? 'pad--flash' : ''}`}>
      <button type="button" className="pad__trigger" onClick={onPlay} title="Play (click or numpad)">
        <span className="pad__name-display">{clip.name || 'Untitled'}</span>
        {clip.hotkey ? <span className="pad__hotkey-badge">{clip.hotkey}</span> : null}
      </button>

      <div className="pad__controls">
        <label className="pad__field">
          <span>Name</span>
          <input
            type="text"
            value={clip.name}
            onChange={(e) => onName(e.target.value)}
            onClick={(e) => e.stopPropagation()}
          />
        </label>

        <label className="pad__field">
          <span>Vol {Math.round(clip.volume * 100)}%</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={clip.volume}
            onChange={(e) => onVolume(Number(e.target.value))}
            onClick={(e) => e.stopPropagation()}
          />
        </label>

        <label className="pad__field">
          <span>Numpad</span>
          <select
            value={clip.hotkey ?? ''}
            onChange={(e) => onHotkey(e.target.value || null)}
            onClick={(e) => e.stopPropagation()}
          >
            <option value="">None</option>
            {HOTKEY_OPTIONS.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
        </label>

        <button type="button" className="pad__remove" onClick={onRemove}>
          Remove
        </button>
      </div>
    </article>
  )
}
