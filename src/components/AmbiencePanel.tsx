import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { getAmbienceTransport } from '../lib/audioEngine'
import type { AmbienceTrack } from '../types/soundboard'

interface AmbiencePanelProps {
  tracks: AmbienceTrack[]
  ambienceVolume: number
  playing: Record<string, boolean>
  onAdd: () => void
  onRemove: (id: string) => void
  onPlay: (id: string) => void
  onPause: (id: string) => void
  onStop: (id: string) => void
  onTrackVolume: (id: string, volume: number) => void
  onMasterVolume: (volume: number) => void
  onStopAll: () => void
}

interface TrackTransportView {
  playing: boolean
  paused: boolean
  currentTime: number
  duration: number
}

function formatAmbienceTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00:00'
  const total = Math.floor(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function AmbiencePanel({
  tracks,
  ambienceVolume,
  playing,
  onAdd,
  onRemove,
  onPlay,
  onPause,
  onStop,
  onTrackVolume,
  onMasterVolume,
  onStopAll,
}: AmbiencePanelProps) {
  const { t } = useI18n()
  const durationCacheRef = useRef<Record<string, number>>({})
  const [transport, setTransport] = useState<Record<string, TrackTransportView>>({})

  useEffect(() => {
    const trackIds = new Set(tracks.map((track) => track.id))
    for (const id of Object.keys(durationCacheRef.current)) {
      if (!trackIds.has(id)) delete durationCacheRef.current[id]
    }

    const sync = () => {
      const next: Record<string, TrackTransportView> = {}
      for (const track of tracks) {
        const live = getAmbienceTransport(track.id)
        if (live) {
          if (live.duration > 0) durationCacheRef.current[track.id] = live.duration
          next[track.id] = {
            playing: live.playing,
            paused: live.paused,
            currentTime: live.currentTime,
            duration: live.duration || durationCacheRef.current[track.id] || 0,
          }
        } else {
          next[track.id] = {
            playing: false,
            paused: false,
            currentTime: 0,
            duration: durationCacheRef.current[track.id] || 0,
          }
        }
      }
      setTransport(next)
    }

    sync()
    const timer = window.setInterval(sync, 200)
    return () => window.clearInterval(timer)
  }, [tracks, playing])

  return (
    <section className="ambience" aria-labelledby="ambience-title">
      <header className="ambience__header">
        <div>
          <h2 id="ambience-title">{t('ambience')}</h2>
          <p className="ambience__desc">{t('ambienceDesc')}</p>
        </div>
        <div className="ambience__actions">
          <label className="ambience__master">
            <span>
              {t('ambienceMaster')} {Math.round(ambienceVolume * 100)}%
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={ambienceVolume}
              onChange={(e) => onMasterVolume(Number(e.target.value))}
            />
          </label>
          <button type="button" onClick={onAdd}>
            {t('addAmbience')}
          </button>
          <button type="button" className="toolbar__stop" onClick={onStopAll}>
            {t('stopAmbience')}
          </button>
        </div>
      </header>

      {tracks.length === 0 ? (
        <p className="ambience__empty">{t('ambienceEmpty')}</p>
      ) : (
        <ul className="ambience__list">
          {tracks.map((track) => {
            const view = transport[track.id]
            const isPlaying = Boolean(view?.playing ?? playing[track.id])
            const isPaused = Boolean(view?.paused)
            const currentTime = view?.currentTime ?? 0
            const duration = view?.duration ?? 0

            return (
              <li
                key={track.id}
                className={[
                  'ambience__item',
                  isPlaying ? 'ambience__item--playing' : '',
                  isPaused ? 'ambience__item--paused' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <div className="ambience__controls" role="group" aria-label={track.name}>
                  <button
                    type="button"
                    className="ambience__ctrl ambience__ctrl--play"
                    disabled={isPlaying}
                    onClick={() => void onPlay(track.id)}
                    title={t('play')}
                  >
                    {t('play')}
                  </button>
                  <button
                    type="button"
                    className="ambience__ctrl ambience__ctrl--pause"
                    disabled={!isPlaying}
                    onClick={() => onPause(track.id)}
                    title={t('pause')}
                  >
                    {t('pause')}
                  </button>
                  <button
                    type="button"
                    className="ambience__ctrl ambience__ctrl--stop"
                    disabled={!isPlaying && !isPaused}
                    onClick={() => void onStop(track.id)}
                    title={t('stop')}
                  >
                    {t('stop')}
                  </button>
                </div>

                <div className="ambience__info">
                  <span className="ambience__name" title={track.name}>
                    {track.name}
                  </span>
                  <span className="ambience__time" aria-live="off">
                    {formatAmbienceTime(currentTime)} / {formatAmbienceTime(duration)}
                  </span>
                </div>

                <label className="ambience__vol">
                  <span>
                    {t('padVolume')} {Math.round(track.volume * 100)}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={track.volume}
                    onChange={(e) => onTrackVolume(track.id, Number(e.target.value))}
                  />
                </label>

                <button type="button" className="pad__clear" onClick={() => void onRemove(track.id)}>
                  {t('clearPad')}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
