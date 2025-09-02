import { generateShortcode, validateUrl, validateShortcode } from "./validation"
import { saveUrl, shortcodeExists } from "./storage"

interface ShortenRequest {
  url: string
  customCode?: string
  validityMinutes?: number
}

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

export class URLShortenerService {
  private baseUrl: string

  constructor() {
    this.baseUrl = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"
  }

  shortenSingle(request: ShortenRequest): ShortenedURL {
    // Validate URL
    if (!validateUrl(request.url)) {
      throw new Error(`Invalid URL: ${request.url}`)
    }

    // Handle shortcode generation with collision detection
    let shortCode = request.customCode
    if (shortCode) {
      if (!validateShortcode(shortCode)) {
        throw new Error(`Invalid shortcode: ${shortCode}. Use only letters, numbers, and hyphens.`)
      }
      if (shortcodeExists(shortCode)) {
        throw new Error(`Shortcode already exists: ${shortCode}`)
      }
    } else {
      // Generate unique shortcode with collision handling
      let attempts = 0
      const maxAttempts = 10

      do {
        shortCode = generateShortcode(6 + Math.floor(attempts / 3)) // Increase length after failed attempts
        attempts++

        if (attempts > maxAttempts) {
          throw new Error("Unable to generate unique shortcode. Please try again.")
        }
      } while (shortcodeExists(shortCode))
    }

    // Calculate expiry time
    const validityMinutes = request.validityMinutes ?? 30 // Default 30 minutes
    const expiryTime = validityMinutes > 0 ? new Date(Date.now() + validityMinutes * 60 * 1000) : null

    // Create shortened URL object
    const shortenedUrl: ShortenedURL = {
      id: crypto.randomUUID(),
      originalUrl: request.url,
      shortCode,
      shortUrl: `${this.baseUrl}/${shortCode}`,
      expiryTime,
      createdAt: new Date(),
      clickCount: 0,
      clickLogs: [],
    }

    // Save to storage
    saveUrl(shortenedUrl)

    return shortenedUrl
  }

  shortenMultiple(requests: ShortenRequest[]): ShortenedURL[] {
    const results: ShortenedURL[] = []

    for (const request of requests) {
      try {
        const result = this.shortenSingle(request)
        results.push(result)
      } catch (error) {
        // Re-throw error to stop processing and show which URL failed
        throw new Error(
          `Failed to shorten "${request.url}": ${error instanceof Error ? error.message : "Unknown error"}`,
        )
      }
    }

    return results
  }

  generatePreview(originalUrl: string, customCode?: string): { shortCode: string; shortUrl: string } {
    const shortCode = customCode || generateShortcode()
    return {
      shortCode,
      shortUrl: `${this.baseUrl}/${shortCode}`,
    }
  }
}

// Export singleton instance
export const urlShortener = new URLShortenerService()
