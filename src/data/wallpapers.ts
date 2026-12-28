export const desktopWallpapers = [
  '/wallpapers/1.webp',
  '/wallpapers/2.webp',
  '/wallpapers/3.gif',
  '/wallpapers/4.gif',
  '/wallpapers/5.webp',
  '/wallpapers/6.webp',
  '/wallpapers/7.gif',
] as const

export type DesktopWallpaperPath = (typeof desktopWallpapers)[number]

export type LoadedDesktopWallpaper = {
  path: DesktopWallpaperPath
  url: string
}

export function isDesktopWallpaper(
  value: string
): value is DesktopWallpaperPath {
  return desktopWallpapers.some((wallpaper) => wallpaper === value)
}

/** How long to wait for a wallpaper before revealing the desktop anyway. */
export const WALLPAPER_REVEAL_TIMEOUT_MS = 4000
