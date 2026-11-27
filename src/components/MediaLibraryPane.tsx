import { useMemo, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { writeMediaDragData } from '../lib/mediaDrag'
import type { MediaLibraryItem } from '../types/soundboard'

interface MediaLibraryPaneProps {
  items: MediaLibraryItem[]
  loading?: boolean
  onRefresh: () => void
  onOpenFolder: () => void
}

export function MediaLibraryPane({
  items,
  loading = false,
  onRefresh,
  onOpenFolder,
}: MediaLibraryPaneProps) {
  const { t } = useI18n()
  const [filter, setFilter] = useState('')

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || item.fileName.toLowerCase().includes(q),
    )
  }, [filter, items])

  return (
    <aside className="media-library" aria-label={t('mediaLibrary')}>
      <header className="media-library__header">
        <div>
          <h2>{t('mediaLibrary')}</h2>
          <p className="modal__meta">{t('mediaLibraryHint')}</p>
        </div>
        <div className="media-library__actions">
          <button type="button" onClick={onRefresh} disabled={loading} title={t('mediaLibraryRefresh')}>
            {t('mediaLibraryRefresh')}
          </button>
          <button type="button" onClick={onOpenFolder} title={t('openMediaFolder')}>
            {t('openMediaFolder')}
          </button>
        </div>
      </header>

      <label className="media-library__filter">
        <span className="sr-only">{t('mediaLibraryFilter')}</span>
        <input
          type="search"
          value={filter}
          placeholder={t('mediaLibraryFilter')}
          onChange={(e) => setFilter(e.target.value)}
        />
      </label>

      <ul className="media-library__list" role="list">
        {loading && !items.length ? (
          <li className="media-library__empty">{t('loading')}</li>
        ) : null}
        {!loading && !filtered.length ? (
          <li className="media-library__empty">{t('mediaLibraryEmpty')}</li>
        ) : null}
        {filtered.map((item) => (
          <li key={item.filePath}>
            <button
              type="button"
              className="media-library__item"
              draggable
              title={item.fileName}
              onDragStart={(e) => writeMediaDragData(e.dataTransfer, item)}
            >
              <span className="media-library__name">{item.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  )
}
