import { getUrlByShortcode } from "./storage"
import { isExpired } from "./validation"
import { analyticsService } from "./analytics"

interface RedirectOptions {
  trackClick?: boolean
  referrer?: string
  userAgent?: string
}

export class RedirectService {
  private securityChecks = {
    // Check for potentially malicious URLs
    isSafeUrl: (url: string): boolean => {
      try {
        const urlObj = new URL(url)

        // Block common malicious schemes
        const dangerousSchemes = ["javascript:", "data:", "vbscript:", "file:"]
        if (dangerousSchemes.some((scheme) => url.toLowerCase().startsWith(scheme))) {
          return false
        }

        // Block localhost redirects (except in development)
        if (
          process.env.NODE_ENV === "production" &&
          (urlObj.hostname === "localhost" || urlObj.hostname === "127.0.0.1")
        ) {
          return false
        }

        return true
      } catch {
        return false
      }
    },

    // Rate limiting check (simplified)
    checkRateLimit: (shortcode: string): boolean => {
      const key = `rate_limit_${shortcode}`
      const now = Date.now()
      const stored = localStorage.getItem(key)

      if (stored) {
        const { count, timestamp } = JSON.parse(stored)
        const timeDiff = now - timestamp

        // Reset counter every minute
        if (timeDiff > 60000) {
          localStorage.setItem(key, JSON.stringify({ count: 1, timestamp: now }))
          return true
        }

        // Allow max 100 redirects per minute per shortcode
        if (count >= 100) {
          return false
        }

        localStorage.setItem(key, JSON.stringify({ count: count + 1, timestamp }))
      } else {
        localStorage.setItem(key, JSON.stringify({ count: 1, timestamp: now }))
      }

      return true
    },
  }

  processRedirect(
    shortcode: string,
    options: RedirectOptions = {},
  ): {
    success: boolean
    originalUrl?: string
    error?: string
    shouldTrack?: boolean
  } {
    try {
      // Find the URL
      const urlData = getUrlByShortcode(shortcode)

      if (!urlData) {
        return { success: false, error: "not_found" }
      }

      // Check if expired
      if (isExpired(urlData.expiryTime)) {
        return { success: false, error: "expired" }
      }

      // Security checks
      if (!this.securityChecks.isSafeUrl(urlData.originalUrl)) {
        return { success: false, error: "unsafe_url" }
      }

      // Rate limiting
      if (!this.securityChecks.checkRateLimit(shortcode)) {
        return { success: false, error: "rate_limited" }
      }

      // Track the click if enabled
      if (options.trackClick !== false) {
        analyticsService.recordClick(shortcode, options.referrer)
      }

      return {
        success: true,
        originalUrl: urlData.originalUrl,
        shouldTrack: options.trackClick !== false,
      }
    } catch (error) {
      console.error("Redirect processing error:", error)
      return { success: false, error: "processing_error" }
    }
  }

  // Validate shortcode format before processing
  isValidShortcode(shortcode: string): boolean {
    return /^[a-zA-Z0-9-]{3,20}$/.test(shortcode)
  }

  getRedirectPreview(shortcode: string): {
    valid: boolean
    originalUrl?: string
    expiryTime?: Date | null
    clickCount?: number
  } {
    const urlData = getUrlByShortcode(shortcode)

    if (!urlData) {
      return { valid: false }
    }

    const analytics = analyticsService.getAnalytics(shortcode)

    return {
      valid: !isExpired(urlData.expiryTime),
      originalUrl: urlData.originalUrl,
      expiryTime: urlData.expiryTime,
      clickCount: analytics.totalClicks,
    }
  }
}

export const redirectService = new RedirectService()
