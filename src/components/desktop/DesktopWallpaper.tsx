'use client'

import { useEffect, useState } from 'react'
import {
  type DesktopWallpaperPath,
  desktopWallpapers,
  isDesktopWallpaper,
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

export function DesktopWallpaper({
  isPropertiesOpen,
  onCloseProperties,
}: {
  isPropertiesOpen: boolean
  onCloseProperties: () => void
}) {
  const [preference, setPreference] = useState(readWallpaperPreference)
  const [activeWallpaper, setActiveWallpaper] =
    useState<DesktopWallpaperPath | null>(null)

  useEffect(() => {
    const root = document.documentElement
    const preloadLink = document.createElement('link')
    let currentIndex = preference
      ? desktopWallpapers.indexOf(preference)
      : chooseWallpaperIndex()
    let attempts = 0

    const revealDesktop = () => {
      root.classList.remove('desktop-wallpaper-loading')
    }
    const revealFallback = window.setTimeout(
      revealDesktop,
      WALLPAPER_REVEAL_TIMEOUT_MS
    )

    preloadLink.rel = 'preload'
    preloadLink.as = 'image'
    preloadLink.dataset.desktopWallpaper = 'true'
    document.head.appendChild(preloadLink)

    preloadLink.onload = () => {
      const wallpaper = desktopWallpapers[currentIndex]

      window.clearTimeout(revealFallback)
      root.style.setProperty('--desktop-wallpaper', `url("${wallpaper}")`)
      root.classList.add('has-desktop-wallpaper')
      setActiveWallpaper(wallpaper)
      revealDesktop()
    }

    preloadLink.onerror = () => {
      attempts += 1
      if (attempts >= desktopWallpapers.length) {
        window.clearTimeout(revealFallback)
        revealDesktop()
        return
      }

      currentIndex = (currentIndex + 1) % desktopWallpapers.length
      preloadWallpaper(desktopWallpapers[currentIndex])
    }

    function preloadWallpaper(wallpaper: string) {
      preloadLink.href = wallpaper
    }

    preloadWallpaper(desktopWallpapers[currentIndex])

    return () => {
      window.clearTimeout(revealFallback)
      preloadLink.onload = null
      preloadLink.onerror = null
      preloadLink.remove()
    }
  }, [preference])

  useEffect(() => {
    const root = document.documentElement
    return () => {
      root.classList.remove('has-desktop-wallpaper')
      root.classList.remove('desktop-wallpaper-loading')
      root.style.removeProperty('--desktop-wallpaper')
    }
  }, [])

  function applyWallpaper(wallpaper: DesktopWallpaperPath | null) {
    setPreference(wallpaper)
    try {
      if (wallpaper)
        window.localStorage.setItem(WALLPAPER_STORAGE_KEY, wallpaper)
      else window.localStorage.removeItem(WALLPAPER_STORAGE_KEY)
    } catch {
      // The change still applies to this page when storage is disabled.
    }
  }

  return isPropertiesOpen ? (
    <DisplayProperties
      preference={preference}
      activeWallpaper={activeWallpaper}
      onApply={applyWallpaper}
      onClose={onCloseProperties}
    />
  ) : null
}
