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
    showModal: {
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
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

function showProperties(onClose = vi.fn()) {
  const view = render(
    <DesktopWallpaper isPropertiesOpen onCloseProperties={onClose} />
  )
  const dialog = within(
    screen.getByRole('dialog', { name: 'Display Properties' })
  )
  const list = dialog.getByRole('listbox', { name: 'Wallpaper:' })
  return { view, dialog, list }
}

function finishLoading() {
  const link = document.head.querySelector('link[data-desktop-wallpaper]')
  if (!link) throw new Error('Expected a wallpaper preload')
  fireEvent.load(link)
}

function wallpaperStyle() {
  return document.documentElement.style.getPropertyValue('--desktop-wallpaper')
}

describe('Display Properties', () => {
  it('previews without committing, applies the choice, and restores it on remount', () => {
    const { view, dialog, list } = showProperties()
    finishLoading()
    const original = wallpaperStyle()
    const apply = dialog.getByRole('button', { name: 'Apply' })
    expect(list).toHaveValue('')
    expect(apply).toBeDisabled()

    fireEvent.change(list, { target: { value: desktopWallpapers[1] } })
    expect(wallpaperStyle()).toBe(original)
    expect(window.localStorage.getItem(storageKey)).toBeNull()

    fireEvent.click(apply)
    finishLoading()
    expect(wallpaperStyle()).toContain(desktopWallpapers[1])
    expect(window.localStorage.getItem(storageKey)).toBe(desktopWallpapers[1])
    expect(apply).toBeDisabled()

    view.unmount()
    const reopened = showProperties()
    expect(reopened.list).toHaveValue(desktopWallpapers[1])
    fireEvent.change(reopened.list, { target: { value: '' } })
    fireEvent.click(reopened.dialog.getByRole('button', { name: 'Apply' }))
    expect(window.localStorage.getItem(storageKey)).toBeNull()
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
