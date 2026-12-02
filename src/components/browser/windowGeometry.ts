export const WINDOW_DEFAULTS = {
  width: 1040,
  height: 720,
  minWidth: 420,
  minHeight: 360,
} as const

export const CENTERED_RESTORE_INSET = 48

export type WindowRect = {
  x: number
  y: number
  width: number
  height: number
}

type Bounds = Pick<DOMRect, 'width' | 'height'>

export function clampRect(rect: WindowRect, bounds: Bounds): WindowRect {
  const { minWidth, minHeight } = WINDOW_DEFAULTS
  const availableWidth = Math.max(0, bounds.width)
  const availableHeight = Math.max(0, bounds.height)
  const width = Math.min(
    availableWidth,
    Math.max(Math.min(minWidth, availableWidth), rect.width)
  )
  const height = Math.min(
    availableHeight,
    Math.max(Math.min(minHeight, availableHeight), rect.height)
  )
  const maxX = Math.max(0, bounds.width - width)
  const maxY = Math.max(0, bounds.height - height)

  return {
    width,
    height,
    x: Math.min(Math.max(0, rect.x), maxX),
    y: Math.min(Math.max(0, rect.y), maxY),
  }
}

export function centeredRect(bounds: Bounds): WindowRect {
  const availableWidth =
    bounds.width > WINDOW_DEFAULTS.minWidth + CENTERED_RESTORE_INSET * 2
      ? bounds.width - CENTERED_RESTORE_INSET * 2
      : bounds.width
  const availableHeight =
    bounds.height > WINDOW_DEFAULTS.minHeight + CENTERED_RESTORE_INSET * 2
      ? bounds.height - CENTERED_RESTORE_INSET * 2
      : bounds.height
  const width = Math.min(WINDOW_DEFAULTS.width, Math.max(0, availableWidth))
  const height = Math.min(WINDOW_DEFAULTS.height, Math.max(0, availableHeight))

  return clampRect(
    {
      x: (bounds.width - width) / 2,
      y: (bounds.height - height) / 2,
      width,
      height,
    },
    bounds
  )
}

export function maximizedRect(bounds: Bounds): WindowRect {
  return {
    x: 0,
    y: 0,
    width: bounds.width,
    height: bounds.height,
  }
}

/** Same on server and first client paint — centering runs in useLayoutEffect after hydration. */
export const HYDRATION_RECT: WindowRect = {
  x: 0,
  y: 0,
  width: WINDOW_DEFAULTS.width,
  height: WINDOW_DEFAULTS.height,
}

export type PointerInteractionKind = 'drag' | 'resize'

/**
 * Rect for a drag (moves) or resize (grows from the top-left): the pointer delta
 * is applied to the interaction's `origin`, everything else comes from `current`.
 */
export function applyPointerDelta(
  kind: PointerInteractionKind,
  origin: WindowRect,
  current: WindowRect,
  dx: number,
  dy: number,
  bounds: Bounds
): WindowRect {
  return clampRect(
    kind === 'drag'
      ? { ...current, x: origin.x + dx, y: origin.y + dy }
      : { ...current, width: origin.width + dx, height: origin.height + dy },
    bounds
  )
}
