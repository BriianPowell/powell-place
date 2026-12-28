import { useId, useLayoutEffect, useRef, useState } from 'react'
import {
  type DesktopWallpaperPath,
  desktopWallpapers,
  isDesktopWallpaper,
} from '@/data/wallpapers'
import styles from './styles/displayProperties.module.css'

type WallpaperPreference = DesktopWallpaperPath | null

export function DisplayProperties({
  preference,
  activeWallpaper,
  onApply,
  onClose,
}: {
  preference: WallpaperPreference
  activeWallpaper: WallpaperPreference
  onApply: (wallpaper: WallpaperPreference) => void
  onClose: () => void
}) {
  const id = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const listRef = useRef<HTMLSelectElement>(null)
  const [draft, setDraft] = useState(preference)
  const changed = draft !== preference
  const preview = draft ?? activeWallpaper

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
      listRef.current?.focus()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className={`win98-window win98-property-sheet ${styles.dialog}`}
      aria-labelledby={`${id}-title`}
      onClose={onClose}
    >
      <div className="win98-titlebar">
        <span className="win98-titlebar-title" id={`${id}-title`}>
          Display Properties
        </span>
        <div className="win98-titlebar-controls">
          <button
            type="button"
            className="win98-button win98-titlebar-button"
            data-win98-glyph="close"
            aria-label="Close Display Properties"
            onClick={() => dialogRef.current?.close()}
          />
        </div>
      </div>
      <form
        className={`win98-property-body ${styles.body}`}
        onSubmit={(event) => {
          event.preventDefault()
          if (changed) onApply(draft)
          dialogRef.current?.close()
        }}
      >
        <div
          className="win98-tabs"
          role="tablist"
          aria-label="Display properties"
        >
          <div className="win98-tab" role="presentation">
            <button
              type="button"
              className="win98-tab-link"
              id={`${id}-tab`}
              role="tab"
              aria-selected="true"
              aria-controls={`${id}-panel`}
            >
              Background
            </button>
          </div>
        </div>
        <div
          className="win98-property-panel"
          id={`${id}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-tab`}
        >
          <div className={styles.monitor} aria-hidden="true">
            <div className={`win98-raised ${styles.monitorFrame}`}>
              <div
                className={`win98-inset-chrome ${styles.monitorScreen}`}
                style={
                  preview ? { backgroundImage: `url("${preview}")` } : undefined
                }
              />
            </div>
            <div className={`win98-raised ${styles.monitorStand}`} />
          </div>
          <label className={styles.wallpaperLabel} htmlFor={`${id}-wallpaper`}>
            Wallpaper:
          </label>
          <select
            ref={listRef}
            id={`${id}-wallpaper`}
            className={`win98-inset ${styles.wallpaperList}`}
            size={5}
            value={draft ?? ''}
            onChange={(event) => {
              const { value } = event.currentTarget
              setDraft(isDesktopWallpaper(value) ? value : null)
            }}
          >
            <option value="">Random on load</option>
            {desktopWallpapers.map((wallpaper, index) => (
              <option key={wallpaper} value={wallpaper}>
                Wallpaper {index + 1}
              </option>
            ))}
          </select>
        </div>
        <div className="win98-property-actions">
          <button type="submit" className="win98-button">
            OK
          </button>
          <button
            type="button"
            className="win98-button"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button
            type="button"
            className="win98-button"
            disabled={!changed}
            onClick={() => onApply(draft)}
          >
            Apply
          </button>
        </div>
      </form>
    </dialog>
  )
}
