import { describe, expect, it } from 'vitest'
import {
  applyPointerDelta,
  CENTERED_RESTORE_INSET,
  centeredRect,
  clampRect,
  maximizedRect,
  WINDOW_DEFAULTS,
} from './windowGeometry'

const desktop = { width: 1600, height: 900 }

describe('clampRect', () => {
  it('keeps a rect that already fits unchanged', () => {
    const rect = { x: 100, y: 50, width: 800, height: 600 }

    expect(clampRect(rect, desktop)).toEqual(rect)
  })

  it('pulls a rect back inside the bounds', () => {
    const result = clampRect(
      { x: 1500, y: 800, width: 800, height: 600 },
      desktop
    )

    expect(result).toEqual({ x: 800, y: 300, width: 800, height: 600 })
  })

  it('does not allow negative positions', () => {
    const result = clampRect(
      { x: -40, y: -10, width: 800, height: 600 },
      desktop
    )

    expect(result.x).toBe(0)
    expect(result.y).toBe(0)
  })

  it('enforces the minimum size', () => {
    const result = clampRect({ x: 0, y: 0, width: 10, height: 10 }, desktop)

    expect(result.width).toBe(WINDOW_DEFAULTS.minWidth)
    expect(result.height).toBe(WINDOW_DEFAULTS.minHeight)
  })

  it('never exceeds bounds smaller than the minimum size', () => {
    const result = clampRect(
      { x: 0, y: 0, width: 800, height: 600 },
      { width: 300, height: 200 }
    )

    expect(result).toEqual({ x: 0, y: 0, width: 300, height: 200 })
  })
})

describe('centeredRect', () => {
  it('centers the default window on a large desktop', () => {
    const result = centeredRect(desktop)

    expect(result.width).toBe(WINDOW_DEFAULTS.width)
    expect(result.height).toBe(WINDOW_DEFAULTS.height)
    expect(result.x).toBe((desktop.width - result.width) / 2)
    expect(result.y).toBe((desktop.height - result.height) / 2)
  })

  it('leaves an inset around the window on mid-size desktops', () => {
    const bounds = { width: 1000, height: 700 }
    const result = centeredRect(bounds)

    expect(result.width).toBe(bounds.width - CENTERED_RESTORE_INSET * 2)
    expect(result.height).toBe(bounds.height - CENTERED_RESTORE_INSET * 2)
  })

  it('fills very small desktops', () => {
    const bounds = { width: 400, height: 300 }

    expect(centeredRect(bounds)).toEqual({ x: 0, y: 0, ...bounds })
  })
})

describe('maximizedRect', () => {
  it('covers the whole desktop', () => {
    expect(maximizedRect(desktop)).toEqual({ x: 0, y: 0, ...desktop })
  })
})

describe('applyPointerDelta', () => {
  const origin = { x: 100, y: 100, width: 800, height: 600 }

  it('moves the window on drag without changing its size', () => {
    expect(applyPointerDelta('drag', origin, origin, 30, -20, desktop)).toEqual(
      { x: 130, y: 80, width: 800, height: 600 }
    )
  })

  it('grows the window on resize without moving it', () => {
    expect(
      applyPointerDelta('resize', origin, origin, 50, 40, desktop)
    ).toEqual({ x: 100, y: 100, width: 850, height: 640 })
  })

  it('clamps drags to the desktop edges', () => {
    const result = applyPointerDelta(
      'drag',
      origin,
      origin,
      5000,
      5000,
      desktop
    )

    expect(result.x).toBe(desktop.width - origin.width)
    expect(result.y).toBe(desktop.height - origin.height)
  })

  it('keeps the current size while dragging if the window was resized mid-drag', () => {
    const current = { ...origin, width: 500, height: 400 }
    const result = applyPointerDelta('drag', origin, current, 10, 10, desktop)

    expect(result).toEqual({ x: 110, y: 110, width: 500, height: 400 })
  })

  it('never shrinks below the minimum size on resize', () => {
    const result = applyPointerDelta(
      'resize',
      origin,
      origin,
      -5000,
      -5000,
      desktop
    )

    expect(result.width).toBe(WINDOW_DEFAULTS.minWidth)
    expect(result.height).toBe(WINDOW_DEFAULTS.minHeight)
  })
})
