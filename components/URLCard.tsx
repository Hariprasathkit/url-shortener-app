"use client"

import {
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Chip,
  IconButton,
  Collapse,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from "@mui/material"
import { ContentCopy, ExpandMore, ExpandLess, OpenInNew } from "@mui/icons-material"
import { useState } from "react"
import { useLogger } from "@/context/LoggerMiddleware"

interface URLCardProps {
  url: {
    id: string
    originalUrl: string
    shortCode: string
    shortUrl: string
    expiryTime: Date | null
    createdAt: Date
    clickCount?: number
    clickLogs?: Array<{
      timestamp: Date
      referrer: string
      location: string
    }>
  }
  showStats?: boolean
}

export default function URLCard({ url, showStats = false }: URLCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [copySuccess, setCopySuccess] = useState(false)
  const { logAction } = useLogger()

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url.shortUrl)
      setCopySuccess(true)
      logAction("copy_url", { shortCode: url.shortCode })
      setTimeout(() => setCopySuccess(false), 2000)
    } catch (error) {
      console.error("Failed to copy:", error)
    }
  }

  const isExpired = url.expiryTime && new Date() > new Date(url.expiryTime)
  const timeUntilExpiry = url.expiryTime ? Math.max(0, new Date(url.expiryTime).getTime() - new Date().getTime()) : null

  const formatTimeRemaining = (ms: number) => {
    const minutes = Math.floor(ms / (1000 * 60))
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days > 0) return `${days}d ${hours % 24}h`
    if (hours > 0) return `${hours}h ${minutes % 60}m`
    return `${minutes}m`
  }

  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
          <Box sx={{ flex: 1, mr: 2 }}>
            <Typography variant="h6" component="div" sx={{ mb: 1 }}>
              {url.shortUrl}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1, wordBreak: "break-all" }}>
              {url.originalUrl}
            </Typography>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
              <Chip label={`Created: ${new Date(url.createdAt).toLocaleString()}`} size="small" variant="outlined" />
              {url.expiryTime && (
                <Chip
                  label={isExpired ? "Expired" : `Expires in: ${formatTimeRemaining(timeUntilExpiry!)}`}
                  size="small"
                  color={isExpired ? "error" : "warning"}
                  variant="outlined"
                />
              )}
              {showStats && (
                <Chip label={`${url.clickCount || 0} clicks`} size="small" color="primary" variant="outlined" />
              )}
            </Box>
          </Box>

          <Box sx={{ display: "flex", gap: 1 }}>
            <Button
              variant="contained"
              size="small"
              startIcon={<ContentCopy />}
              onClick={handleCopy}
              color={copySuccess ? "success" : "primary"}
            >
              {copySuccess ? "Copied!" : "Copy"}
            </Button>
            <IconButton size="small" onClick={() => window.open(url.originalUrl, "_blank")} title="Open original URL">
              <OpenInNew />
            </IconButton>
          </Box>
        </Box>

        {showStats && url.clickLogs && url.clickLogs.length > 0 && (
          <>
            <Button
              onClick={() => setExpanded(!expanded)}
              endIcon={expanded ? <ExpandLess /> : <ExpandMore />}
              size="small"
            >
              {expanded ? "Hide" : "Show"} Click Details
            </Button>

            <Collapse in={expanded}>
              <TableContainer component={Paper} sx={{ mt: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Timestamp</TableCell>
                      <TableCell>Referrer</TableCell>
                      <TableCell>Location</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {url.clickLogs.map((log, index) => (
                      <TableRow key={index}>
                        <TableCell>{new Date(log.timestamp).toLocaleString()}</TableCell>
                        <TableCell>{log.referrer || "Direct"}</TableCell>
                        <TableCell>{log.location || "Unknown"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Collapse>
          </>
        )}
      </CardContent>
    </Card>
  )
}
