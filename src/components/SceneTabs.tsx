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

  return (
    <div className="scenes">
      <div className="scenes__tabs" role="tablist" aria-label={t('scenes')}>
        {active ? (
          <>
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
          </>
        ) : null}

        {scenes.map((scene) => (
          <button
            key={scene.id}
            type="button"
            role="tab"
            aria-selected={scene.id === activeSceneId}
            className={`scenes__tab ${scene.id === activeSceneId ? 'scenes__tab--active' : ''}`}
            onClick={() => onSelect(scene.id)}
          >
            {scene.name}
            {scene.switchCombo ? (
              <span className="scenes__combo">{formatCombo(scene.switchCombo)}</span>
            ) : null}
          </button>
        ))}
        <button type="button" className="scenes__add" onClick={onAdd} title={t('addScene')}>
          +
        </button>
      </div>

      {active ? (
        <div className="scenes__meta">
          <label className="scenes__name">
            <span>{t('sceneName')}</span>
            <input
              type="text"
              value={active.name}
              onChange={(e) => onRename(active.id, e.target.value)}
            />
          </label>
          {scenes.length > 1 ? (
            <button type="button" className="scenes__remove" onClick={() => onRemove(active.id)}>
              {t('removeScene')}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
