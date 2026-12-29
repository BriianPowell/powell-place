import {
  type PointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react'

type Point = { x: number; y: number }

function clampPosition(
  position: Point,
  dialog: HTMLDialogElement,
  desktop: HTMLElement
): Point {
  return {
    x: Math.max(
      0,
      Math.min(position.x, desktop.clientWidth - dialog.offsetWidth)
    ),
    y: Math.max(
      0,
      Math.min(position.y, desktop.clientHeight - dialog.offsetHeight)
    ),
  }
}

export function useDialogDrag(dialogRef: RefObject<HTMLDialogElement | null>) {
  const [position, setPosition] = useState<Point | null>(null)
  const drag = useRef<{ pointerId: number; offset: Point } | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    const desktop = dialog?.parentElement
    if (!dialog || !desktop || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() => {
      setPosition((previous) => {
        if (!previous) return previous
        const next = clampPosition(previous, dialog, desktop)
        return next.x === previous.x && next.y === previous.y ? previous : next
      })
    })
    observer.observe(desktop)
    observer.observe(dialog)
    return () => observer.disconnect()
  }, [dialogRef])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (
      !event.isPrimary ||
      event.button !== 0 ||
      (event.target as Element).closest('button')
    )
      return
    const dialog = dialogRef.current
    if (!dialog) return

    const { left, top } = dialog.getBoundingClientRect()
    drag.current = {
      pointerId: event.pointerId,
      offset: { x: event.clientX - left, y: event.clientY - top },
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const session = drag.current
    const dialog = dialogRef.current
    const desktop = dialog?.parentElement
    if (
      !session ||
      event.pointerId !== session.pointerId ||
      !dialog ||
      !desktop
    )
      return

    const bounds = desktop.getBoundingClientRect()
    setPosition(
      clampPosition(
        {
          x: event.clientX - bounds.left - session.offset.x,
          y: event.clientY - bounds.top - session.offset.y,
        },
        dialog,
        desktop
      )
    )
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId === event.pointerId) drag.current = null
  }

  return {
    position,
    titleBarEvents: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onLostPointerCapture: endDrag,
    },
  }
}
