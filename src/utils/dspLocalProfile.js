/** Local fallback when DynamoDB is unavailable (same browser / user). */

const keyFor = (userId) => `whiskeybot-dsp-profile:${userId}`

export function getDspProfileLocal (userId) {
  if (!userId || typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(keyFor(userId))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export function setDspProfileLocal (userId, item) {
  if (!userId || typeof localStorage === 'undefined' || !item) return
  localStorage.setItem(keyFor(userId), JSON.stringify(item))
}

export function clearDspProfileLocal (userId) {
  if (!userId || typeof localStorage === 'undefined') return
  localStorage.removeItem(keyFor(userId))
}
