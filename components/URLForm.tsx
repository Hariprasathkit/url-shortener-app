"use client"

import {
  Box,
  TextField,
  Button,
  Paper,
  Typography,
  Grid,
  IconButton,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material"
import { Add, Remove, ExpandMore } from "@mui/icons-material"
import { useState } from "react"
import { shortenUrls } from "@/utils/api"
import { validateUrl, validateShortcode } from "@/utils/validation"
import { useLogger } from "@/context/LoggerMiddleware"

interface URLInput {
  url: string
  customCode: string
  validityMinutes: number
}

interface URLFormProps {
  onUrlsShortened: (urls: any[]) => void
  onError: (error: string) => void
}

export default function URLForm({ onUrlsShortened, onError }: URLFormProps) {
  const [urlInputs, setUrlInputs] = useState<URLInput[]>([{ url: "", customCode: "", validityMinutes: 30 }])
  const [loading, setLoading] = useState(false)
  const { logAction } = useLogger()

  const addUrlInput = () => {
    if (urlInputs.length < 5) {
      setUrlInputs([...urlInputs, { url: "", customCode: "", validityMinutes: 30 }])
    }
  }

  const removeUrlInput = (index: number) => {
    if (urlInputs.length > 1) {
      setUrlInputs(urlInputs.filter((_, i) => i !== index))
    }
  }

  const updateUrlInput = (index: number, field: keyof URLInput, value: string | number) => {
    const updated = [...urlInputs]
    updated[index] = { ...updated[index], [field]: value }
    setUrlInputs(updated)
  }

  const handleSubmit = async () => {
    // Validate inputs
    const validInputs = urlInputs.filter((input) => input.url.trim() !== "")

    if (validInputs.length === 0) {
      onError("Please enter at least one URL")
      return
    }

    // Validate URLs and shortcodes
    for (const input of validInputs) {
      if (!validateUrl(input.url)) {
        onError(`Invalid URL: ${input.url}`)
        return
      }

      if (input.customCode && !validateShortcode(input.customCode)) {
        onError(`Invalid shortcode: ${input.customCode}. Use only letters, numbers, and hyphens.`)
        return
      }
    }

    setLoading(true)
    logAction("shorten_request", { urlCount: validInputs.length })

    try {
      const result = await shortenUrls(validInputs)
      if (result.success) {
        onUrlsShortened(result.urls)
        // Reset form
        setUrlInputs([{ url: "", customCode: "", validityMinutes: 30 }])
        logAction("shorten_success", { urlCount: result.urls.length })
      } else {
        onError(result.error || "Failed to shorten URLs")
        logAction("shorten_error", { error: result.error })
      }
    } catch (error) {
      onError("An unexpected error occurred")
      logAction("shorten_error", { error: "unexpected_error" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Paper elevation={2} sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        Shorten URLs
      </Typography>

      {urlInputs.map((input, index) => (
        <Box key={index} sx={{ mb: 3 }}>
          <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
            <Typography variant="h6" sx={{ mr: 2 }}>
              URL {index + 1}
            </Typography>
            {urlInputs.length > 1 && (
              <IconButton size="small" onClick={() => removeUrlInput(index)} color="error">
                <Remove />
              </IconButton>
            )}
          </Box>

          <TextField
            fullWidth
            label="Enter URL"
            placeholder="https://example.com"
            value={input.url}
            onChange={(e) => updateUrlInput(index, "url", e.target.value)}
            sx={{ mb: 2 }}
          />

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Typography>Advanced Options</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Custom Short Code (optional)"
                    placeholder="my-link"
                    value={input.customCode}
                    onChange={(e) => updateUrlInput(index, "customCode", e.target.value)}
                    helperText="Letters, numbers, and hyphens only"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Validity Period</InputLabel>
                    <Select
                      value={input.validityMinutes}
                      label="Validity Period"
                      onChange={(e) => updateUrlInput(index, "validityMinutes", Number(e.target.value))}
                    >
                      <MenuItem value={15}>15 minutes</MenuItem>
                      <MenuItem value={30}>30 minutes</MenuItem>
                      <MenuItem value={60}>1 hour</MenuItem>
                      <MenuItem value={180}>3 hours</MenuItem>
                      <MenuItem value={360}>6 hours</MenuItem>
                      <MenuItem value={720}>12 hours</MenuItem>
                      <MenuItem value={1440}>24 hours</MenuItem>
                      <MenuItem value={0}>Never expires</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>
        </Box>
      ))}

      <Box sx={{ display: "flex", gap: 2, mt: 3 }}>
        {urlInputs.length < 5 && (
          <Button variant="outlined" startIcon={<Add />} onClick={addUrlInput}>
            Add Another URL
          </Button>
        )}

        <Button variant="contained" onClick={handleSubmit} disabled={loading} sx={{ ml: "auto" }}>
          {loading ? "Shortening..." : "Shorten URLs"}
        </Button>
      </Box>
    </Paper>
  )
}
