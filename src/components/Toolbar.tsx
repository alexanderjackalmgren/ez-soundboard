import { useState, type FormEvent } from 'react'

interface ToolbarProps {
  masterVolume: number
  appVersion: string
  onMasterVolume: (value: number) => void
  onAddFiles: () => void
  onAddUrl: (url: string) => Promise<void>
  onStopAll: () => void
}

export function Toolbar({
  masterVolume,
  appVersion,
  onMasterVolume,
  onAddFiles,
  onAddUrl,
  onStopAll,
}: ToolbarProps) {
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleUrlSubmit(event: FormEvent) {
    event.preventDefault()
    if (!url.trim() || busy) return
    setBusy(true)
    try {
      await onAddUrl(url)
      setUrl('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <header className="toolbar">
      <div className="toolbar__brand">
        <h1>EZ Soundboard</h1>
        <span className="toolbar__version">v{appVersion}</span>
      </div>

      <div className="toolbar__actions">
        <button type="button" onClick={onAddFiles}>
          Add files
        </button>
        <form className="toolbar__url" onSubmit={handleUrlSubmit}>
          <input
            type="url"
            placeholder="https://… audio URL"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-label="Audio URL"
          />
          <button type="submit" disabled={busy || !url.trim()}>
            {busy ? '…' : 'Add URL'}
          </button>
        </form>
        <button type="button" className="toolbar__stop" onClick={onStopAll}>
          Stop all
        </button>
        <label className="toolbar__master">
          <span>Master {Math.round(masterVolume * 100)}%</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={masterVolume}
            onChange={(e) => onMasterVolume(Number(e.target.value))}
          />
        </label>
      </div>
    </header>
  )
}
