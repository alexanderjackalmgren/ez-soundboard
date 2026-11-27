import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useI18n } from '../i18n/I18nContext'
import type { MessageKey } from '../i18n/locales'
import type { GrabberAudioItem } from '../types/soundboard'

interface SoundGrabberProps {
  open: boolean
  onClose: () => void
  onDownloaded?: (count: number) => void
}

type GrabberNoteKey =
  | 'grabberNoteFull'
  | 'grabberNotePreview'
  | 'grabberNoteSigned'
  | 'grabberNoteBrowse'

interface GrabberSource {
  label: string
  url: string
  mode: 'scan' | 'browse'
  noteKey: GrabberNoteKey
}

const GRABBER_SOURCES: GrabberSource[] = [
  {
    label: 'Pixabay',
    url: 'https://pixabay.com/sound-effects/',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'Myinstants',
    url: 'https://www.myinstants.com/en/search/?name=dnd',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'Sonilo',
    url: 'https://sonilo.com/royalty-free-sound-effects/soundboard/meme',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'Notification Sounds',
    url: 'https://notificationsounds.com/notification-sounds',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'SoundBible',
    url: 'https://soundbible.com/',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'PacDV',
    url: 'https://www.pacdv.com/sounds/miscellaneous_sounds.html',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'Mixkit',
    url: 'https://mixkit.co/free-sound-effects/',
    mode: 'scan',
    noteKey: 'grabberNotePreview',
  },
  {
    label: 'Freesound',
    url: 'https://freesound.org/search/?q=door',
    mode: 'scan',
    noteKey: 'grabberNotePreview',
  },
  {
    label: 'BBC Sound Effects',
    url: 'https://sound-effects.bbcrewind.co.uk/search?q=door',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'Zedge',
    url: 'https://www.zedge.net/category/notification-sounds/dnd',
    mode: 'scan',
    noteKey: 'grabberNoteSigned',
  },
  {
    label: '101 Soundboards',
    url: 'https://www.101soundboards.com/boards/1012800-tiktok-goofy-ahh-sounds-2-soundboard',
    mode: 'scan',
    noteKey: 'grabberNoteSigned',
  },
  {
    label: 'Tones7',
    url: 'https://www.tones7.com/',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'MobCup',
    url: 'https://mobcup.net/',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'Freetone',
    url: 'https://freetone.org/',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'Mobiles24',
    url: 'https://www.mobiles24.co/downloads/free-mp3-ringtones',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'BigSoundBank',
    url: 'https://bigsoundbank.com/',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'Sonniss GDC',
    url: 'https://sonniss.com/gameaudiogdc',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'MovieWavs',
    url: 'https://www.moviewavs.com/',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'WAVSource',
    url: 'https://www.wavsource.com/',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'Kenney Audio',
    url: 'https://kenney.nl/assets/category:Audio',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: '101 Boards index',
    url: 'https://www.101soundboards.com/boards',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
]

function formatDuration(seconds: number | null): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return '—'
  const s = Math.round(seconds)
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${m}:${rem.toString().padStart(2, '0')}`
}

function SiteList({
  title,
  hint,
  sources,
  busy,
  onUse,
}: {
  title: string
  hint: string
  sources: GrabberSource[]
  busy: boolean
  onUse: (url: string) => void
}) {
  const { t } = useI18n()
  if (!sources.length) return null

  return (
    <section className="grabber__sites">
      <div className="grabber__sites-head">
        <h3>{title}</h3>
        <p className="modal__meta">{hint}</p>
      </div>
      <ul className="grabber__site-list">
        {sources.map((source) => (
          <li key={source.url} className="grabber__site">
            <div className="grabber__site-meta">
              <strong>{source.label}</strong>
              <span>{t(source.noteKey as MessageKey)}</span>
            </div>
            <div className="grabber__site-actions">
              {source.mode === 'scan' ? (
                <button type="button" disabled={busy} onClick={() => onUse(source.url)}>
                  {t('grabberUseSite')}
                </button>
              ) : null}
              <button
                type="button"
                disabled={busy}
                onClick={() => void window.ezApi?.openExternal(source.url)}
              >
                {t('grabberOpenSite')}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function SoundGrabber({ open, onClose, onDownloaded }: SoundGrabberProps) {
  const { t } = useI18n()
  const [pageUrl, setPageUrl] = useState('https://pixabay.com/sound-effects/')
  const [items, setItems] = useState<GrabberAudioItem[]>([])
  const [queued, setQueued] = useState<Set<string>>(() => new Set())
  const [scanning, setScanning] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (open) return
    audioRef.current?.pause()
    setPreviewUrl(null)
    setScanning(false)
    setDownloading(false)
    setError(null)
    setStatus(null)
  }, [open])

  useEffect(() => {
    return () => {
      audioRef.current?.pause()
      audioRef.current = null
    }
  }, [])

  if (!open) return null

  function stopPreview() {
    audioRef.current?.pause()
    if (audioRef.current) audioRef.current.currentTime = 0
    setPreviewUrl(null)
  }

  function togglePreview(url: string) {
    if (previewUrl === url) {
      stopPreview()
      return
    }
    stopPreview()
    const audio = new Audio(url)
    audioRef.current = audio
    setPreviewUrl(url)
    audio.onended = () => setPreviewUrl(null)
    audio.onerror = () => {
      setPreviewUrl(null)
      setError(t('grabberPreviewFailed'))
    }
    void audio.play().catch(() => {
      setPreviewUrl(null)
      setError(t('grabberPreviewFailed'))
    })
  }

  function toggleQueue(url: string) {
    setQueued((prev) => {
      const next = new Set(prev)
      if (next.has(url)) next.delete(url)
      else next.add(url)
      return next
    })
  }

  function queueAll() {
    setQueued(new Set(items.map((item) => item.url)))
  }

  function clearQueue() {
    setQueued(new Set())
  }

  async function scan(event: FormEvent) {
    event.preventDefault()
    if (!window.ezApi?.scanPageForAudio) {
      setError(t('needsDesktop'))
      return
    }
    const trimmed = pageUrl.trim()
    if (!/^https?:\/\//i.test(trimmed)) {
      setError(t('grabberBadUrl'))
      return
    }

    stopPreview()
    setScanning(true)
    setError(null)
    setStatus(t('grabberScanning'))
    setItems([])
    setQueued(new Set())

    try {
      const found = await window.ezApi.scanPageForAudio(trimmed)
      setItems(found)
      setStatus(
        found.length
          ? t('grabberFound').replace('{count}', String(found.length))
          : t('grabberNone'),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : t('grabberScanFailed'))
      setStatus(null)
    } finally {
      setScanning(false)
    }
  }

  async function downloadQueued() {
    if (!window.ezApi?.downloadGrabberItems) {
      setError(t('needsDesktop'))
      return
    }
    const selected = items.filter((item) => queued.has(item.url))
    if (!selected.length) {
      setError(t('grabberQueueEmpty'))
      return
    }

    stopPreview()
    setDownloading(true)
    setError(null)
    setStatus(t('grabberDownloading').replace('{count}', String(selected.length)))

    try {
      const saved = await window.ezApi.downloadGrabberItems(selected)
      setStatus(t('grabberDownloaded').replace('{count}', String(saved.length)))
      setQueued(new Set())
      onDownloaded?.(saved.length)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('grabberDownloadFailed'))
    } finally {
      setDownloading(false)
    }
  }

  const busy = scanning || downloading
  const scanSources = GRABBER_SOURCES.filter((source) => source.mode === 'scan')
  const browseSources = GRABBER_SOURCES.filter((source) => source.mode === 'browse')

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="grabber-title">
      <button type="button" className="modal__backdrop" aria-label={t('close')} onClick={onClose} />
      <div className="modal__card grabber">
        <header className="modal__header">
          <h2 id="grabber-title">{t('grabberTitle')}</h2>
          <button type="button" onClick={onClose} disabled={downloading}>
            {t('close')}
          </button>
        </header>

        <p className="modal__meta">{t('grabberHint')}</p>

        <SiteList
          title={t('grabberSources')}
          hint={t('grabberSourcesHint')}
          sources={scanSources}
          busy={busy}
          onUse={setPageUrl}
        />

        <SiteList
          title={t('grabberBrowseSources')}
          hint={t('grabberBrowseSourcesHint')}
          sources={browseSources}
          busy={busy}
          onUse={setPageUrl}
        />

        <p className="grabber__ext">
          <button
            type="button"
            className="grabber__ext-link"
            disabled={busy}
            onClick={() => void window.ezApi?.openExternal('https://app.ytdown.to/en38/')}
          >
            {t('grabberYtdownLink')}
          </button>
        </p>

        <form className="grabber__scan" onSubmit={(e) => void scan(e)}>
          <label className="modal__field grabber__url-field">
            <span>{t('grabberUrl')}</span>
            <input
              type="url"
              value={pageUrl}
              disabled={busy}
              placeholder="https://…"
              onChange={(e) => setPageUrl(e.target.value)}
            />
          </label>
          <button type="submit" disabled={busy || !pageUrl.trim()}>
            {scanning ? t('grabberScanningBtn') : t('grabberScan')}
          </button>
        </form>

        <div className="grabber__toolbar">
          <span className="grabber__count">
            {t('grabberQueueCount').replace('{count}', String(queued.size))}
          </span>
          <div className="grabber__toolbar-actions">
            <button type="button" disabled={busy || !items.length} onClick={queueAll}>
              {t('grabberQueueAll')}
            </button>
            <button type="button" disabled={busy || !queued.size} onClick={clearQueue}>
              {t('grabberClearQueue')}
            </button>
            <button
              type="button"
              className="grabber__download"
              disabled={busy || !queued.size}
              onClick={() => void downloadQueued()}
            >
              {downloading ? t('grabberDownloadingBtn') : t('grabberDownload')}
            </button>
          </div>
        </div>

        {error ? (
          <p className="grabber__error" role="alert">
            {error}
          </p>
        ) : null}
        {status ? <p className="grabber__status">{status}</p> : null}

        <div className="grabber__list" role="list">
          {!items.length && !scanning ? (
            <p className="grabber__empty">{t('grabberEmpty')}</p>
          ) : null}
          {items.map((item) => {
            const selected = queued.has(item.url)
            const previewing = previewUrl === item.url
            return (
              <div
                key={item.url}
                className={`grabber__row${selected ? ' grabber__row--queued' : ''}`}
                role="listitem"
              >
                <label className="grabber__check">
                  <input
                    type="checkbox"
                    checked={selected}
                    disabled={busy}
                    onChange={() => toggleQueue(item.url)}
                  />
                  <span className="grabber__title" title={item.title}>
                    {item.title}
                  </span>
                </label>
                <span className="grabber__duration">{formatDuration(item.duration)}</span>
                <button
                  type="button"
                  className="grabber__preview"
                  disabled={busy}
                  onClick={() => togglePreview(item.url)}
                >
                  {previewing ? t('stop') : t('play')}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
