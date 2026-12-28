'use client'

import type { ReactNode } from 'react'
import { DesktopProvider, useDesktop } from './DesktopContext'
import { DesktopWallpaper } from './DesktopWallpaper'
import { ProfilePanel } from './ProfilePanel'

export function DesktopShell({ children }: { children: ReactNode }) {
  return (
    <DesktopProvider>
      <WallpaperSettings />
      {children}
      <ProfilePanel />
    </DesktopProvider>
  )
}

function WallpaperSettings() {
  const { isPropertiesOpen, closeProperties } = useDesktop()
  return (
    <DesktopWallpaper
      isPropertiesOpen={isPropertiesOpen}
      onCloseProperties={closeProperties}
    />
  )
}
