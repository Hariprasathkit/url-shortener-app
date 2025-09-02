export const LogTypes = {
  // User Actions
  USER_SHORTEN_REQUEST: "user_shorten_request",
  USER_COPY_URL: "user_copy_url",
  USER_VIEW_STATS: "user_view_stats",
  USER_EXPORT_LOGS: "user_export_logs",

  // System Events
  SYSTEM_STARTUP: "system_startup",
  SYSTEM_ERROR: "system_error",
  SYSTEM_WARNING: "system_warning",

  // URL Operations
  URL_SHORTENED: "url_shortened",
  URL_REDIRECT: "url_redirect",
  URL_EXPIRED: "url_expired",
  URL_NOT_FOUND: "url_not_found",

  // Analytics
  ANALYTICS_CLICK: "analytics_click",
  ANALYTICS_VIEW: "analytics_view",

  // Performance
  PERFORMANCE_SLOW_OPERATION: "performance_slow_operation",
  PERFORMANCE_MEMORY_WARNING: "performance_memory_warning",

  // Security
  SECURITY_RATE_LIMIT: "security_rate_limit",
  SECURITY_UNSAFE_URL: "security_unsafe_url",
  SECURITY_INVALID_INPUT: "security_invalid_input",
} as const

export type LogType = (typeof LogTypes)[keyof typeof LogTypes]

export interface StructuredLogData {
  userId?: string
  sessionId?: string
  shortCode?: string
  originalUrl?: string
  error?: string
  duration?: number
  metadata?: Record<string, any>
}

export class StructuredLogger {
  private static instance: StructuredLogger
  private logFunction?: (type: string, data: any, level?: "info" | "warn" | "error" | "debug") => void

  static getInstance(): StructuredLogger {
    if (!StructuredLogger.instance) {
      StructuredLogger.instance = new StructuredLogger()
    }
    return StructuredLogger.instance
  }

  setLogFunction(logFn: (type: string, data: any, level?: "info" | "warn" | "error" | "debug") => void) {
    this.logFunction = logFn
  }

  private log(type: LogType, data: StructuredLogData, level: "info" | "warn" | "error" | "debug" = "info") {
    if (this.logFunction) {
      this.logFunction(
        type,
        {
          ...data,
          timestamp: new Date().toISOString(),
          userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Unknown",
          url: typeof window !== "undefined" ? window.location.href : "Unknown",
        },
        level,
      )
    }
  }

  // User Action Logs
  logUserAction(action: string, data: StructuredLogData = {}) {
    this.log(`user_${action}` as LogType, data, "info")
  }

  // System Event Logs
  logSystemEvent(event: string, data: StructuredLogData = {}, level: "info" | "warn" | "error" = "info") {
    this.log(`system_${event}` as LogType, data, level)
  }

  // URL Operation Logs
  logUrlOperation(operation: string, data: StructuredLogData = {}) {
    this.log(`url_${operation}` as LogType, data, "info")
  }

  // Error Logs
  logError(error: Error | string, context: StructuredLogData = {}) {
    const errorData =
      typeof error === "string"
        ? { error }
        : {
            error: error.message,
            stack: error.stack,
            name: error.name,
          }

    this.log(LogTypes.SYSTEM_ERROR, { ...context, ...errorData }, "error")
  }

  // Performance Logs
  logPerformance(operation: string, duration: number, data: StructuredLogData = {}) {
    const level = duration > 1000 ? "warn" : "info" // Warn if operation takes > 1 second

    this.log(
      LogTypes.PERFORMANCE_SLOW_OPERATION,
      {
        ...data,
        operation,
        duration,
        slow: duration > 1000,
      },
      level,
    )
  }

  // Security Logs
  logSecurityEvent(event: string, data: StructuredLogData = {}) {
    this.log(`security_${event}` as LogType, data, "warn")
  }
}

export const structuredLogger = StructuredLogger.getInstance()
