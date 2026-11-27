import { Toolbar } from './components/Toolbar'
import { ClipPad } from './components/ClipPad'
import { useNumpadHotkeys } from './hooks/useNumpadHotkeys'
import { useSoundboard } from './hooks/useSoundboard'

export default function App() {
  const sb = useSoundboard()
  useNumpadHotkeys(sb.triggerByHotkey, sb.ready)

  if (!sb.ready) {
    return (
      <div className="boot">
        <p>Loading EZ Soundboard…</p>
      </div>
    )
  }

  return (
    <div className="app">
      <Toolbar
        masterVolume={sb.board.masterVolume}
        appVersion={sb.appVersion}
        onMasterVolume={sb.setMasterVolume}
        onAddFiles={() => void sb.addLocalFiles()}
        onAddUrl={sb.addFromUrl}
        onStopAll={sb.stopAll}
      />

      {sb.error ? (
        <div className="banner banner--error" role="alert">
          <span>{sb.error}</span>
          <button type="button" onClick={() => sb.setError(null)}>
            Dismiss
          </button>
        </div>
      ) : null}

      {sb.board.clips.length === 0 ? (
        <section className="empty">
          <h2>No clips yet</h2>
          <p>
            Add local audio files or paste a direct audio URL. Trigger pads with the mouse or the
            numpad.
          </p>
        </section>
      ) : (
        <section className="grid" aria-label="Sound pads">
          {sb.board.clips.map((clip) => (
            <ClipPad
              key={clip.id}
              clip={clip}
              flashing={sb.flashId === clip.id}
              onPlay={() => sb.triggerClip(clip)}
              onRemove={() => void sb.removeClip(clip.id)}
              onVolume={(v) => sb.setClipVolume(clip.id, v)}
              onName={(n) => sb.setClipName(clip.id, n)}
              onHotkey={(k) => sb.setClipHotkey(clip.id, k)}
            />
          ))}
        </section>
      )}

      <footer className="footer">
        <span>Theme-agnostic · mouse click or numpad · per-clip volume</span>
      </footer>
    </div>
  )
}
