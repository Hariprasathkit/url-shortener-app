"use client"

import { Alert, Collapse, IconButton } from "@mui/material"
import { Close } from "@mui/icons-material"

interface ErrorAlertProps {
  error: string | null
  onClose: () => void
}

export default function ErrorAlert({ error, onClose }: ErrorAlertProps) {
  return (
    <Collapse in={!!error}>
      <Alert
        severity="error"
        sx={{ mb: 2 }}
        action={
          <IconButton aria-label="close" color="inherit" size="small" onClick={onClose}>
            <Close fontSize="inherit" />
          </IconButton>
        }
      >
        {error}
      </Alert>
    </Collapse>
  )
}
