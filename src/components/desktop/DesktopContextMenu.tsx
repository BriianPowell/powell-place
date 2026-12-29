import { useEffect, useLayoutEffect, useRef } from 'react'
import { useDesktop } from './DesktopContext'
import styles from './styles/desktopContextMenu.module.css'

export function DesktopContextMenu({
  x,
  y,
  onDismiss,
}: {
  x: number
  y: number
  onDismiss: () => void
}) {
  const { openProperties } = useDesktop()
  const menuRef = useRef<HTMLDivElement>(null)
  const itemRef = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)

  useLayoutEffect(() => {
    const menu = menuRef.current
    const desktop = menu?.parentElement
    if (!menu || !desktop) return

    if (
      !menu.contains(document.activeElement) &&
      document.activeElement instanceof HTMLElement
    ) {
      previousFocus.current = document.activeElement
    }

    function placeMenu() {
      if (!menu || !desktop) return
      menu.style.left = `${Math.max(0, Math.min(x, desktop.clientWidth - menu.offsetWidth))}px`
      menu.style.top = `${Math.max(0, Math.min(y, desktop.clientHeight - menu.offsetHeight))}px`
    }

    placeMenu()
    itemRef.current?.focus({ preventScroll: true })
    window.addEventListener('resize', placeMenu)
    return () => window.removeEventListener('resize', placeMenu)
  }, [x, y])

  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        onDismiss()
      }
    }

    document.addEventListener('pointerdown', dismissOutside, true)
    return () =>
      document.removeEventListener('pointerdown', dismissOutside, true)
  }, [onDismiss])

  return (
    <div
      ref={menuRef}
      className={`win98-menu ${styles.menu}`}
      role="menu"
      aria-label="Desktop"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onDismiss()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          onDismiss()
          previousFocus.current?.focus({ preventScroll: true })
        } else if (
          ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)
        ) {
          event.preventDefault()
          itemRef.current?.focus()
        }
      }}
    >
      <button
        ref={itemRef}
        type="button"
        role="menuitem"
        className="win98-menu-item"
        onClick={() => {
          onDismiss()
          openProperties()
        }}
      >
        Properties
      </button>
    </div>
  )
}
