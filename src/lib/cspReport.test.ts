import { describe, expect, it } from 'vitest'
import { parseCspReports } from './cspReport'

describe('parseCspReports', () => {
  it('parses the legacy report-uri format', () => {
    expect(
      parseCspReports({
        'csp-report': {
          'document-uri': 'https://powell.place/contact?draft=1#top',
          'violated-directive': 'img-src',
          'effective-directive': 'img-src',
          'blocked-uri': 'https://evil.example/pixel.png?token=secret',
          'source-file': 'https://powell.place/_next/static/app.js',
          'line-number': 42,
          disposition: 'enforce',
        },
      })
    ).toEqual([
      {
        documentUrl: 'https://powell.place/contact',
        effectiveDirective: 'img-src',
        blockedUrl: 'https://evil.example/pixel.png',
        sourceFile: 'https://powell.place/_next/static/app.js',
        lineNumber: 42,
        disposition: 'enforce',
      },
    ])
  })

  it('parses the report-to format', () => {
    expect(
      parseCspReports([
        {
          type: 'csp-violation',
          url: 'https://powell.place/',
          body: {
            documentURL: 'https://powell.place/contact',
            effectiveDirective: 'frame-src',
            blockedURL: 'https://example.com/frame',
            lineNumber: 7,
            disposition: 'report',
          },
        },
        { type: 'deprecation', body: { id: 'x' } },
      ])
    ).toEqual([
      {
        documentUrl: 'https://powell.place/contact',
        effectiveDirective: 'frame-src',
        blockedUrl: 'https://example.com/frame',
        sourceFile: '',
        lineNumber: 7,
        disposition: 'report',
      },
    ])
  })

  it('ignores unrecognised payloads', () => {
    expect(parseCspReports(null)).toEqual([])
    expect(parseCspReports('nope')).toEqual([])
    expect(parseCspReports({ other: true })).toEqual([])
    expect(parseCspReports({ 'csp-report': 'bad' })).toEqual([])
  })

  it('caps field length and the number of reports', () => {
    const [first] = parseCspReports({
      'csp-report': { 'blocked-uri': 'x'.repeat(5000) },
    })
    expect(first.blockedUrl).toHaveLength(200)

    const many = Array.from({ length: 50 }, () => ({
      type: 'csp-violation',
      body: { effectiveDirective: 'img-src' },
    }))
    expect(parseCspReports(many)).toHaveLength(10)
  })
})
