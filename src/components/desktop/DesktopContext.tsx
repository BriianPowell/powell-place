'use client'

import type { ReactNode } from 'react'
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'

type BrowserState = 'visible' | 'minimized' | 'closed'

type DesktopContextValue = {
  isProfileOpen: boolean
  isPropertiesOpen: boolean
  isPropertiesActive: boolean
  isPropertiesInFront: boolean
  browserState: BrowserState
  isBrowserActive: boolean
  toggleProfile: () => void
  openProperties: () => void
  activateProperties: () => void
  closeProperties: () => void
  minimizeBrowser: () => void
  closeBrowser: () => void
  focusBrowser: () => void
  activateBrowser: () => void
  deactivateBrowser: () => void
}

const DesktopContext = createContext<DesktopContextValue | null>(null)

export function DesktopProvider({ children }: { children: ReactNode }) {
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isPropertiesOpen, setIsPropertiesOpen] = useState(false)
  const [browserState, setBrowserState] = useState<BrowserState>('visible')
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
    setBrowserState('minimized')
    setActiveWindow(null)
  }, [])

  const closeBrowser = useCallback(() => {
    setIsProfileOpen(false)
    setBrowserState('closed')
    setActiveWindow(null)
  }, [])

  const activateBrowser = useCallback(() => {
    setIsProfileOpen(false)
    setActiveWindow('browser')
    setIsPropertiesInFront(false)
  }, [])

  const focusBrowser = useCallback(() => {
    setBrowserState('visible')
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
      browserState,
      isBrowserActive: activeWindow === 'browser',
      toggleProfile,
      openProperties,
      activateProperties,
      closeProperties,
      minimizeBrowser,
      closeBrowser,
      focusBrowser,
      activateBrowser,
      deactivateBrowser,
    }),
    [
      isProfileOpen,
      isPropertiesOpen,
      isPropertiesInFront,
      browserState,
      activeWindow,
      toggleProfile,
      openProperties,
      activateProperties,
      closeProperties,
      minimizeBrowser,
      closeBrowser,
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
