'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { MouseEvent, PointerEvent, ReactNode } from 'react'
import { useCallback, useState } from 'react'
import { useDesktop } from '@/components/desktop/DesktopContext'
import { DesktopContextMenu } from '@/components/desktop/DesktopContextMenu'
import { DesktopShortcut } from '@/components/desktop/DesktopShortcut'
import { DesktopWallpaper } from '@/components/desktop/DesktopWallpaper'
import { EarthIcon } from '@/components/EarthIcon'
import { site, tabs } from '@/data/site'
import { getAddressForPath } from '@/lib/address'
import { icons } from '@/lib/icons'
import { activeTabFromPath, getBrowserTitle } from '@/lib/routing'
import { IconResizeGrip } from './BrowserIcons'
import { BrowserToolbar } from './BrowserToolbar'
import { StatusPageWebIcon } from './StatusPageWebIcon'
import { StatusZoneNetworkIcon } from './StatusZoneNetworkIcon'
import statusStyles from './styles/browserStatus.module.css'
import tabStyles from './styles/browserTabs.module.css'
import styles from './styles/browserWindow.module.css'
import { useDraggableResizable } from './useDraggableResizable'
import { Win98ScrollViewport } from './Win98ScrollViewport'

type BrowserShellProps = {
  children: ReactNode
}

export function BrowserShell({ children }: BrowserShellProps) {
  const pathname = usePathname()
  const [menuPosition, setMenuPosition] = useState<{
    x: number
    y: number
  } | null>(null)
  const dismissMenu = useCallback(() => setMenuPosition(null), [])
  const active = activeTabFromPath(pathname)
  const {
    desktopRef,
    isMaximized,
    isPositionReady,
    rect,
    startDrag,
    startResize,
    toggleMaximize,
  } = useDraggableResizable()
  const {
    isBrowserActive,
    isBrowserMinimized,
    isPropertiesActive,
    isPropertiesInFront,
    isPropertiesOpen,
    activateBrowser,
    activateProperties,
    closeProperties,
    deactivateBrowser,
    focusBrowser,
    minimizeBrowser,
    openProperties,
  } = useDesktop()

  const stopTitleBarClick = (event: MouseEvent | PointerEvent) => {
    activateBrowser()
    event.stopPropagation()
  }

  const handleTitleBarDoubleClick = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('button, a')) return

    event.preventDefault()
    event.stopPropagation()
    toggleMaximize()
  }

  return (
    <div
      ref={desktopRef}
      className={styles.desktop}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) {
          deactivateBrowser()
        }
      }}
      onContextMenu={(event) => {
        if (event.target !== event.currentTarget) return

        event.preventDefault()
        const bounds = event.currentTarget.getBoundingClientRect()
        setMenuPosition({
          x: event.clientX - bounds.left,
          y: event.clientY - bounds.top,
        })
      }}
    >
      {isPositionReady && (
        <>
          <DesktopShortcut
            desktopRef={desktopRef}
            placement="top-left"
            browserBounds={isBrowserMinimized ? null : rect}
            availableSpace={{
              left: 0,
              top: 0,
              width: isBrowserMinimized ? '100%' : rect.x,
              height: isBrowserMinimized ? '100%' : rect.y,
            }}
            icon={icons.browser.internetExplorer}
            iconClassName={styles.explorerShortcutIcon}
            onActivate={focusBrowser}
          >
            Internet
            <br />
            Explorer
          </DesktopShortcut>
          <DesktopShortcut
            desktopRef={desktopRef}
            browserBounds={isBrowserMinimized ? null : rect}
            availableSpace={{
              left: isBrowserMinimized ? 0 : rect.x + rect.width,
              top: isBrowserMinimized ? 0 : rect.y + rect.height,
            }}
            icon={icons.displayProperties}
            onActivate={openProperties}
            opensDialog
          >
            Display
            <br />
            Properties
          </DesktopShortcut>
        </>
      )}
      <div
        id="portfolio-browser-window"
        className={`${styles.window} ${isBrowserMinimized ? styles.windowMinimized : ''}`}
        role="application"
        aria-hidden={isBrowserMinimized}
        aria-label={`${site.name} — Portfolio`}
        onFocusCapture={activateBrowser}
        onPointerDown={activateBrowser}
        style={{
          left: rect.x,
          top: rect.y,
          width: rect.width,
          height: rect.height,
          zIndex: isPropertiesOpen && !isPropertiesInFront ? 2 : undefined,
          visibility: isPositionReady ? 'visible' : 'hidden',
        }}
      >
        <div
          className={`${styles.titleBar} ${isBrowserActive ? '' : styles.titleBarInactive}`}
          onPointerDown={startDrag}
          onDoubleClick={handleTitleBarDoubleClick}
          role="presentation"
        >
          <EarthIcon
            className={styles.titleIcon}
            width={16}
            height={16}
            src={icons.browser.internetExplorerSmall}
          />
          <span className={styles.titleText}>{getBrowserTitle(active)}</span>
          <div className={styles.windowControls}>
            <button
              type="button"
              className={`${styles.winBtn} win98-button`}
              data-win98-glyph="minimize"
              aria-label="Minimize to taskbar"
              title="Minimize"
              onPointerDown={stopTitleBarClick}
              onClick={(event) => {
                event.stopPropagation()
                minimizeBrowser()
              }}
            />
            <button
              type="button"
              className={`${styles.winBtn} win98-button`}
              data-win98-glyph={isMaximized ? 'restore' : 'maximize'}
              aria-label={
                isMaximized
                  ? 'Restore browser window'
                  : 'Maximize browser window'
              }
              aria-pressed={isMaximized}
              title={isMaximized ? 'Restore' : 'Maximize'}
              onPointerDown={stopTitleBarClick}
              onClick={(event) => {
                event.stopPropagation()
                toggleMaximize()
              }}
            />
          </div>
        </div>

        <BrowserToolbar address={getAddressForPath(pathname)} />

        <div className={styles.contentShell}>
          <nav
            className={`${tabStyles.tabBar} win95Scrollbar`}
            aria-label="Pages"
          >
            <ul className={tabStyles.tabList}>
              {tabs.map((tab) => (
                <li
                  key={tab.id}
                  className={`${tabStyles.tabItem} ${active === tab.id ? tabStyles.tabItemActive : ''}`}
                >
                  <Link
                    href={tab.path}
                    className={tabStyles.tab}
                    aria-current={active === tab.id ? 'page' : undefined}
                  >
                    {tab.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className={styles.contentFrame}>
            <Win98ScrollViewport className={styles.viewport}>
              {children}
            </Win98ScrollViewport>
          </div>
        </div>

        <div className={statusStyles.statusBar}>
          <div
            className={statusStyles.statusPane}
            data-variant="main"
            title="Page status"
          >
            <StatusPageWebIcon />
            <span>Done</span>
          </div>
          <div
            className={statusStyles.statusPane}
            data-variant="spacer"
            aria-hidden
          />
          <div
            className={statusStyles.statusPane}
            data-variant="small"
            aria-hidden
          />
          <div
            className={statusStyles.statusPane}
            data-variant="zone"
            title="Security zone"
          >
            <StatusZoneNetworkIcon />
            <span>Internet</span>
          </div>
          <button
            type="button"
            className={statusStyles.statusGrip}
            aria-label="Resize window"
            onPointerDown={startResize}
          >
            <IconResizeGrip className={statusStyles.statusGripIcon} />
          </button>
        </div>
      </div>
      <DesktopWallpaper
        isPropertiesOpen={isPropertiesOpen}
        isPropertiesActive={isPropertiesActive}
        onActivateProperties={activateProperties}
        onCloseProperties={closeProperties}
      />
      {menuPosition && (
        <DesktopContextMenu {...menuPosition} onDismiss={dismissMenu} />
      )}
    </div>
  )
}
