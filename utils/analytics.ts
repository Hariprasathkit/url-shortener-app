interface ClickEvent {
  timestamp: Date
  referrer: string
  location: string
  userAgent: string
  ip: string
}

interface URLAnalytics {
  shortCode: string
  totalClicks: number
  uniqueClicks: number
  clicksByDay: Record<string, number>
  clicksByHour: Record<string, number>
  topReferrers: Record<string, number>
  clickEvents: ClickEvent[]
}

export class AnalyticsService {
  private getLocationInfo(): string {
    // In a real app, this would use geolocation API or IP-based location
    return "Unknown Location"
  }

  private getUserAgent(): string {
    return typeof window !== "undefined" ? window.navigator.userAgent : "Unknown"
  }

  private getClientIP(): string {
    // In a real app, this would be handled server-side
    return "127.0.0.1"
  }

  recordClick(shortCode: string, referrer?: string): ClickEvent {
    const clickEvent: ClickEvent = {
      timestamp: new Date(),
      referrer: referrer || (typeof document !== "undefined" ? document.referrer : "") || "Direct",
      location: this.getLocationInfo(),
      userAgent: this.getUserAgent(),
      ip: this.getClientIP(),
    }

    // Store the click event
    this.storeClickEvent(shortCode, clickEvent)

    return clickEvent
  }

  private storeClickEvent(shortCode: string, event: ClickEvent): void {
    const key = `analytics_${shortCode}`
    const existing = this.getAnalytics(shortCode)

    existing.clickEvents.unshift(event)
    existing.totalClicks++

    // Track unique clicks (simplified - in real app would use more sophisticated tracking)
    const uniqueIPs = new Set(existing.clickEvents.map((e) => e.ip))
    existing.uniqueClicks = uniqueIPs.size

    // Update daily stats
    const dayKey = event.timestamp.toISOString().split("T")[0]
    existing.clicksByDay[dayKey] = (existing.clicksByDay[dayKey] || 0) + 1

    // Update hourly stats
    const hourKey = event.timestamp.getHours().toString()
    existing.clicksByHour[hourKey] = (existing.clicksByHour[hourKey] || 0) + 1

    // Update referrer stats
    const referrerDomain = this.extractDomain(event.referrer)
    existing.topReferrers[referrerDomain] = (existing.topReferrers[referrerDomain] || 0) + 1

    // Keep only last 1000 events to prevent storage bloat
    existing.clickEvents = existing.clickEvents.slice(0, 1000)

    localStorage.setItem(key, JSON.stringify(existing))
  }

  private extractDomain(url: string): string {
    if (!url || url === "Direct") return "Direct"
    try {
      return new URL(url).hostname
    } catch {
      return "Unknown"
    }
  }

  getAnalytics(shortCode: string): URLAnalytics {
    const key = `analytics_${shortCode}`
    const stored = localStorage.getItem(key)

    if (stored) {
      const parsed = JSON.parse(stored)
      // Convert date strings back to Date objects
      parsed.clickEvents = parsed.clickEvents.map((event: any) => ({
        ...event,
        timestamp: new Date(event.timestamp),
      }))
      return parsed
    }

    return {
      shortCode,
      totalClicks: 0,
      uniqueClicks: 0,
      clicksByDay: {},
      clicksByHour: {},
      topReferrers: {},
      clickEvents: [],
    }
  }

  getAllAnalytics(): Record<string, URLAnalytics> {
    const analytics: Record<string, URLAnalytics> = {}

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith("analytics_")) {
        const shortCode = key.replace("analytics_", "")
        analytics[shortCode] = this.getAnalytics(shortCode)
      }
    }

    return analytics
  }

  getTopPerformingUrls(limit = 10): Array<{ shortCode: string; clicks: number }> {
    const allAnalytics = this.getAllAnalytics()

    return Object.values(allAnalytics)
      .sort((a, b) => b.totalClicks - a.totalClicks)
      .slice(0, limit)
      .map((analytics) => ({
        shortCode: analytics.shortCode,
        clicks: analytics.totalClicks,
      }))
  }
}

export const analyticsService = new AnalyticsService()
