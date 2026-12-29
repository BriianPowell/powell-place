import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { desktopWallpapers } from '@/data/wallpapers'
import { DesktopWallpaper } from './DesktopWallpaper'

const storageKey = 'desktop-wallpaper'

// jsdom does not implement the dialog methods. Native focus and Escape are browser checks.
beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    show: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true
      },
    },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = false
        this.dispatchEvent(new Event('close'))
      },
    },
  })
})

afterEach(() => {
  cleanup()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'show')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

function showProperties(onClose = vi.fn()) {
  const view = render(
    <DesktopWallpaper
      isPropertiesOpen
      isPropertiesActive
      onActivateProperties={() => {}}
      onCloseProperties={onClose}
    />
  )
  const dialog = within(
    screen.getByRole('dialog', { name: 'Display Properties' })
  )
  const list = dialog.getByRole('listbox', { name: 'Wallpaper:' })
  return { view, dialog, list }
}

function finishLoading(outcome: 'load' | 'error' = 'load') {
  const link = document.head.querySelector('link[data-desktop-wallpaper]')
  if (!link) throw new Error('Expected a wallpaper preload')
  fireEvent[outcome](link)
}

function wallpaperStyle() {
  return document.documentElement.style.getPropertyValue('--desktop-wallpaper')
}

describe('Display Properties', () => {
  it('previews without committing, applies the choice, and restores it on remount', () => {
    const { view, dialog, list } = showProperties()
    finishLoading()
    const original = wallpaperStyle()
    const choice = original.includes(desktopWallpapers[1])
      ? desktopWallpapers[0]
      : desktopWallpapers[1]
    const apply = dialog.getByRole('button', { name: 'Apply' })
    expect(list).toHaveValue('')
    expect(apply).toBeDisabled()

    fireEvent.change(list, { target: { value: choice } })
    expect(wallpaperStyle()).toBe(original)
    expect(window.localStorage.getItem(storageKey)).toBeNull()

    fireEvent.click(apply)
    expect(list).toHaveFocus()
    finishLoading()
    expect(wallpaperStyle()).toContain(choice)
    expect(window.localStorage.getItem(storageKey)).toBe(choice)
    expect(apply).toBeDisabled()

    view.unmount()
    const reopened = showProperties()
    expect(reopened.list).toHaveValue(choice)
    fireEvent.change(reopened.list, { target: { value: '' } })
    fireEvent.click(reopened.dialog.getByRole('button', { name: 'Apply' }))
    expect(window.localStorage.getItem(storageKey)).toBeNull()
  })

  it('keeps the existing wallpaper and preference when an explicit choice fails', () => {
    const [saved, choice] = desktopWallpapers
    window.localStorage.setItem(storageKey, saved)
    const { dialog, list } = showProperties()
    finishLoading()
    fireEvent.change(list, { target: { value: choice } })
    fireEvent.click(dialog.getByRole('button', { name: 'OK' }))
    finishLoading('error')

    expect(wallpaperStyle()).toContain(saved)
    expect(window.localStorage.getItem(storageKey)).toBe(saved)
    expect(dialog.getByRole('alert')).toHaveTextContent('Try again')
    const apply = dialog.getByRole('button', { name: 'Apply' })
    expect(apply).toBeEnabled()
    fireEvent.click(apply)
    finishLoading()
    expect(dialog.queryByRole('alert')).not.toBeInTheDocument()
    expect(list).toHaveFocus()
    expect(wallpaperStyle()).toContain(choice)
    expect(window.localStorage.getItem(storageKey)).toBe(choice)
  })

  it('ignores an unknown saved path and does not persist a canceled draft', () => {
    window.localStorage.setItem(storageKey, '/not-in-the-wallpaper-catalog')
    const { dialog, list } = showProperties()
    expect(list).toHaveValue('')
    expect(
      document.head
        .querySelector('link[data-desktop-wallpaper]')
        ?.getAttribute('href')
    ).not.toBe('/not-in-the-wallpaper-catalog')
    fireEvent.change(list, { target: { value: desktopWallpapers[0] } })
    fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(window.localStorage.getItem(storageKey)).toBe(
      '/not-in-the-wallpaper-catalog'
    )
  })
})
