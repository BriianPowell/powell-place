'use client'

import { useEffect, useRef, useState } from 'react'
import {
  type DesktopWallpaperPath,
  desktopWallpapers,
  isDesktopWallpaper,
  type LoadedDesktopWallpaper,
  WALLPAPER_REVEAL_TIMEOUT_MS,
} from '@/data/wallpapers'
import { DisplayProperties } from './DisplayProperties'

const WALLPAPER_STORAGE_KEY = 'desktop-wallpaper'

function readWallpaperPreference(): DesktopWallpaperPath | null {
  try {
    const saved = window.localStorage.getItem(WALLPAPER_STORAGE_KEY)
    return saved && isDesktopWallpaper(saved) ? saved : null
  } catch {
    // Storage may be unavailable, including during server rendering.
    return null
  }
}

function chooseWallpaperIndex() {
  const randomValue =
    typeof window.crypto?.getRandomValues === 'function'
      ? window.crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32
      : Math.random()

  return Math.floor(randomValue * desktopWallpapers.length)
}

function preloadWallpapers(
  candidates: readonly DesktopWallpaperPath[],
  onLoad: (wallpaper: DesktopWallpaperPath) => void,
  onError: () => void,
  getUrl: (wallpaper: DesktopWallpaperPath) => string = (wallpaper) => wallpaper
) {
  const link = document.createElement('link')
  let index = 0
  const cancel = () => {
    link.onload = null
    link.onerror = null
    link.remove()
  }

  link.rel = 'preload'
  link.as = 'image'
  link.dataset.desktopWallpaper = 'true'
  link.onload = () => {
    cancel()
    onLoad(candidates[index])
  }
  link.onerror = () => {
    index++
    if (index < candidates.length) {
      link.href = getUrl(candidates[index])
    } else {
      cancel()
      onError()
    }
  }
  link.href = getUrl(candidates[index])
  document.head.appendChild(link)
  return cancel
}

function showWallpaper(url: string) {
  const root = document.documentElement
  root.style.setProperty('--desktop-wallpaper', `url("${url}")`)
  root.classList.add('has-desktop-wallpaper')
  root.classList.remove('desktop-wallpaper-loading')
}

export function DesktopWallpaper({
  isPropertiesOpen,
  isPropertiesActive,
  onActivateProperties,
  onCloseProperties,
}: {
  isPropertiesOpen: boolean
  isPropertiesActive: boolean
  onActivateProperties: () => void
  onCloseProperties: () => void
}) {
  const [preference, setPreference] = useState(readWallpaperPreference)
  const [activeWallpaper, setActiveWallpaper] =
    useState<LoadedDesktopWallpaper | null>(null)
  const initialPreference = useRef(preference)
  const stopStartup = useRef<(() => void) | null>(null)
  const stopApply = useRef<(() => void) | null>(null)
  const failedAttempts = useRef(new Map<DesktopWallpaperPath, number>())
  const [isApplying, setIsApplying] = useState(false)
  const [applyError, setApplyError] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    const saved = initialPreference.current
    const index = saved
      ? desktopWallpapers.indexOf(saved)
      : chooseWallpaperIndex()
    const reveal = () => {
      root.classList.remove('desktop-wallpaper-loading')
    }
    const timer = window.setTimeout(reveal, WALLPAPER_REVEAL_TIMEOUT_MS)
    const cancel = preloadWallpapers(
      [...desktopWallpapers.slice(index), ...desktopWallpapers.slice(0, index)],
      (wallpaper) => {
        window.clearTimeout(timer)
        showWallpaper(wallpaper)
        setActiveWallpaper({ path: wallpaper, url: wallpaper })
      },
      () => {
        window.clearTimeout(timer)
        reveal()
      }
    )
    stopStartup.current = () => {
      window.clearTimeout(timer)
      cancel()
    }
    return () => {
      stopStartup.current?.()
      stopApply.current?.()
      root.classList.remove('has-desktop-wallpaper')
      reveal()
      root.style.removeProperty('--desktop-wallpaper')
    }
  }, [])

  function savePreference(wallpaper: DesktopWallpaperPath | null) {
    setPreference(wallpaper)
    try {
      if (wallpaper)
        window.localStorage.setItem(WALLPAPER_STORAGE_KEY, wallpaper)
      else window.localStorage.removeItem(WALLPAPER_STORAGE_KEY)
    } catch {
      // The change still applies to this page when storage is disabled.
    }
  }

  function cancelApply() {
    stopApply.current?.()
    stopApply.current = null
    setIsApplying(false)
    setApplyError(false)
  }

  function applyWallpaper(
    wallpaper: DesktopWallpaperPath | null,
    onSuccess: () => void
  ) {
    cancelApply()
    // Random on load is a preference for the next load, not a new preview selection.
    if (!wallpaper || wallpaper === activeWallpaper?.path) {
      savePreference(wallpaper)
      onSuccess()
      return
    }

    setIsApplying(true)
    const failures = failedAttempts.current.get(wallpaper) ?? 0
    // Browsers can reuse failed preloads within the same document. Retry with a fresh URL.
    const url = failures
      ? `${wallpaper}?wallpaper-retry=${failures}`
      : wallpaper
    stopApply.current = preloadWallpapers(
      [wallpaper],
      (loaded) => {
        stopApply.current = null
        stopStartup.current?.()
        showWallpaper(url)
        setActiveWallpaper({ path: loaded, url })
        savePreference(loaded)
        setIsApplying(false)
        onSuccess()
      },
      () => {
        stopApply.current = null
        failedAttempts.current.set(wallpaper, failures + 1)
        setIsApplying(false)
        setApplyError(true)
      },
      () => url
    )
  }

  return isPropertiesOpen ? (
    <DisplayProperties
      preference={preference}
      activeWallpaper={activeWallpaper}
      isActive={isPropertiesActive}
      isApplying={isApplying}
      applyError={applyError}
      onActivate={onActivateProperties}
      onApply={applyWallpaper}
      onDraftChange={cancelApply}
      onClose={() => {
        cancelApply()
        onCloseProperties()
      }}
    />
  ) : null
}
