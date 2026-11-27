import { useEffect, useState } from 'react'
import type { SceneWidgetInfo } from '../types/soundboard'

const fallback: SceneWidgetInfo = {
  visible: true,
  sceneName: 'Scene',
  sceneIndex: 0,
  sceneCount: 1,
  sceneNames: ['Scene'],
}

/** Tiny always-on-top indicator window (#widget). */
export function SceneWidget() {
  const [info, setInfo] = useState<SceneWidgetInfo>(fallback)

  useEffect(() => {
    if (!window.ezApi?.onSceneWidgetInfo) return
    return window.ezApi.onSceneWidgetInfo((next) => {
      setInfo({
        ...fallback,
        ...next,
        sceneNames:
          Array.isArray(next.sceneNames) && next.sceneNames.length
            ? next.sceneNames
            : [next.sceneName || 'Scene'],
      })
    })
  }, [])

  const names =
    info.sceneNames.length > 0
      ? info.sceneNames
      : Array.from({ length: Math.max(1, info.sceneCount) }, (_, i) =>
          i === info.sceneIndex ? info.sceneName : `Scene ${i + 1}`,
        )
  const index = Math.min(Math.max(0, info.sceneIndex), names.length - 1)

  return (
    <div className="scene-widget">
      <span className="scene-widget__label">Scene</span>

      <div className="scene-widget__dial" aria-live="polite">
        <div
          className="scene-widget__reel"
          style={{ transform: `translateY(${-index * 100}%)` }}
        >
          {names.map((name, i) => (
            <div
              key={`${i}-${name}`}
              className={`scene-widget__slot${i === index ? ' is-active' : ''}`}
            >
              {name}
            </div>
          ))}
        </div>
        <div className="scene-widget__mask scene-widget__mask--top" />
        <div className="scene-widget__mask scene-widget__mask--bottom" />
      </div>

      <span className="scene-widget__index">
        {index + 1}/{names.length}
      </span>

      <span
        className="scene-widget__help"
        title="Disable in Options → Always-on-top scene indicator · Stäng av under Inställningar"
        aria-label="Disable in Options"
      >
        ?
      </span>
    </div>
  )
}
