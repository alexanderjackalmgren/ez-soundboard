import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type TransitionEvent,
} from 'react'
import { PAD_HOLD_REPEAT_MS } from '../lib/audioEngine'
import { formatCombo } from '../lib/hotkeys'
import {
  DEFAULT_WIDGET_ZOOM,
  WIDGET_ZOOM_STEPS,
  type SceneWidgetInfo,
  type WidgetZoom,
} from '../types/soundboard'

const fallback: SceneWidgetInfo = {
  visible: true,
  extended: true,
  sceneName: 'Scene',
  sceneIndex: 0,
  sceneCount: 1,
  sceneNames: ['Scene'],
  sceneColors: [null],
  sceneCycleCombo: null,
  cols: 3,
  rows: 1,
  pads: [],
  position: null,
  zoom: DEFAULT_WIDGET_ZOOM,
}

function normalizeZoom(value: unknown): WidgetZoom {
  if (typeof value === 'number' && (WIDGET_ZOOM_STEPS as readonly number[]).includes(value)) {
    return value as WidgetZoom
  }
  return DEFAULT_WIDGET_ZOOM
}

/** Tiny always-on-top indicator window (#widget). */
export function SceneWidget() {
  const [info, setInfo] = useState<SceneWidgetInfo>(fallback)
  const [open, setOpen] = useState(true)
  const [flash, setFlash] = useState<{ id: string; token: number } | null>(null)
  const [animName, setAnimName] = useState(fallback.sceneName)
  const [animClass, setAnimClass] = useState('is-idle')
  const prevIndex = useRef(0)
  const flashToken = useRef(0)
  const holdTimer = useRef<number | null>(null)

  function clearHold() {
    if (holdTimer.current != null) {
      window.clearInterval(holdTimer.current)
      holdTimer.current = null
    }
  }

  useEffect(() => () => clearHold(), [])

  useEffect(() => {
    if (!window.ezApi?.onSceneWidgetInfo) return
    return window.ezApi.onSceneWidgetInfo((next) => {
      setInfo({
        ...fallback,
        ...next,
        extended: true,
        sceneNames:
          Array.isArray(next.sceneNames) && next.sceneNames.length
            ? next.sceneNames
            : [next.sceneName || 'Scene'],
        sceneColors: Array.isArray(next.sceneColors) ? next.sceneColors : [null],
        sceneCycleCombo:
          typeof next.sceneCycleCombo === 'string' ? next.sceneCycleCombo : null,
        pads: Array.isArray(next.pads)
          ? next.pads.map((pad) => ({
              ...pad,
              color: typeof pad.color === 'string' ? pad.color : null,
            }))
          : [],
        zoom: normalizeZoom(next.zoom),
      })
    })
  }, [])

  useEffect(() => {
    void window.ezApi?.setWidgetExpanded?.(true)
  }, [])

  useEffect(() => {
    if (!window.ezApi?.onWidgetFlash) return
    return window.ezApi.onWidgetFlash((padId) => {
      flashToken.current += 1
      setFlash({ id: padId, token: flashToken.current })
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
  const sceneColor = info.sceneColors[index] || null
  const zoom = normalizeZoom(info.zoom)
  const zoomIndex = WIDGET_ZOOM_STEPS.indexOf(zoom)
  const canZoomOut = zoomIndex > 0
  const canZoomIn = zoomIndex >= 0 && zoomIndex < WIDGET_ZOOM_STEPS.length - 1

  useEffect(() => {
    const nextName = names[index] ?? 'Scene'
    if (index === prevIndex.current) {
      setAnimName(nextName)
      setAnimClass('is-idle')
      return
    }

    const wrappedForward = prevIndex.current === names.length - 1 && index === 0
    const wrappedBack = prevIndex.current === 0 && index === names.length - 1
    const forward = wrappedForward ? true : wrappedBack ? false : index > prevIndex.current
    prevIndex.current = index

    setAnimClass(forward ? 'is-exit-left' : 'is-exit-right')
    const outTimer = window.setTimeout(() => {
      setAnimName(nextName)
      setAnimClass(forward ? 'is-from-right' : 'is-from-left')
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setAnimClass('is-idle'))
      })
    }, 120)

    return () => window.clearTimeout(outTimer)
  }, [index, names])

  function triggerPad(padId: string, empty: boolean) {
    if (empty || !window.ezApi?.triggerWidgetPad) return
    void window.ezApi.triggerWidgetPad(padId)
  }

  function handlePadPointerDown(
    event: PointerEvent<HTMLButtonElement>,
    padId: string,
    empty: boolean,
  ) {
    if (empty || event.button !== 0) return
    event.preventDefault()
    triggerPad(padId, empty)
    clearHold()
    holdTimer.current = window.setInterval(() => triggerPad(padId, empty), PAD_HOLD_REPEAT_MS)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function handlePadPointerEnd(event: PointerEvent<HTMLButtonElement>) {
    clearHold()
    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      // ignore
    }
  }

  async function toggleOpen() {
    const next = !open
    if (next) {
      await window.ezApi?.setWidgetExpanded?.(true)
      requestAnimationFrame(() => setOpen(true))
    } else {
      setOpen(false)
    }
  }

  function onDrawerTransitionEnd(event: TransitionEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return
    if (!open) void window.ezApi?.setWidgetExpanded?.(false)
  }

  function nudgeZoom(delta: -1 | 1) {
    const nextIndex = Math.min(
      WIDGET_ZOOM_STEPS.length - 1,
      Math.max(0, zoomIndex + delta),
    )
    const next = WIDGET_ZOOM_STEPS[nextIndex]
    if (next === zoom || !window.ezApi?.setWidgetZoom) return
    void window.ezApi.setWidgetZoom(next)
  }

  const rootStyle = {
    '--widget-zoom': String(zoom),
    ...(sceneColor ? { '--widget-scene-tint': sceneColor } : {}),
  } as CSSProperties

  return (
    <div
      className={[
        'scene-widget',
        'scene-widget--extended',
        open ? 'is-open' : '',
        sceneColor ? 'scene-widget--tinted' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={rootStyle}
    >
      <div className="scene-widget__drawer" onTransitionEnd={onDrawerTransitionEnd}>
        <div className="scene-widget__drawer-inner">
          <div
            className="scene-widget__pads"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {info.pads.map((pad) => {
              const flashing = flash?.id === pad.id
              return (
                <button
                  key={pad.id}
                  type="button"
                  className={[
                    'scene-widget__pad',
                    pad.empty ? 'is-empty' : '',
                    pad.color ? 'is-tinted' : '',
                    flashing ? 'is-flashing' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={
                    pad.color ? ({ '--widget-pad-tint': pad.color } as CSSProperties) : undefined
                  }
                  disabled={pad.empty}
                  title={pad.name}
                  onPointerDown={(event) => handlePadPointerDown(event, pad.id, pad.empty)}
                  onPointerUp={handlePadPointerEnd}
                  onPointerCancel={handlePadPointerEnd}
                  onPointerLeave={handlePadPointerEnd}
                >
                  {flashing ? (
                    <span
                      className="scene-widget__pad-sweep"
                      aria-hidden="true"
                      key={flash.token}
                    />
                  ) : null}
                  <span className="scene-widget__pad-label">{pad.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="scene-widget__header">
        <span className="scene-widget__label">Scene</span>

        <div className="scene-widget__nameplate" aria-live="polite">
          <div className={`scene-widget__name ${animClass}`}>{animName}</div>
        </div>

        {info.sceneCycleCombo ? (
          <span className="scene-widget__bind-pill">{formatCombo(info.sceneCycleCombo)}</span>
        ) : null}

        <div className="scene-widget__zoom" role="group" aria-label="Pad size">
          <button
            type="button"
            className="scene-widget__zoom-btn"
            aria-label="Zoom out"
            title="Zoom out"
            disabled={!canZoomOut}
            onClick={() => nudgeZoom(-1)}
          >
            −
          </button>
          <button
            type="button"
            className="scene-widget__zoom-btn"
            aria-label="Zoom in"
            title="Zoom in"
            disabled={!canZoomIn}
            onClick={() => nudgeZoom(1)}
          >
            +
          </button>
        </div>

        <button
          type="button"
          className="scene-widget__toggle"
          aria-expanded={open}
          aria-label={open ? 'Collapse pads' : 'Expand pads'}
          title={open ? 'Collapse' : 'Expand pads'}
          onClick={() => void toggleOpen()}
        >
          <span className="scene-widget__chevron" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
