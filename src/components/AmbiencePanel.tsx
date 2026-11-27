import { useI18n } from '../i18n/I18nContext'
import type { AmbienceTrack } from '../types/soundboard'

interface AmbiencePanelProps {
  tracks: AmbienceTrack[]
  ambienceVolume: number
  playing: Record<string, boolean>
  onAdd: () => void
  onRemove: (id: string) => void
  onToggle: (id: string) => void
  onTrackVolume: (id: string, volume: number) => void
  onMasterVolume: (volume: number) => void
  onStopAll: () => void
}

export function AmbiencePanel({
  tracks,
  ambienceVolume,
  playing,
  onAdd,
  onRemove,
  onToggle,
  onTrackVolume,
  onMasterVolume,
  onStopAll,
}: AmbiencePanelProps) {
  const { t } = useI18n()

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
            const isPlaying = Boolean(playing[track.id])
            return (
              <li key={track.id} className={`ambience__item ${isPlaying ? 'ambience__item--playing' : ''}`}>
                <button type="button" className="ambience__play" onClick={() => void onToggle(track.id)}>
                  {isPlaying ? t('stop') : t('play')}
                </button>
                <div className="ambience__info">
                  <span className="ambience__name" title={track.name}>
                    {track.name}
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
