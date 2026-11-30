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
  centeredRect,
  clampRect,
  HYDRATION_RECT,
  maximizedRect,
  type WindowRect,
} from './windowGeometry'

type DragSession = {
  target: HTMLElement
  pointerId: number
  pointerX: number
  pointerY: number
  originX: number
  originY: number
}

type ResizeSession = {
  target: HTMLElement
  pointerId: number
  pointerX: number
  pointerY: number
  originWidth: number
  originHeight: number
}

export function useDraggableResizable() {
  const desktopRef = useRef<HTMLDivElement>(null)
  const [rect, setRect] = useState<WindowRect>(HYDRATION_RECT)
  const [isMaximized, setIsMaximized] = useState(false)
  const [isPositionReady, setIsPositionReady] = useState(false)
  const restoreRect = useRef<WindowRect | null>(null)
  const dragSession = useRef<DragSession | null>(null)
  const resizeSession = useRef<ResizeSession | null>(null)

  const getBounds = useCallback(() => {
    return (
      desktopRef.current?.getBoundingClientRect() ??
      new DOMRect(0, 0, window.innerWidth, window.innerHeight)
    )
  }, [])

  useLayoutEffect(() => {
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
      if (!desktopRef.current?.isConnected) return

      if (dragSession.current) {
        const { pointerX, pointerY, originX, originY } = dragSession.current
        const dx = event.clientX - pointerX
        const dy = event.clientY - pointerY
        setRect((current) =>
          clampRect(
            {
              ...current,
              x: originX + dx,
              y: originY + dy,
            },
            getBounds()
          )
        )
      }

      if (resizeSession.current) {
        const { pointerX, pointerY, originWidth, originHeight } =
          resizeSession.current
        const dx = event.clientX - pointerX
        const dy = event.clientY - pointerY
        setRect((current) =>
          clampRect(
            {
              ...current,
              width: originWidth + dx,
              height: originHeight + dy,
            },
            getBounds()
          )
        )
      }
    }

    const releaseCapture = (session: DragSession | ResizeSession | null) => {
      if (!session) return
      try {
        session.target.releasePointerCapture(session.pointerId)
      } catch {
        /* pointer already released */
      }
    }

    const endInteraction = () => {
      releaseCapture(dragSession.current)
      releaseCapture(resizeSession.current)
      dragSession.current = null
      resizeSession.current = null
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', endInteraction)
    window.addEventListener('pointercancel', endInteraction)

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', endInteraction)
      window.removeEventListener('pointercancel', endInteraction)
      dragSession.current = null
      resizeSession.current = null
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
    }
  }, [getBounds])

  const startDrag = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return
      if (isMaximized) return
      if ((event.target as HTMLElement).closest('button, a')) return

      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      dragSession.current = {
        target: event.currentTarget,
        pointerId: event.pointerId,
        pointerX: event.clientX,
        pointerY: event.clientY,
        originX: rect.x,
        originY: rect.y,
      }
      document.body.style.userSelect = 'none'
      document.body.style.cursor = 'move'
    },
    [isMaximized, rect.x, rect.y]
  )

  const startResize = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return
      if (isMaximized) return

      event.preventDefault()
      event.stopPropagation()
      event.currentTarget.setPointerCapture(event.pointerId)
      resizeSession.current = {
        target: event.currentTarget,
        pointerId: event.pointerId,
        pointerX: event.clientX,
        pointerY: event.clientY,
        originWidth: rect.width,
        originHeight: rect.height,
      }
      document.body.style.userSelect = 'none'
      document.body.style.cursor = 'nwse-resize'
    },
    [isMaximized, rect.width, rect.height]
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
