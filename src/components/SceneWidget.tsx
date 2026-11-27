import { useEffect, useState } from 'react'
import type { SceneWidgetInfo } from '../types/soundboard'

const fallback: SceneWidgetInfo = {
  visible: true,
  sceneName: 'Scene',
  sceneIndex: 0,
  sceneCount: 1,
}

/** Tiny always-on-top indicator window (#widget). */
export function SceneWidget() {
  const [info, setInfo] = useState<SceneWidgetInfo>(fallback)

  useEffect(() => {
    if (!window.ezApi?.onSceneWidgetInfo) return
    return window.ezApi.onSceneWidgetInfo(setInfo)
  }, [])

  return (
    <div className="scene-widget">
      <span className="scene-widget__label">Scene</span>
      <strong className="scene-widget__name">{info.sceneName}</strong>
      <span className="scene-widget__index">
        {info.sceneIndex + 1}/{info.sceneCount}
      </span>
    </div>
  )
}
