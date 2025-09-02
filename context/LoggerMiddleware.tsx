"use client"

import { createContext, useContext, useEffect, type ReactNode } from "react"

interface LogAction {
  id: string
  type: string
  data: any
  timestamp: Date
  sessionId: string
  userAgent: string
  url: string
  level: "info" | "warn" | "error" | "debug"
}

interface LoggerContextType {
  logAction: (type: string, data: any, level?: "info" | "warn" | "error" | "debug") => void
  getLogs: (filter?: { type?: string; level?: string; since?: Date }) => LogAction[]
  clearLogs: () => void
  exportLogs: () => string
  getSessionStats: () => {
    totalActions: number
    errorCount: number
    sessionDuration: number
    topActions: Array<{ type: string; count: number }>
  }
}

const LoggerContext = createContext<LoggerContextType | undefined>(undefined)

export function LoggerProvider({ children }: { children: ReactNode }) {
  const sessionId =
    typeof window !== "undefined" ? sessionStorage.getItem("logger_session_id") || generateSessionId() : "server"

  useEffect(() => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("logger_session_id", sessionId)

      // Log session start
      logAction(
        "session_start",
        {
          sessionId,
          userAgent: navigator.userAgent,
          viewport: { width: window.innerWidth, height: window.innerHeight },
          timestamp: new Date().toISOString(),
        },
        "info",
      )

      // Log page visibility changes
      const handleVisibilityChange = () => {
        logAction(
          "page_visibility",
          {
            hidden: document.hidden,
            visibilityState: document.visibilityState,
          },
          "debug",
        )
      }

      // Log errors globally
      const handleError = (event: ErrorEvent) => {
        logAction(
          "global_error",
          {
            message: event.message,
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
            stack: event.error?.stack,
          },
          "error",
        )
      }

      // Log unhandled promise rejections
      const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
        logAction(
          "unhandled_rejection",
          {
            reason: event.reason,
            stack: event.reason?.stack,
          },
          "error",
        )
      }

      document.addEventListener("visibilitychange", handleVisibilityChange)
      window.addEventListener("error", handleError)
      window.addEventListener("unhandledrejection", handleUnhandledRejection)

      return () => {
        document.removeEventListener("visibilitychange", handleVisibilityChange)
        window.removeEventListener("error", handleError)
        window.removeEventListener("unhandledrejection", handleUnhandledRejection)

        // Log session end
        logAction(
          "session_end",
          {
            sessionId,
            duration: Date.now() - getSessionStartTime(),
          },
          "info",
        )
      }
    }
  }, [sessionId])

  const logAction = (type: string, data: any, level: "info" | "warn" | "error" | "debug" = "info") => {
    const action: LogAction = {
      id: generateLogId(),
      type,
      data,
      timestamp: new Date(),
      sessionId,
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Unknown",
      url: typeof window !== "undefined" ? window.location.href : "Unknown",
      level,
    }

    // Store in localStorage with size management
    const existingLogs = getStoredLogs()
    const updatedLogs = [action, ...existingLogs]

    // Keep only last 1000 logs to prevent storage bloat
    const trimmedLogs = updatedLogs.slice(0, 1000)

    try {
      localStorage.setItem("url_shortener_logs", JSON.stringify(trimmedLogs))
    } catch (error) {
      // If storage is full, remove older logs and try again
      const reducedLogs = updatedLogs.slice(0, 500)
      localStorage.setItem("url_shortener_logs", JSON.stringify(reducedLogs))
    }

    // Console logging with appropriate levels
    const consoleMethod =
      level === "error"
        ? console.error
        : level === "warn"
          ? console.warn
          : level === "debug"
            ? console.debug
            : console.log

    consoleMethod(`[URL Shortener ${level.toUpperCase()}]`, {
      type,
      data,
      timestamp: action.timestamp.toISOString(),
      sessionId: sessionId.slice(0, 8) + "...",
    })

    // Send to external logging service in production (placeholder)
    if (process.env.NODE_ENV === "production") {
      sendToExternalLogger(action)
    }
  }

  const getLogs = (filter?: { type?: string; level?: string; since?: Date }): LogAction[] => {
    let logs = getStoredLogs()

    if (filter) {
      if (filter.type) {
        logs = logs.filter((log) => log.type === filter.type)
      }
      if (filter.level) {
        logs = logs.filter((log) => log.level === filter.level)
      }
      if (filter.since) {
        logs = logs.filter((log) => new Date(log.timestamp) >= filter.since!)
      }
    }

    return logs
  }

  const clearLogs = () => {
    localStorage.removeItem("url_shortener_logs")
    logAction("logs_cleared", { clearedAt: new Date() }, "info")
  }

  const exportLogs = (): string => {
    const logs = getStoredLogs()
    const exportData = {
      exportedAt: new Date().toISOString(),
      sessionId,
      totalLogs: logs.length,
      logs: logs.map((log) => ({
        ...log,
        timestamp: log.timestamp.toISOString(),
      })),
    }

    logAction("logs_exported", { logCount: logs.length }, "info")
    return JSON.stringify(exportData, null, 2)
  }

  const getSessionStats = () => {
    const logs = getStoredLogs().filter((log) => log.sessionId === sessionId)
    const errorCount = logs.filter((log) => log.level === "error").length
    const sessionStart = getSessionStartTime()
    const sessionDuration = Date.now() - sessionStart

    // Count action types
    const actionCounts: Record<string, number> = {}
    logs.forEach((log) => {
      actionCounts[log.type] = (actionCounts[log.type] || 0) + 1
    })

    const topActions = Object.entries(actionCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([type, count]) => ({ type, count }))

    return {
      totalActions: logs.length,
      errorCount,
      sessionDuration,
      topActions,
    }
  }

  return (
    <LoggerContext.Provider
      value={{
        logAction,
        getLogs,
        clearLogs,
        exportLogs,
        getSessionStats,
      }}
    >
      {children}
    </LoggerContext.Provider>
  )
}

export function useLogger() {
  const context = useContext(LoggerContext)
  if (context === undefined) {
    throw new Error("useLogger must be used within a LoggerProvider")
  }
  return context
}

function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

function generateLogId(): string {
  return `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

function getStoredLogs(): LogAction[] {
  try {
    const stored = localStorage.getItem("url_shortener_logs")
    if (!stored) return []

    const logs = JSON.parse(stored)
    return logs.map((log: any) => ({
      ...log,
      timestamp: new Date(log.timestamp),
    }))
  } catch {
    return []
  }
}

function getSessionStartTime(): number {
  const stored = sessionStorage.getItem("session_start_time")
  if (stored) {
    return Number.parseInt(stored, 10)
  }

  const startTime = Date.now()
  sessionStorage.setItem("session_start_time", startTime.toString())
  return startTime
}

async function sendToExternalLogger(action: LogAction): Promise<void> {
  // Placeholder for external logging service integration
  // In a real application, you would send logs to services like:
  // - Sentry, LogRocket, DataDog, etc.

  try {
    // Example: await fetch('/api/logs', { method: 'POST', body: JSON.stringify(action) })
    console.debug("Would send to external logger:", action)
  } catch (error) {
    console.warn("Failed to send log to external service:", error)
  }
}
