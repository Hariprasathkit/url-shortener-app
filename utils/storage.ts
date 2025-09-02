interface ShortenedURL {
  id: string
  originalUrl: string
  shortCode: string
  shortUrl: string
  expiryTime: Date | null
  createdAt: Date
  clickCount: number
  clickLogs: Array<{
    timestamp: Date
    referrer: string
    location: string
  }>
}

const STORAGE_KEY = "url_shortener_data"

export function saveUrl(url: ShortenedURL): void {
  const existingUrls = getAllStoredUrls()
  const updatedUrls = [url, ...existingUrls.filter((u) => u.id !== url.id)]
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUrls))
}

export function getAllStoredUrls(): ShortenedURL[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return []

    const urls = JSON.parse(stored)
    // Convert date strings back to Date objects
    return urls.map((url: any) => ({
      ...url,
      createdAt: new Date(url.createdAt),
      expiryTime: url.expiryTime ? new Date(url.expiryTime) : null,
      clickLogs:
        url.clickLogs?.map((log: any) => ({
          ...log,
          timestamp: new Date(log.timestamp),
        })) || [],
    }))
  } catch {
    return []
  }
}

export function getUrlByShortcode(shortcode: string): ShortenedURL | null {
  const urls = getAllStoredUrls()
  return urls.find((url) => url.shortCode === shortcode) || null
}

export function updateUrlClicks(shortcode: string, referrer = "", location = ""): void {
  const { analyticsService } = require("./analytics")

  // Record detailed analytics
  analyticsService.recordClick(shortcode, referrer)

  // Update basic storage for backward compatibility
  const urls = getAllStoredUrls()
  const urlIndex = urls.findIndex((url) => url.shortCode === shortcode)

  if (urlIndex !== -1) {
    urls[urlIndex].clickCount = (urls[urlIndex].clickCount || 0) + 1
    urls[urlIndex].clickLogs = urls[urlIndex].clickLogs || []
    urls[urlIndex].clickLogs.unshift({
      timestamp: new Date(),
      referrer: referrer || (typeof document !== "undefined" ? document.referrer : "") || "Direct",
      location: location || "Unknown",
    })

    // Keep only last 50 logs in basic storage to prevent bloat
    urls[urlIndex].clickLogs = urls[urlIndex].clickLogs.slice(0, 50)

    localStorage.setItem(STORAGE_KEY, JSON.stringify(urls))
  }
}

export function shortcodeExists(shortcode: string): boolean {
  const urls = getAllStoredUrls()
  return urls.some((url) => url.shortCode === shortcode)
}

export function clearExpiredUrls(): void {
  const urls = getAllStoredUrls()
  const validUrls = urls.filter((url) => !url.expiryTime || new Date() <= new Date(url.expiryTime))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(validUrls))
}

// Clean up expired URLs on page load
if (typeof window !== "undefined") {
  clearExpiredUrls()
}
