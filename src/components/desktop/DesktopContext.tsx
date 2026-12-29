'use client'

import type { ReactNode } from 'react'
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'

type DesktopContextValue = {
  isProfileOpen: boolean
  isPropertiesOpen: boolean
  isPropertiesActive: boolean
  isPropertiesInFront: boolean
  isBrowserMinimized: boolean
  isBrowserActive: boolean
  toggleProfile: () => void
  openProperties: () => void
  activateProperties: () => void
  closeProperties: () => void
  minimizeBrowser: () => void
  focusBrowser: () => void
  activateBrowser: () => void
  deactivateBrowser: () => void
}

const DesktopContext = createContext<DesktopContextValue | null>(null)

export function DesktopProvider({ children }: { children: ReactNode }) {
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isPropertiesOpen, setIsPropertiesOpen] = useState(false)
  const [isBrowserMinimized, setIsBrowserMinimized] = useState(false)
  const [activeWindow, setActiveWindow] = useState<
    'browser' | 'properties' | null
  >('browser')
  const [isPropertiesInFront, setIsPropertiesInFront] = useState(false)

  const toggleProfile = useCallback(() => {
    setActiveWindow(null)
    setIsProfileOpen((open) => !open)
  }, [])

  const activateProperties = useCallback(() => {
    setActiveWindow('properties')
    setIsPropertiesInFront(true)
  }, [])

  const openProperties = useCallback(() => {
    activateProperties()
    setIsPropertiesOpen(true)
  }, [activateProperties])

  const closeProperties = useCallback(() => {
    setIsPropertiesOpen(false)
    setActiveWindow((current) => (current === 'properties' ? null : current))
  }, [])

  const minimizeBrowser = useCallback(() => {
    setIsProfileOpen(false)
    setIsBrowserMinimized(true)
    setActiveWindow(null)
  }, [])

  const activateBrowser = useCallback(() => {
    setIsProfileOpen(false)
    setActiveWindow('browser')
    setIsPropertiesInFront(false)
  }, [])

  const focusBrowser = useCallback(() => {
    setIsBrowserMinimized(false)
    activateBrowser()
  }, [activateBrowser])

  const deactivateBrowser = useCallback(() => {
    setActiveWindow(null)
  }, [])

  const value = useMemo(
    () => ({
      isProfileOpen,
      isPropertiesOpen,
      isPropertiesActive: activeWindow === 'properties',
      isPropertiesInFront,
      isBrowserMinimized,
      isBrowserActive: activeWindow === 'browser',
      toggleProfile,
      openProperties,
      activateProperties,
      closeProperties,
      minimizeBrowser,
      focusBrowser,
      activateBrowser,
      deactivateBrowser,
    }),
    [
      isProfileOpen,
      isPropertiesOpen,
      isPropertiesInFront,
      isBrowserMinimized,
      activeWindow,
      toggleProfile,
      openProperties,
      activateProperties,
      closeProperties,
      minimizeBrowser,
      focusBrowser,
      activateBrowser,
      deactivateBrowser,
    ]
  )

  return (
    <DesktopContext.Provider value={value}>{children}</DesktopContext.Provider>
  )
}

export function useDesktop() {
  const context = useContext(DesktopContext)
  if (!context) {
    throw new Error('useDesktop must be used within DesktopProvider')
  }
  return context
}
