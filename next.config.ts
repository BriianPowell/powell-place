import type { NextConfig } from 'next'

// Violations are POSTed here (see src/app/api/csp-report/route.ts). `report-uri`
// covers older browsers; `report-to` + `Reporting-Endpoints` the modern API.
const cspReportPath = '/api/csp-report'
const cspReportGroup = 'csp-endpoint'

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "connect-src 'self' https://challenges.cloudflare.com",
  "font-src 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'frame-src https://challenges.cloudflare.com',
  "img-src 'self' data: https://tile.openstreetmap.org",
  "manifest-src 'self'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  'upgrade-insecure-requests',
  `report-uri ${cspReportPath}`,
  `report-to ${cspReportGroup}`,
].join('; ')

// Enforced in production only: React dev tooling needs `eval`, and
// `upgrade-insecure-requests` breaks plain-http localhost in some browsers.
const isProduction = process.env.NODE_ENV === 'production'

const securityHeaders = [
  ...(isProduction
    ? [
        {
          key: 'Content-Security-Policy',
          value: contentSecurityPolicy,
        },
        {
          key: 'Reporting-Endpoints',
          value: `${cspReportGroup}="${cspReportPath}"`,
        },
      ]
    : []),
  {
    key: 'Permissions-Policy',
    value:
      'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig
