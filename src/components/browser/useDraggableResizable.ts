'use client'

import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import {
  applyPointerDelta,
  centeredRect,
  clampRect,
  HYDRATION_RECT,
  maximizedRect,
  type PointerInteractionKind,
  type WindowRect,
} from './windowGeometry'

type PointerSession = {
  kind: PointerInteractionKind
  target: HTMLElement
  pointerId: number
  pointerX: number
  pointerY: number
  origin: WindowRect
}

const INTERACTION_CURSOR: Record<PointerInteractionKind, string> = {
  drag: 'move',
  resize: 'nwse-resize',
}

export function useDraggableResizable() {
  const desktopRef = useRef<HTMLDivElement>(null)
  const [rect, setRect] = useState<WindowRect>(HYDRATION_RECT)
  const [isMaximized, setIsMaximized] = useState(false)
  const [isPositionReady, setIsPositionReady] = useState(false)
  const restoreRect = useRef<WindowRect | null>(null)
  const pointerSession = useRef<PointerSession | null>(null)

  const getBounds = useCallback(() => {
    return (
      desktopRef.current?.getBoundingClientRect() ??
      new DOMRect(0, 0, window.innerWidth, window.innerHeight)
    )
  }, [])

  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Measure the desktop after mount and center the window before it paints.
    setRect(centeredRect(getBounds()))
    setIsPositionReady(true)
  }, [getBounds])

  useEffect(() => {
    const onResize = () => {
      setRect((current) =>
        isMaximized
          ? maximizedRect(getBounds())
          : clampRect(current, getBounds())
      )
    }

    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [getBounds, isMaximized])

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const session = pointerSession.current
      if (!session || !desktopRef.current?.isConnected) return

      const dx = event.clientX - session.pointerX
      const dy = event.clientY - session.pointerY
      setRect((current) =>
        applyPointerDelta(
          session.kind,
          session.origin,
          current,
          dx,
          dy,
          getBounds()
        )
      )
    }

    const resetInteraction = () => {
      pointerSession.current = null
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
    }

    const endInteraction = () => {
      const session = pointerSession.current
      if (session) {
        try {
          session.target.releasePointerCapture(session.pointerId)
        } catch {
          /* pointer already released */
        }
      }
      resetInteraction()
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', endInteraction)
    window.addEventListener('pointercancel', endInteraction)

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', endInteraction)
      window.removeEventListener('pointercancel', endInteraction)
      resetInteraction()
    }
  }, [getBounds])

  const beginInteraction = useCallback(
    (event: ReactPointerEvent<HTMLElement>, kind: PointerInteractionKind) => {
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      pointerSession.current = {
        kind,
        target: event.currentTarget,
        pointerId: event.pointerId,
        pointerX: event.clientX,
        pointerY: event.clientY,
        origin: rect,
      }
      document.body.style.userSelect = 'none'
      document.body.style.cursor = INTERACTION_CURSOR[kind]
    },
    [rect]
  )

  const startDrag = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return
      if (isMaximized) return
      if ((event.target as HTMLElement).closest('button, a')) return

      beginInteraction(event, 'drag')
    },
    [beginInteraction, isMaximized]
  )

  const startResize = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return
      if (isMaximized) return

      event.stopPropagation()
      beginInteraction(event, 'resize')
    },
    [beginInteraction, isMaximized]
  )

  const toggleMaximize = useCallback(() => {
    const bounds = getBounds()

    if (isMaximized) {
      setRect(clampRect(restoreRect.current ?? centeredRect(bounds), bounds))
      restoreRect.current = null
      setIsMaximized(false)
      return
    }

    restoreRect.current = rect
    setRect(maximizedRect(bounds))
    setIsMaximized(true)
  }, [getBounds, isMaximized, rect])

  return {
    desktopRef,
    isMaximized,
    isPositionReady,
    rect,
    startDrag,
    startResize,
    toggleMaximize,
  }
}
