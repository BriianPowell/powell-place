import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react'
import styles from './styles/displayProperties.module.css'

type Point = { x: number; y: number }
type Size = { width: number; height: number }
const DRAG_THRESHOLD = 5

function clampPosition(
  position: Point,
  button: HTMLElement,
  desktop: HTMLElement
) {
  return {
    x: Math.max(
      0,
      Math.min(position.x, desktop.clientWidth - button.offsetWidth)
    ),
    y: Math.max(
      0,
      Math.min(position.y, desktop.clientHeight - button.offsetHeight)
    ),
  }
}

export function DesktopShortcut({
  desktopRef,
  shortcutRef,
  placement = 'bottom-right',
  availableSpace,
  browserBounds,
  icon,
  iconClassName,
  children,
  onActivate,
  opensDialog,
}: {
  desktopRef: RefObject<HTMLDivElement | null>
  shortcutRef?: RefObject<HTMLButtonElement | null>
  placement?: 'top-left' | 'bottom-right'
  availableSpace: CSSProperties
  browserBounds: (Point & Size) | null
  icon: string
  iconClassName?: string
  children: ReactNode
  onActivate: () => void
  opensDialog?: boolean
}) {
  const [position, setPosition] = useState<Point | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [size, setSize] = useState<Size | null>(null)
  const internalRef = useRef<HTMLButtonElement>(null)
  const buttonRef = shortcutRef ?? internalRef
  const suppressClick = useRef(false)
  const drag = useRef<{
    pointerId: number
    start: Point
    offset: Point
    previousPosition: Point | null
    moved: boolean
  } | null>(null)

  useEffect(() => {
    const desktop = desktopRef.current
    const button = buttonRef.current
    if (!desktop || !button) return

    const observer = new ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = button
      setSize((previous) =>
        previous?.width === width && previous.height === height
          ? previous
          : { width, height }
      )
      setPosition((previous) => {
        if (!previous) return null
        const next = clampPosition(previous, button, desktop)
        return next.x === previous.x && next.y === previous.y ? previous : next
      })
    })
    observer.observe(desktop)
    observer.observe(button, { box: 'border-box' })
    return () => observer.disconnect()
  }, [buttonRef, desktopRef])

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return

    const { left, top } = event.currentTarget.getBoundingClientRect()
    suppressClick.current = false
    drag.current = {
      pointerId: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      offset: { x: event.clientX - left, y: event.clientY - top },
      previousPosition: position,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const session = drag.current
    const desktop = desktopRef.current
    if (!session || session.pointerId !== event.pointerId || !desktop) return
    if (!session.moved) {
      if (
        Math.hypot(
          event.clientX - session.start.x,
          event.clientY - session.start.y
        ) < DRAG_THRESHOLD
      )
        return
      session.moved = true
      suppressClick.current = true
      setIsDragging(true)
    }

    const { left, top } = desktop.getBoundingClientRect()
    setPosition(
      clampPosition(
        {
          x: event.clientX - left - session.offset.x,
          y: event.clientY - top - session.offset.y,
        },
        event.currentTarget,
        desktop
      )
    )
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const session = drag.current
    if (!session || session.pointerId !== event.pointerId) return
    drag.current = null
    const desktop = desktopRef.current
    if (session.moved && desktop) {
      const { left, top } = desktop.getBoundingClientRect()
      const x = event.clientX - left
      const y = event.clientY - top
      const releasedOverBrowser =
        browserBounds &&
        x >= browserBounds.x &&
        y >= browserBounds.y &&
        x < browserBounds.x + browserBounds.width &&
        y < browserBounds.y + browserBounds.height

      const nextPosition =
        event.type === 'pointerup' && !releasedOverBrowser
          ? { x: x - session.offset.x, y: y - session.offset.y }
          : session.previousPosition
      setPosition(
        nextPosition &&
          clampPosition(nextPosition, event.currentTarget, desktop)
      )
    }
    setIsDragging(false)
  }

  // Keep the drop position, but skip shortcuts that the browser fully covers.
  const isCovered =
    !isDragging &&
    position !== null &&
    size !== null &&
    browserBounds !== null &&
    position.x >= browserBounds.x &&
    position.y >= browserBounds.y &&
    position.x + size.width <= browserBounds.x + browserBounds.width &&
    position.y + size.height <= browserBounds.y + browserBounds.height

  return (
    <div
      className={styles.shortcutArea}
      data-placement={placement}
      data-dragging={isDragging || undefined}
      style={position ? { left: 0, top: 0 } : availableSpace}
    >
      <button
        ref={buttonRef}
        type="button"
        className={styles.shortcut}
        data-positioned={position ? true : undefined}
        inert={isCovered}
        style={position ? { left: position.x, top: position.y } : undefined}
        aria-haspopup={opensDialog ? 'dialog' : undefined}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onClick={(event) => {
          if (event.detail === 0 || !suppressClick.current) onActivate()
        }}
      >
        <img
          src={icon}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={
            iconClassName
              ? `${styles.shortcutIcon} ${iconClassName}`
              : styles.shortcutIcon
          }
          width={32}
          height={32}
          decoding="async"
        />
        <span className={styles.shortcutLabel}>{children}</span>
      </button>
    </div>
  )
}
