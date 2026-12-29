import { useId, useLayoutEffect, useRef, useState } from 'react'
import {
  type DesktopWallpaperPath,
  desktopWallpapers,
  isDesktopWallpaper,
  type LoadedDesktopWallpaper,
} from '@/data/wallpapers'
import styles from './styles/displayProperties.module.css'
import { useDialogDrag } from './useDialogDrag'

type WallpaperPreference = DesktopWallpaperPath | null

export function DisplayProperties({
  preference,
  activeWallpaper,
  isActive,
  isApplying,
  applyError,
  onActivate,
  onApply,
  onDraftChange,
  onClose,
}: {
  preference: WallpaperPreference
  activeWallpaper: LoadedDesktopWallpaper | null
  isActive: boolean
  isApplying: boolean
  applyError: boolean
  onActivate: () => void
  onApply: (wallpaper: WallpaperPreference, onSuccess: () => void) => void
  onDraftChange: () => void
  onClose: () => void
}) {
  const id = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const listRef = useRef<HTMLSelectElement>(null)
  const { position, titleBarEvents } = useDialogDrag(dialogRef)
  const [draft, setDraft] = useState(preference)
  const changed =
    draft !== preference || (draft !== null && draft !== activeWallpaper?.path)
  const preview =
    !draft || draft === activeWallpaper?.path ? activeWallpaper?.url : draft

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const opening = !dialog.open
    if (opening) dialog.show()
    if (isActive && (opening || !dialog.contains(document.activeElement))) {
      listRef.current?.focus()
    }
  }, [isActive])

  function closeDialog() {
    dialogRef.current?.close()
    onClose()
  }

  function applyDraft(closeWhenSaved: boolean) {
    if (isApplying) return
    if (!changed) {
      if (closeWhenSaved) closeDialog()
      return
    }

    // Both actions can become disabled while loading. Keep keyboard focus in the sheet.
    listRef.current?.focus()
    onApply(draft, () => {
      if (closeWhenSaved) closeDialog()
    })
  }

  return (
    <dialog
      ref={dialogRef}
      className={`win98-window ${styles.dialog}`}
      aria-labelledby={`${id}-title`}
      style={
        position
          ? { inset: 'auto', margin: 0, left: position.x, top: position.y }
          : undefined
      }
      onFocusCapture={onActivate}
      onPointerDown={onActivate}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          closeDialog()
        }
      }}
    >
      <div
        className={`win98-titlebar ${styles.titleBar}${isActive ? '' : ' win98-titlebar-inactive'}`}
        {...titleBarEvents}
      >
        <span className="win98-titlebar-title" id={`${id}-title`}>
          Display Properties
        </span>
        <div className="win98-titlebar-controls">
          <button
            type="button"
            className="win98-button win98-titlebar-button"
            data-win98-glyph="close"
            aria-label="Close Display Properties"
            onClick={closeDialog}
          />
        </div>
      </div>
      <form
        className={`win98-property-sheet win98-property-body ${styles.body}`}
        onSubmit={(event) => {
          event.preventDefault()
          applyDraft(true)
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
              onDraftChange()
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
          {isApplying && (
            <p className={styles.feedback} role="status">
              Applying wallpaper…
            </p>
          )}
          {applyError && (
            <p className={styles.feedback} role="alert">
              Wallpaper couldn’t load. Your background hasn’t changed. Try
              again.
            </p>
          )}
        </div>
        <div className="win98-property-actions">
          <button type="submit" className="win98-button" disabled={isApplying}>
            OK
          </button>
          <button type="button" className="win98-button" onClick={closeDialog}>
            Cancel
          </button>
          <button
            type="button"
            className="win98-button"
            disabled={!changed || isApplying}
            onClick={() => applyDraft(false)}
          >
            Apply
          </button>
        </div>
      </form>
    </dialog>
  )
}
