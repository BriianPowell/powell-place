const contactMessageSentKey = 'powell-place:contact-message-sent-at'
const contactMessageSentTtlMs = 24 * 60 * 60 * 1000

// Browsers can disable storage in private or hardened modes, so every access
// is guarded and failures are treated as "not sent".

export function hasSentContactMessage() {
  let sentAt: string | null

  try {
    sentAt = window.localStorage.getItem(contactMessageSentKey)
  } catch {
    return false
  }

  if (!sentAt) return false

  const sentAtTime = Date.parse(sentAt)
  if (
    Number.isNaN(sentAtTime) ||
    Date.now() - sentAtTime > contactMessageSentTtlMs
  ) {
    try {
      window.localStorage.removeItem(contactMessageSentKey)
    } catch {
      // Storage unavailable; nothing to clean up.
    }
    return false
  }

  return true
}

export function rememberContactMessageSent() {
  try {
    window.localStorage.setItem(contactMessageSentKey, new Date().toISOString())
  } catch {
    // Storage unavailable; the sent state just won't persist.
  }
}
