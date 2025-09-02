"use client"

import { AppBar, Toolbar, Typography, Button, Box, IconButton } from "@mui/material"
import { Link, useLocation } from "react-router-dom"
import { useState } from "react"
import LinkIcon from "@mui/icons-material/Link"
import BugReportIcon from "@mui/icons-material/BugReport"
import LogViewer from "./LogViewer"

export default function Navbar() {
  const location = useLocation()
  const [logViewerOpen, setLogViewerOpen] = useState(false)

  return (
    <>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <LinkIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            URL Shortener
          </Typography>
          <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
            <Button color="inherit" component={Link} to="/" variant={location.pathname === "/" ? "outlined" : "text"}>
              Shorten
            </Button>
            <Button
              color="inherit"
              component={Link}
              to="/stats"
              variant={location.pathname === "/stats" ? "outlined" : "text"}
            >
              Stats
            </Button>
            <IconButton color="inherit" onClick={() => setLogViewerOpen(true)} title="View System Logs" size="small">
              <BugReportIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <LogViewer open={logViewerOpen} onClose={() => setLogViewerOpen(false)} />
    </>
  )
}
