import type { Metadata } from 'next'
import { FaviconAnimator } from '@/components/FaviconAnimator'
import { site } from '@/data/site'
import { WALLPAPER_REVEAL_TIMEOUT_MS } from '@/data/wallpapers'
import { icons } from '@/lib/icons'
import {
  getPersonJsonLd,
  getTwitterMetadata,
  seoKeywords,
  socialImage,
} from '@/lib/seo'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: `${site.name} | ${site.label}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  metadataBase: new URL(site.website.url),
  applicationName: `${site.name} Portfolio`,
  authors: [{ name: site.name, url: site.website.url }],
  creator: site.name,
  publisher: site.name,
  keywords: seoKeywords,
  alternates: {
    canonical: '/about',
  },
  icons: {
    icon: icons.joystick[0],
    shortcut: icons.joystick[0],
  },
  other: {
    'darkreader-lock': 'darkreader-lock',
    'color-scheme': 'light dark',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    title: `${site.name} | ${site.label}`,
    description: site.description,
    url: site.website.url,
    siteName: site.name,
    locale: 'en_US',
    type: 'profile',
    images: [socialImage],
  },
  twitter: getTwitterMetadata({
    title: `${site.name} | ${site.label}`,
    description: site.description,
  }),
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="desktop-wallpaper-loading">
      <body>
        <FaviconAnimator />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.setTimeout(function(){document.documentElement.classList.remove("desktop-wallpaper-loading")},${WALLPAPER_REVEAL_TIMEOUT_MS})`,
          }}
        />
        <noscript>
          <style>{`
            html.desktop-wallpaper-loading body {
              background: var(--desktop-bg);
            }

            html.desktop-wallpaper-loading .desktop-backdrop,
            html.desktop-wallpaper-loading body > :not(script):not(style) {
              visibility: visible;
            }
          `}</style>
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getPersonJsonLd()),
          }}
        />
        <div className="desktop-backdrop" aria-hidden />
        {children}
      </body>
    </html>
  )
}
