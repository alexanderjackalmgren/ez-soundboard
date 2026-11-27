import { useEffect, useState } from 'react'
import type { SceneWidgetInfo } from '../types/soundboard'

const fallback: SceneWidgetInfo = {
  visible: true,
  extended: false,
  sceneName: 'Scene',
  sceneIndex: 0,
  sceneCount: 1,
  sceneNames: ['Scene'],
  cols: 3,
  rows: 1,
  pads: [],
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
        pads: Array.isArray(next.pads) ? next.pads : [],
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
  const cols = Math.max(1, info.cols || 3)

  function triggerPad(padId: string, empty: boolean) {
    if (empty || !window.ezApi?.triggerWidgetPad) return
    void window.ezApi.triggerWidgetPad(padId)
  }

  return (
    <div className={`scene-widget${info.extended ? ' scene-widget--extended' : ''}`}>
      <div className="scene-widget__header">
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
      </div>

      {info.extended ? (
        <div
          className="scene-widget__pads"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {info.pads.map((pad) => (
            <button
              key={pad.id}
              type="button"
              className={`scene-widget__pad${pad.empty ? ' is-empty' : ''}`}
              disabled={pad.empty}
              title={pad.name}
              onClick={() => triggerPad(pad.id, pad.empty)}
            >
              <span>{pad.name}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
