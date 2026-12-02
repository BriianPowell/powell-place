import { afterEach, describe, expect, it, vi } from 'vitest'
import { POST } from './route'

function createRequest(body: string, contentType = 'application/csp-report') {
  return new Request('https://powell.place/api/csp-report', {
    method: 'POST',
    headers: { 'content-type': contentType },
    body,
  })
}

describe('POST /api/csp-report', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('logs violations and returns 204', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const response = await POST(
      createRequest(
        JSON.stringify({
          'csp-report': {
            'blocked-uri': 'https://evil.example/x.js',
            'effective-directive': 'script-src',
          },
        })
      )
    )

    expect(response.status).toBe(204)
    expect(warn).toHaveBeenCalledWith(
      'csp-violation',
      expect.objectContaining({
        blockedUrl: 'https://evil.example/x.js',
        effectiveDirective: 'script-src',
      })
    )
  })

  it('rejects unsupported content types', async () => {
    const response = await POST(createRequest('{}', 'text/plain'))

    expect(response.status).toBe(415)
  })

  it('rejects invalid JSON', async () => {
    const response = await POST(createRequest('{nope'))

    expect(response.status).toBe(400)
  })

  it('rejects oversized bodies', async () => {
    const response = await POST(createRequest('x'.repeat(20 * 1024)))

    expect(response.status).toBe(413)
  })
})
