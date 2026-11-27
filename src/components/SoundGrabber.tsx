import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useI18n } from '../i18n/I18nContext'
import type { MessageKey } from '../i18n/locales'
import type { GrabberAudioItem, YtdlpProgressPayload } from '../types/soundboard'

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
  mode: 'scan' | 'browse'
  noteKey: GrabberNoteKey
  homeUrl: string
  searchTemplate?: string
}

const YTDOWN_URL = 'https://app.ytdown.to/en38/'

const GRABBER_SOURCES: GrabberSource[] = [
  {
    label: 'Pixabay',
    homeUrl: 'https://pixabay.com/sound-effects/',
    searchTemplate: 'https://pixabay.com/sound-effects/search/{slug}/',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'Myinstants',
    homeUrl: 'https://www.myinstants.com/',
    searchTemplate: 'https://www.myinstants.com/en/search/?name={q}',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'Sonilo',
    homeUrl: 'https://sonilo.com/royalty-free-sound-effects/',
    searchTemplate: 'https://sonilo.com/royalty-free-sound-effects/?q={q}',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'Notification Sounds',
    homeUrl: 'https://notificationsounds.com/notification-sounds',
    searchTemplate: 'https://notificationsounds.com/notification-sounds?s={q}',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'SoundBible',
    homeUrl: 'https://soundbible.com/',
    searchTemplate: 'https://soundbible.com/search.php?q={q}',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'PacDV',
    homeUrl: 'https://www.pacdv.com/sounds/',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'Mixkit',
    homeUrl: 'https://mixkit.co/free-sound-effects/',
    searchTemplate: 'https://mixkit.co/free-sound-effects/discover/{slug}/',
    mode: 'scan',
    noteKey: 'grabberNotePreview',
  },
  {
    label: 'Freesound',
    homeUrl: 'https://freesound.org/',
    searchTemplate: 'https://freesound.org/search/?q={q}',
    mode: 'scan',
    noteKey: 'grabberNotePreview',
  },
  {
    label: 'BBC Sound Effects',
    homeUrl: 'https://sound-effects.bbcrewind.co.uk/',
    searchTemplate: 'https://sound-effects.bbcrewind.co.uk/search?q={q}',
    mode: 'scan',
    noteKey: 'grabberNoteFull',
  },
  {
    label: 'Zedge',
    homeUrl: 'https://www.zedge.net/ringtones-and-sounds',
    searchTemplate: 'https://www.zedge.net/find/{slug}',
    mode: 'scan',
    noteKey: 'grabberNoteSigned',
  },
  {
    label: '101 Soundboards',
    homeUrl: 'https://www.101soundboards.com/',
    searchTemplate: 'https://www.101soundboards.com/search?q={q}',
    mode: 'scan',
    noteKey: 'grabberNoteSigned',
  },
  {
    label: 'Tones7',
    homeUrl: 'https://www.tones7.com/',
    searchTemplate: 'https://www.tones7.com/search/?q={q}',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'MobCup',
    homeUrl: 'https://mobcup.net/',
    searchTemplate: 'https://mobcup.net/search?q={q}',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'Freetone',
    homeUrl: 'https://freetone.org/',
    searchTemplate: 'https://freetone.org/search?q={q}',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'Mobiles24',
    homeUrl: 'https://www.mobiles24.co/downloads/free-mp3-ringtones',
    searchTemplate: 'https://www.mobiles24.co/search?q={q}',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'BigSoundBank',
    homeUrl: 'https://bigsoundbank.com/',
    searchTemplate: 'https://bigsoundbank.com/?s={q}',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'Sonniss GDC',
    homeUrl: 'https://sonniss.com/gameaudiogdc',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'MovieWavs',
    homeUrl: 'https://www.moviewavs.com/',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'WAVSource',
    homeUrl: 'https://www.wavsource.com/',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: 'Kenney Audio',
    homeUrl: 'https://kenney.nl/assets/category:Audio',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
  {
    label: '101 Boards index',
    homeUrl: 'https://www.101soundboards.com/boards',
    searchTemplate: 'https://www.101soundboards.com/search?q={q}',
    mode: 'browse',
    noteKey: 'grabberNoteBrowse',
  },
]

function toSlug(query: string): string {
  return query
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function buildSourceUrl(source: GrabberSource, query: string): string {
  const trimmed = query.trim()
  if (!trimmed || !source.searchTemplate) return source.homeUrl
  const slug = toSlug(trimmed) || encodeURIComponent(trimmed)
  return source.searchTemplate
    .replaceAll('{q}', encodeURIComponent(trimmed))
    .replaceAll('{slug}', slug)
}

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
  query,
  busy,
  onUse,
}: {
  title: string
  hint: string
  sources: GrabberSource[]
  query: string
  busy: boolean
  onUse: (source: GrabberSource, url: string) => void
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
        {sources.map((source) => {
          const url = buildSourceUrl(source, query)
          const canSearch = Boolean(source.searchTemplate)
          return (
            <li key={source.homeUrl} className="grabber__site">
              <div className="grabber__site-meta">
                <strong>{source.label}</strong>
                <span>
                  {t(source.noteKey as MessageKey)}
                  {!canSearch ? ` · ${t('grabberNoSiteSearch')}` : ''}
                </span>
              </div>
              <div className="grabber__site-actions">
                {source.mode === 'scan' ? (
                  <button
                    type="button"
                    className="grabber__site-primary"
                    disabled={busy}
                    onClick={() => onUse(source, url)}
                  >
                    {query.trim() && canSearch ? t('grabberSearchSite') : t('grabberUseSite')}
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void window.ezApi?.openExternal(url)}
                >
                  {t('grabberOpenSite')}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function SoundGrabber({ open, onClose, onDownloaded }: SoundGrabberProps) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [pageUrl, setPageUrl] = useState('https://pixabay.com/sound-effects/')
  const [items, setItems] = useState<GrabberAudioItem[]>([])
  const [queued, setQueued] = useState<Set<string>>(() => new Set())
  const [scanning, setScanning] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewVolume, setPreviewVolume] = useState(0.4)
  const [ytUrl, setYtUrl] = useState('')
  const [ytName, setYtName] = useState('')
  const [ytBusy, setYtBusy] = useState(false)
  const [ytStatus, setYtStatus] = useState<string | null>(null)
  const [ytProgress, setYtProgress] = useState<YtdlpProgressPayload | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const previewVolumeRef = useRef(previewVolume)
  previewVolumeRef.current = previewVolume

  useEffect(() => {
    if (open) return
    audioRef.current?.pause()
    setPreviewUrl(null)
    setScanning(false)
    setDownloading(false)
    setError(null)
    setStatus(null)
    setYtBusy(false)
    setYtProgress(null)
  }, [open])

  useEffect(() => {
    if (!open || !window.ezApi?.onYtdlpProgress) return
    return window.ezApi.onYtdlpProgress((payload) => {
      setYtProgress(payload)
      if (payload.phase === 'ensure') setYtStatus(t('grabberYtEnsuring'))
      else if (payload.phase === 'title') setYtStatus(t('grabberYtFetchingTitle'))
      else if (payload.phase === 'extract') setYtStatus(t('grabberYtExtracting'))
      else if (payload.phase === 'download') {
        const pct =
          typeof payload.percent === 'number' ? ` ${Math.round(payload.percent)}%` : ''
        setYtStatus(`${t('grabberYtDownloading')}${pct}`)
      } else if (payload.phase === 'done') {
        setYtStatus(t('grabberYtProgressWorking'))
      }
    })
  }, [open, t])

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = previewVolume
  }, [previewVolume])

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
    audio.volume = previewVolumeRef.current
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

  async function openMediaFolder() {
    if (!window.ezApi?.openMediaFolder) {
      setError(t('needsDesktop'))
      return
    }
    try {
      await window.ezApi.openMediaFolder()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('grabberOpenFolderFailed'))
    }
  }

  function openYtdown() {
    void window.ezApi?.openExternal(YTDOWN_URL)
  }

  async function downloadWithYtDlp() {
    if (!window.ezApi?.ytdlpDownload || !window.ezApi.ytdlpEnsure) {
      setError(t('needsDesktop'))
      return
    }
    const url = ytUrl.trim()
    if (!/^https?:\/\//i.test(url)) {
      setError(t('grabberYtBadUrl'))
      return
    }

    stopPreview()
    setYtBusy(true)
    setError(null)
    setYtProgress({ phase: 'ensure', percent: null })
    setYtStatus(t('grabberYtEnsuring'))

    try {
      const status = await window.ezApi.ytdlpEnsure()
      if (!status.installed) throw new Error(t('grabberYtInstallFailed'))
      setYtStatus(t('grabberYtDownloading'))
      const saved = await window.ezApi.ytdlpDownload({
        url,
        name: ytName.trim() || null,
      })
      setYtProgress({ phase: 'done', percent: 100 })
      setYtStatus(t('grabberYtSaved').replace('{name}', saved.name))
      setYtName(saved.name)
      onDownloaded?.(1)
    } catch (err) {
      setYtStatus(null)
      setYtProgress(null)
      setError(err instanceof Error ? err.message : t('grabberYtFailed'))
    } finally {
      setYtBusy(false)
    }
  }

  async function runScan(targetUrl: string) {
    if (!window.ezApi?.scanPageForAudio) {
      setError(t('needsDesktop'))
      return
    }
    const trimmed = targetUrl.trim()
    if (!/^https?:\/\//i.test(trimmed)) {
      setError(t('grabberBadUrl'))
      return
    }

    stopPreview()
    setPageUrl(trimmed)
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

  async function scan(event: FormEvent) {
    event.preventDefault()
    await runScan(pageUrl)
  }

  function handleUseSite(_source: GrabberSource, url: string) {
    void runScan(url)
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

  const busy = scanning || downloading || ytBusy
  const scanSources = GRABBER_SOURCES.filter((source) => source.mode === 'scan')
  const browseSources = GRABBER_SOURCES.filter((source) => source.mode === 'browse')

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="grabber-title">
      <button type="button" className="modal__backdrop" aria-label={t('close')} onClick={onClose} />
      <div className="modal__card grabber">
        <header className="modal__header grabber__header">
          <h2 id="grabber-title">{t('grabberTitle')}</h2>
          <div className="grabber__header-actions">
            <button type="button" disabled={busy} onClick={() => void openMediaFolder()}>
              {t('openMediaFolder')}
            </button>
            <button type="button" onClick={onClose} disabled={downloading}>
              {t('close')}
            </button>
          </div>
        </header>

        <section className="grabber__youtube">
          <div className="grabber__youtube-copy">
            <strong>{t('grabberYoutubeTitle')}</strong>
            <p className="modal__meta">{t('grabberYoutubeHint')}</p>
          </div>

          <div className="grabber__yt-form">
            <label className="modal__field">
              <span>{t('grabberYtUrl')}</span>
              <input
                type="url"
                value={ytUrl}
                disabled={busy}
                placeholder="https://www.youtube.com/watch?v=…"
                onChange={(e) => setYtUrl(e.target.value)}
              />
            </label>
            <label className="modal__field">
              <span>{t('grabberYtName')}</span>
              <input
                type="text"
                value={ytName}
                disabled={busy}
                placeholder={t('grabberYtNamePlaceholder')}
                onChange={(e) => setYtName(e.target.value)}
              />
            </label>
            <div className="grabber__yt-actions">
              <button
                type="button"
                className="grabber__youtube-btn"
                disabled={busy || !ytUrl.trim()}
                onClick={() => void downloadWithYtDlp()}
              >
                {ytBusy ? t('grabberYtDownloadingBtn') : t('grabberYtDownload')}
              </button>
              <button type="button" disabled={busy} onClick={openYtdown}>
                {t('grabberYtdownFallback')}
              </button>
            </div>
            {ytBusy || ytProgress || ytStatus ? (
              <div
                className="grabber__yt-progress"
                role="status"
                aria-live="polite"
                aria-busy={ytBusy}
              >
                <div className="grabber__yt-progress-meta">
                  <span>{ytStatus || t('grabberYtProgressWorking')}</span>
                  {typeof ytProgress?.percent === 'number' ? (
                    <span className="grabber__yt-progress-pct">
                      {Math.round(ytProgress.percent)}%
                    </span>
                  ) : ytBusy ? (
                    <span className="grabber__yt-progress-pct">…</span>
                  ) : null}
                </div>
                <div
                  className={[
                    'grabber__yt-progress-track',
                    ytBusy && typeof ytProgress?.percent !== 'number'
                      ? 'grabber__yt-progress-track--indeterminate'
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div
                    className="grabber__yt-progress-fill"
                    style={
                      typeof ytProgress?.percent === 'number'
                        ? { width: `${Math.max(2, Math.min(100, ytProgress.percent))}%` }
                        : undefined
                    }
                  />
                </div>
                {ytBusy && (ytProgress?.speed || ytProgress?.eta || ytProgress?.size) ? (
                  <div className="grabber__yt-progress-detail">
                    {[
                      ytProgress.size ? `of ${ytProgress.size}` : null,
                      ytProgress.speed || null,
                      ytProgress.eta
                        ? t('grabberYtEta').replace('{eta}', ytProgress.eta)
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>

        <div className="grabber__body">
          <div className="grabber__find">
            <section className="grabber__panel">
              <div className="grabber__step">
                <span className="grabber__step-num">1</span>
                <div>
                  <h3>{t('grabberStepFind')}</h3>
                  <p className="modal__meta">{t('grabberHint')}</p>
                </div>
              </div>

              <label className="modal__field grabber__query">
                <span>{t('grabberQuery')}</span>
                <input
                  type="search"
                  value={query}
                  disabled={busy}
                  placeholder="door knock, vine boom, tavern…"
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>

              <SiteList
                title={t('grabberSources')}
                hint={t('grabberSourcesHint')}
                sources={scanSources}
                query={query}
                busy={busy}
                onUse={handleUseSite}
              />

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

              <SiteList
                title={t('grabberBrowseSources')}
                hint={t('grabberBrowseSourcesHint')}
                sources={browseSources}
                query={query}
                busy={busy}
                onUse={handleUseSite}
              />
            </section>
          </div>

          <div className="grabber__results">
            <section className="grabber__panel grabber__panel--results">
              <div className="grabber__step">
                <span className="grabber__step-num">2</span>
                <div>
                  <h3>{t('grabberStepSave')}</h3>
                  <p className="modal__meta">{t('grabberResultsHint')}</p>
                </div>
              </div>

              <label className="grabber__preview-vol">
                <span>{t('grabberPreviewVolume')}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(previewVolume * 100)}
                  disabled={busy}
                  aria-valuetext={`${Math.round(previewVolume * 100)}%`}
                  onChange={(e) => setPreviewVolume(Number(e.target.value) / 100)}
                />
                <span className="grabber__preview-vol-value">
                  {Math.round(previewVolume * 100)}%
                </span>
              </label>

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
                  <button type="button" disabled={busy} onClick={() => void openMediaFolder()}>
                    {t('openMediaFolder')}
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
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
