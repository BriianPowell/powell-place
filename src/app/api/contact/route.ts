import { NextResponse } from 'next/server'
import { getContactConfig } from '@/lib/contact/config'
import { sendContactEmail } from '@/lib/contact/resend'
import { contactRequestSchema, formatZodError } from '@/lib/contact/schema'
import { verifyTurnstileToken } from '@/lib/contact/turnstile'

const CONTACT_REQUEST_BODY_MAX_CHARS = 8 * 1024

function hasJsonContentType(request: Request) {
  const contentType = request.headers.get('content-type')
  return contentType?.toLowerCase().includes('application/json') ?? false
}

function hasTooLargeContentLength(request: Request) {
  const contentLength = request.headers.get('content-length')
  if (!contentLength) return false

  const parsedContentLength = Number.parseInt(contentLength, 10)
  return (
    Number.isFinite(parsedContentLength) &&
    parsedContentLength > CONTACT_REQUEST_BODY_MAX_CHARS
  )
}

export async function POST(request: Request) {
  const config = getContactConfig()

  if (!config) {
    return NextResponse.json(
      { error: 'Contact form is not configured' },
      { status: 503 }
    )
  }

  if (!hasJsonContentType(request)) {
    return NextResponse.json(
      { error: 'Contact requests must be sent as JSON' },
      { status: 415 }
    )
  }

  if (hasTooLargeContentLength(request)) {
    return NextResponse.json(
      { error: 'Contact request is too large' },
      { status: 413 }
    )
  }

  let body: unknown

  try {
    const bodyText = await request.text()
    if (bodyText.length > CONTACT_REQUEST_BODY_MAX_CHARS) {
      return NextResponse.json(
        { error: 'Contact request is too large' },
        { status: 413 }
      )
    }

    body = JSON.parse(bodyText)
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const parsedRequest = contactRequestSchema.safeParse(body)

  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: formatZodError(parsedRequest.error) },
      { status: 400 }
    )
  }

  const passedTurnstile = await verifyTurnstileToken({
    request,
    secretKey: config.turnstileSecretKey,
    token: parsedRequest.data.turnstileToken,
  })

  if (!passedTurnstile) {
    return NextResponse.json(
      { error: 'Anti-bot check failed' },
      { status: 400 }
    )
  }

  const delivery = await sendContactEmail(config.resend, {
    email: parsedRequest.data.email,
    fullname: parsedRequest.data.fullname,
    message: parsedRequest.data.message,
  })

  if (!delivery.ok) {
    return NextResponse.json(
      {
        error: 'Unable to send message right now. Please try again later.',
        ...(process.env.NODE_ENV === 'development'
          ? { details: delivery.error }
          : {}),
      },
      { status: 502 }
    )
  }

  return NextResponse.json({ ok: true })
}
