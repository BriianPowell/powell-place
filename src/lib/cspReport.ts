const MAX_REPORTS_PER_REQUEST = 10
const MAX_FIELD_LENGTH = 200

export type CspViolation = {
  documentUrl: string
  effectiveDirective: string
  blockedUrl: string
  sourceFile: string
  lineNumber: number | null
  disposition: string
}

type RawReport = Record<string, unknown>

function isRecord(value: unknown): value is RawReport {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Keep reports small and free of query strings/fragments before they are logged. */
function cleanString(value: unknown) {
  if (typeof value !== 'string') return ''

  const withoutQuery = value.split(/[?#]/)[0]
  return withoutQuery.slice(0, MAX_FIELD_LENGTH)
}

function pick(report: RawReport, ...keys: string[]) {
  for (const key of keys) {
    if (key in report) return report[key]
  }

  return undefined
}

function normalizeViolation(report: RawReport): CspViolation {
  const lineNumber = pick(report, 'lineNumber', 'line-number')

  return {
    documentUrl: cleanString(pick(report, 'documentURL', 'document-uri')),
    effectiveDirective: cleanString(
      pick(report, 'effectiveDirective', 'effective-directive') ??
        pick(report, 'violated-directive')
    ),
    blockedUrl: cleanString(pick(report, 'blockedURL', 'blocked-uri')),
    sourceFile: cleanString(pick(report, 'sourceFile', 'source-file')),
    lineNumber:
      typeof lineNumber === 'number' && Number.isFinite(lineNumber)
        ? lineNumber
        : null,
    disposition: cleanString(pick(report, 'disposition')),
  }
}

/**
 * Parses both report formats browsers send for CSP violations:
 * - `report-uri`: `{ "csp-report": { ... } }`
 * - `report-to`: `[{ "type": "csp-violation", "body": { ... } }]`
 * Anything else yields an empty list.
 */
export function parseCspReports(payload: unknown): CspViolation[] {
  if (Array.isArray(payload)) {
    return payload
      .filter(
        (entry): entry is RawReport =>
          isRecord(entry) &&
          entry.type === 'csp-violation' &&
          isRecord(entry.body)
      )
      .slice(0, MAX_REPORTS_PER_REQUEST)
      .map((entry) => normalizeViolation(entry.body as RawReport))
  }

  if (isRecord(payload) && isRecord(payload['csp-report'])) {
    return [normalizeViolation(payload['csp-report'])]
  }

  return []
}
