"use client"

import type React from "react"

import { ThemeProvider, createTheme } from "@mui/material/styles"
import CssBaseline from "@mui/material/CssBaseline"
import Container from "@mui/material/Container"
import AppBar from "@mui/material/AppBar"
import Toolbar from "@mui/material/Toolbar"
import Typography from "@mui/material/Typography"
import Button from "@mui/material/Button"
import Box from "@mui/material/Box"
import TextField from "@mui/material/TextField"
import Card from "@mui/material/Card"
import CardContent from "@mui/material/CardContent"
import IconButton from "@mui/material/IconButton"
import ContentCopyIcon from "@mui/icons-material/ContentCopy"
import Alert from "@mui/material/Alert"
import { useState, useEffect } from "react"
import Snackbar from "@mui/material/Snackbar"

const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#1976d2",
    },
    secondary: {
      main: "#dc004e",
    },
  },
})

interface ShortenedUrl {
  id: string
  originalUrl: string
  shortCode: string
  shortUrl: string
  createdAt: string // Changed from Date to string for better localStorage compatibility
  clicks: number
}

export default function URLShortener() {
  const [url, setUrl] = useState("")
  const [customCode, setCustomCode] = useState("")
  const [shortenedUrls, setShortenedUrls] = useState<ShortenedUrl[]>([])
  const [error, setError] = useState("")
  const [copySuccess, setCopySuccess] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem("shortenedUrls")
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setShortenedUrls(parsed)
      } catch (error) {
        console.error("Failed to load saved URLs:", error)
      }
    }
  }, [])

  useEffect(() => {
    if (shortenedUrls.length > 0) {
      localStorage.setItem("shortenedUrls", JSON.stringify(shortenedUrls))
    }
  }, [shortenedUrls])

  const generateShortCode = (): string => {
    return Math.random().toString(36).substring(2, 8)
  }

  const isValidUrl = (string: string): boolean => {
    try {
      const url = new URL(string)
      return url.protocol === "http:" || url.protocol === "https:"
    } catch {
      return false
    }
  }

  const handleShorten = () => {
    setError("")

    if (!url.trim()) {
      setError("Please enter a URL")
      return
    }

    if (!isValidUrl(url.trim())) {
      setError("Please enter a valid URL (must start with http:// or https://)")
      return
    }

    const shortCode = customCode.trim() || generateShortCode()

    if (customCode.trim() && !/^[a-zA-Z0-9-_]+$/.test(customCode.trim())) {
      setError("Custom code can only contain letters, numbers, hyphens, and underscores")
      return
    }

    const existingUrls = JSON.parse(localStorage.getItem("shortenedUrls") || "[]")
    if (
      existingUrls.some((item: ShortenedUrl) => item.shortCode === shortCode) ||
      shortenedUrls.some((item) => item.shortCode === shortCode)
    ) {
      setError("This short code already exists. Please choose a different one.")
      return
    }

    const shortUrl = `${window.location.origin}/${shortCode}`

    const newUrl: ShortenedUrl = {
      id: Date.now().toString(),
      originalUrl: url.trim(),
      shortCode,
      shortUrl,
      createdAt: new Date().toISOString(), // Store as ISO string
      clicks: 0,
    }

    setShortenedUrls((prev) => [newUrl, ...prev])
    setUrl("")
    setCustomCode("")
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopySuccess(true)
    } catch (error) {
      console.error("Failed to copy:", error)
      const textArea = document.createElement("textarea")
      textArea.value = text
      document.body.appendChild(textArea)
      textArea.select()
      try {
        document.execCommand("copy")
        setCopySuccess(true)
      } catch (fallbackError) {
        console.error("Fallback copy failed:", fallbackError)
      }
      document.body.removeChild(textArea)
    }
  }

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === "Enter") {
      handleShorten()
    }
  }

  const clearAllUrls = () => {
    setShortenedUrls([])
    localStorage.removeItem("shortenedUrls")
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            URL Shortener
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" component="h1" gutterBottom align="center">
            Shorten Your URLs
          </Typography>
          <Typography variant="body1" align="center" color="text.secondary" sx={{ mb: 4 }}>
            Create short, memorable links from long URLs
          </Typography>

          <Card sx={{ mb: 4 }}>
            <CardContent>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <TextField
                  fullWidth
                  label="Enter your URL"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="https://example.com/very-long-url"
                  error={!!error}
                />

                <TextField
                  fullWidth
                  label="Custom short code (optional)"
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="my-custom-code"
                  helperText="Letters, numbers, hyphens, and underscores only"
                />

                {error && (
                  <Alert severity="error" onClose={() => setError("")}>
                    {error}
                  </Alert>
                )}

                <Button variant="contained" onClick={handleShorten} size="large" sx={{ alignSelf: "flex-start" }}>
                  Shorten URL
                </Button>
              </Box>
            </CardContent>
          </Card>

          {shortenedUrls.length > 0 && (
            <Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                <Typography variant="h5">Your Shortened URLs ({shortenedUrls.length})</Typography>
                <Button variant="outlined" color="secondary" onClick={clearAllUrls} size="small">
                  Clear All
                </Button>
              </Box>

              {shortenedUrls.map((item) => (
                <Card key={item.id} sx={{ mb: 2 }}>
                  <CardContent>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                      <Typography variant="h6" color="primary" sx={{ wordBreak: "break-all" }}>
                        {item.shortUrl}
                      </Typography>
                      <IconButton onClick={() => copyToClipboard(item.shortUrl)} color="primary">
                        <ContentCopyIcon />
                      </IconButton>
                    </Box>

                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1, wordBreak: "break-all" }}>
                      Original: {item.originalUrl}
                    </Typography>

                    <Box sx={{ display: "flex", gap: 2 }}>
                      <Typography variant="caption">
                        Created: {new Date(item.createdAt).toLocaleDateString()}
                      </Typography>
                      <Typography variant="caption">Clicks: {item.clicks}</Typography>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </Box>
      </Container>

      <Snackbar
        open={copySuccess}
        autoHideDuration={2000}
        onClose={() => setCopySuccess(false)}
        message="Copied to clipboard!"
      />
    </ThemeProvider>
  )
}
