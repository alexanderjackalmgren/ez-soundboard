import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { formatCombo } from '../lib/hotkeys'
import { useI18n } from '../i18n/I18nContext'
import type { Scene } from '../types/soundboard'

interface SceneTabsProps {
  scenes: Scene[]
  activeSceneId: string
  bindingSceneId: string | null
  onSelect: (id: string) => void
  onAdd: () => void
  onRename: (id: string, name: string) => void
  onRemove: (id: string) => void
  onStartBind: (id: string) => void
  onClearBind: (id: string) => void
}

export function SceneTabs({
  scenes,
  activeSceneId,
  bindingSceneId,
  onSelect,
  onAdd,
  onRename,
  onRemove,
  onStartBind,
  onClearBind,
}: SceneTabsProps) {
  const { t } = useI18n()
  const active = scenes.find((s) => s.id === activeSceneId)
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
      {active ? (
        <div className="scenes__bind-row">
          <button
            type="button"
            className={`scenes__bind ${bindingSceneId === active.id ? 'scenes__bind--active' : ''}`}
            onClick={() => onStartBind(active.id)}
            title={t('bindScene')}
          >
            ⌨ {bindingSceneId === active.id ? t('pressCombo') : t('bindScene')}
          </button>
          {active.switchCombo ? (
            <button
              type="button"
              className="scenes__unbind"
              onClick={() => onClearBind(active.id)}
              title={`${t('clearBind')} (${formatCombo(active.switchCombo)})`}
            >
              {formatCombo(active.switchCombo)} ×
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="scenes__tabs" role="tablist" aria-label={t('scenes')}>
        {scenes.map((scene) => {
          const selected = scene.id === activeSceneId
          const editing = scene.id === editingId

          return (
            <div
              key={scene.id}
              className={`scenes__tab-wrap ${selected ? 'scenes__tab-wrap--active' : ''}`}
              role="presentation"
            >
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
                  {scene.switchCombo ? (
                    <span className="scenes__combo">{formatCombo(scene.switchCombo)}</span>
                  ) : null}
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
