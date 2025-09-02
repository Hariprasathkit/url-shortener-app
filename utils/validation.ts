export function validateUrl(url: string): boolean {
  try {
    const urlObj = new URL(url)
    return urlObj.protocol === "http:" || urlObj.protocol === "https:"
  } catch {
    return false
  }
}

export function validateShortcode(shortcode: string): boolean {
  // Allow letters, numbers, and hyphens, 3-20 characters
  const regex = /^[a-zA-Z0-9-]{3,20}$/
  return regex.test(shortcode)
}

export function validateExpiryMinutes(minutes: number): boolean {
  return minutes >= 0 && minutes <= 10080 // Max 1 week
}

export function generateShortcode(length = 6): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  let result = ""
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

export function isExpired(expiryTime: Date | null): boolean {
  if (!expiryTime) return false
  return new Date() > new Date(expiryTime)
}
