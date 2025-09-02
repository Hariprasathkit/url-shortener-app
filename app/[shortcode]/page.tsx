"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ThemeProvider, createTheme } from "@mui/material/styles"
import CssBaseline from "@mui/material/CssBaseline"
import Container from "@mui/material/Container"
import Card from "@mui/material/Card"
import CardContent from "@mui/material/CardContent"
import Typography from "@mui/material/Typography"
import Button from "@mui/material/Button"
import CircularProgress from "@mui/material/CircularProgress"
import Box from "@mui/material/Box"
import ErrorIcon from "@mui/icons-material/Error"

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
  createdAt: string
  clicks: number
}

export default function RedirectPage() {
  const params = useParams()
  const router = useRouter()
  const [countdown, setCountdown] = useState(3)
  const [error, setError] = useState("")
  const [originalUrl, setOriginalUrl] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const shortcode = params.shortcode as string

    if (!shortcode) {
      setError("Invalid short URL")
      setLoading(false)
      return
    }

    try {
      const storedUrls = JSON.parse(localStorage.getItem("shortenedUrls") || "[]")
      const foundUrl = storedUrls.find((item: ShortenedUrl) => item.shortCode === shortcode)

      if (foundUrl) {
        setOriginalUrl(foundUrl.originalUrl)
        setLoading(false)

        const updatedUrls = storedUrls.map((item: ShortenedUrl) =>
          item.shortCode === shortcode ? { ...item, clicks: item.clicks + 1 } : item,
        )
        localStorage.setItem("shortenedUrls", JSON.stringify(updatedUrls))

        // Start countdown
        const timer = setInterval(() => {
          setCountdown((prev) => {
            if (prev <= 1) {
              clearInterval(timer)
              try {
                window.location.href = foundUrl.originalUrl
              } catch (redirectError) {
                console.error("Redirect failed:", redirectError)
                setError("Failed to redirect to the original URL")
              }
              return 0
            }
            return prev - 1
          })
        }, 1000)

        return () => clearInterval(timer)
      } else {
        setError("Short URL not found")
        setLoading(false)
      }
    } catch (storageError) {
      console.error("Failed to access stored URLs:", storageError)
      setError("Failed to load URL data")
      setLoading(false)
    }
  }, [params.shortcode])

  const handleCancel = () => {
    router.push("/")
  }

  const handleRedirectNow = () => {
    if (originalUrl) {
      try {
        window.location.href = originalUrl
      } catch (redirectError) {
        console.error("Manual redirect failed:", redirectError)
        setError("Failed to redirect to the original URL")
      }
    }
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container maxWidth="sm" sx={{ mt: 8 }}>
        <Card>
          <CardContent sx={{ textAlign: "center", p: 4 }}>
            {loading ? (
              <Box>
                <CircularProgress sx={{ mb: 2 }} />
                <Typography variant="h6">Loading...</Typography>
              </Box>
            ) : error ? (
              <Box>
                <ErrorIcon color="error" sx={{ fontSize: 48, mb: 2 }} />
                <Typography variant="h5" gutterBottom>
                  {error}
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                  {error === "Short URL not found"
                    ? "The short URL you're looking for doesn't exist or has expired."
                    : "There was an issue processing your request."}
                </Typography>
                <Button variant="contained" onClick={handleCancel}>
                  Go Home
                </Button>
              </Box>
            ) : (
              <Box>
                <Typography variant="h5" gutterBottom>
                  Redirecting in {countdown}...
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
                  You will be redirected to:
                </Typography>
                <Typography variant="body2" sx={{ mb: 3, wordBreak: "break-all", fontFamily: "monospace" }}>
                  {originalUrl}
                </Typography>
                <Box sx={{ display: "flex", gap: 2, justifyContent: "center" }}>
                  <Button variant="contained" onClick={handleRedirectNow}>
                    Go Now
                  </Button>
                  <Button variant="outlined" onClick={handleCancel}>
                    Cancel
                  </Button>
                </Box>
              </Box>
            )}
          </CardContent>
        </Card>
      </Container>
    </ThemeProvider>
  )
}
