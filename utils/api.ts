import { getAllStoredUrls, getUrlByShortcode, updateUrlClicks } from "./storage"
import { urlShortener } from "./shortener"
import { redirectService } from "./redirect"

interface URLInput {
  url: string
  customCode: string
  validityMinutes: number
}

interface ShortenResult {
  success: boolean
  urls?: Array<{
    id: string
    originalUrl: string
    shortCode: string
    shortUrl: string
    expiryTime: Date | null
    createdAt: Date
  }>
  error?: string
}

interface RedirectResult {
  success: boolean
  originalUrl?: string
  error?: string
}

export function shortenUrls(inputs: URLInput[]): Promise<ShortenResult> {
  try {
    const requests = inputs.map((input) => ({
      url: input.url,
      customCode: input.customCode || undefined,
      validityMinutes: input.validityMinutes,
    }))

    const results = urlShortener.shortenMultiple(requests)

    return Promise.resolve({ success: true, urls: results })
  } catch (error) {
    console.error("Error shortening URLs:", error)
    return Promise.resolve({
      success: false,
      error: error instanceof Error ? error.message : "Failed to shorten URLs",
    })
  }
}

export function getAllUrls() {
  try {
    return Promise.resolve(getAllStoredUrls())
  } catch (error) {
    console.error("Error fetching URLs:", error)
    return Promise.reject(new Error("Failed to fetch URLs"))
  }
}

export function redirectToOriginal(shortcode: string): Promise<RedirectResult> {
  try {
    if (!redirectService.isValidShortcode(shortcode)) {
      return Promise.resolve({ success: false, error: "invalid_shortcode" })
    }

    const result = redirectService.processRedirect(shortcode, {
      trackClick: true,
      referrer: typeof document !== "undefined" ? document.referrer : undefined,
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : undefined,
    })

    if (result.success) {
      updateUrlClicks(shortcode)
    }

    return Promise.resolve({
      success: result.success,
      originalUrl: result.originalUrl,
      error: result.error,
    })
  } catch (error) {
    console.error("Error processing redirect:", error)
    return Promise.resolve({ success: false, error: "processing_error" })
  }
}

export function getUrlStats(shortcode: string) {
  try {
    const url = getUrlByShortcode(shortcode)
    if (!url) {
      throw new Error("URL not found")
    }
    return Promise.resolve(url)
  } catch (error) {
    console.error("Error fetching URL stats:", error)
    return Promise.reject(new Error("Failed to fetch URL stats"))
  }
}

export function getRedirectPreview(shortcode: string) {
  try {
    return Promise.resolve(redirectService.getRedirectPreview(shortcode))
  } catch (error) {
    console.error("Error fetching redirect preview:", error)
    return Promise.reject(new Error("Failed to fetch redirect preview"))
  }
}
