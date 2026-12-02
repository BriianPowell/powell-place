import { parseCspReports } from '@/lib/cspReport'

const CSP_REPORT_BODY_MAX_CHARS = 16 * 1024

const ACCEPTED_CONTENT_TYPES = [
  'application/csp-report',
  'application/reports+json',
  'application/json',
]

function hasAcceptedContentType(request: Request) {
  const contentType = request.headers.get('content-type')?.toLowerCase() ?? ''
  return ACCEPTED_CONTENT_TYPES.some((type) => contentType.includes(type))
}

/**
 * Receives Content-Security-Policy violation reports and writes a trimmed
 * summary to the Worker logs (Workers Observability). Nothing is stored.
 */
export async function POST(request: Request) {
  if (!hasAcceptedContentType(request)) {
    return new Response(null, { status: 415 })
  }

  const contentLength = Number.parseInt(
    request.headers.get('content-length') ?? '',
    10
  )
  if (contentLength > CSP_REPORT_BODY_MAX_CHARS) {
    return new Response(null, { status: 413 })
  }

  let payload: unknown

  try {
    const bodyText = await request.text()
    if (bodyText.length > CSP_REPORT_BODY_MAX_CHARS) {
      return new Response(null, { status: 413 })
    }

    payload = JSON.parse(bodyText)
  } catch {
    return new Response(null, { status: 400 })
  }

  for (const violation of parseCspReports(payload)) {
    // Intentional: Worker logs (Workers Observability) are the report sink.
    // eslint-disable-next-line no-console
    console.warn('csp-violation', violation)
  }

  return new Response(null, { status: 204 })
}
