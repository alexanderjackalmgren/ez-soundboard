import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { formatCombo } from '../lib/hotkeys'
import { useI18n } from '../i18n/I18nContext'
import type { Scene } from '../types/soundboard'
import { ColorSwatchPicker } from './ColorSwatchPicker'

interface SceneTabsProps {
  scenes: Scene[]
  activeSceneId: string
  sceneCycleCombo: string | null
  bindingSceneCycle: boolean
  editMode: boolean
  onSelect: (id: string) => void
  onAdd: () => void
  onRename: (id: string, name: string) => void
  onRemove: (id: string) => void
  onColor: (id: string, color: string | null) => void
  onStartCycleBind: () => void
  onClearCycleBind: () => void
}

export function SceneTabs({
  scenes,
  activeSceneId,
  sceneCycleCombo,
  bindingSceneCycle,
  editMode,
  onSelect,
  onAdd,
  onRename,
  onRemove,
  onColor,
  onStartCycleBind,
  onClearCycleBind,
}: SceneTabsProps) {
  const { t } = useI18n()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editingId) return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [editingId])

  function startRename(scene: Scene) {
    onSelect(scene.id)
    setEditingId(scene.id)
    setDraft(scene.name)
  }

  function commitRename() {
    if (!editingId) return
    const name = draft.trim() || 'Scene'
    onRename(editingId, name)
    setEditingId(null)
  }

  function cancelRename() {
    setEditingId(null)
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

  return (
    <div className="scenes">
      <div className="scenes__bind-row">
        <button
          type="button"
          className={`scenes__bind ${bindingSceneCycle ? 'scenes__bind--active' : ''}`}
          onClick={onStartCycleBind}
          title={t('bindScene')}
        >
          ⌨ {bindingSceneCycle ? t('pressCombo') : t('bindScene')}
        </button>
        {sceneCycleCombo ? (
          <button
            type="button"
            className="scenes__unbind"
            onClick={onClearCycleBind}
            title={`${t('clearBind')} (${formatCombo(sceneCycleCombo)})`}
          >
            {formatCombo(sceneCycleCombo)} ×
          </button>
        ) : null}
        <span className="scenes__bind-hint">{t('cycleHint')}</span>
      </div>

      <div className="scenes__tabs" role="tablist" aria-label={t('scenes')}>
        {scenes.map((scene) => {
          const selected = scene.id === activeSceneId
          const editing = scene.id === editingId
          const tint = scene.color || undefined

          return (
            <div
              key={scene.id}
              className={[
                'scenes__tab-wrap',
                selected ? 'scenes__tab-wrap--active' : '',
                tint ? 'scenes__tab-wrap--tinted' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={tint ? ({ '--scene-tint': tint } as CSSProperties) : undefined}
              role="presentation"
            >
              {editMode && !editing ? (
                <ColorSwatchPicker
                  color={scene.color}
                  onChange={(color) => onColor(scene.id, color)}
                  label={t('pickSceneColor')}
                />
              ) : null}

              {editing ? (
                <input
                  ref={inputRef}
                  className="scenes__rename"
                  value={draft}
                  aria-label={t('renameScene')}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={onRenameKey}
                />
              ) : (
                <button
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`scenes__tab ${selected ? 'scenes__tab--active' : ''}`}
                  onClick={() => onSelect(scene.id)}
                  onDoubleClick={() => startRename(scene)}
                >
                  <span className="scenes__tab-name">{scene.name}</span>
                </button>
              )}

              {!editing ? (
                <button
                  type="button"
                  className="scenes__pen"
                  title={t('renameScene')}
                  aria-label={t('renameScene')}
                  onClick={(e) => {
                    e.stopPropagation()
                    startRename(scene)
                  }}
                >
                  ✎
                </button>
              ) : null}

              {selected && scenes.length > 1 && !editing ? (
                <button
                  type="button"
                  className="scenes__tab-remove"
                  title={t('removeScene')}
                  aria-label={t('removeScene')}
                  onClick={(e) => {
                    e.stopPropagation()
                    onRemove(scene.id)
                  }}
                >
                  ×
                </button>
              ) : null}
            </div>
          )
        })}
        <button type="button" className="scenes__add" onClick={onAdd} title={t('addScene')}>
          +
        </button>
      </div>
    </div>
  )
}
