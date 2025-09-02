"use client"

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  TextField,
  Box,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Card,
  CardContent,
} from "@mui/material"
import { Download, Clear, Refresh } from "@mui/icons-material"
import { useState, useEffect } from "react"
import { useLogger } from "@/context/LoggerMiddleware"

interface LogViewerProps {
  open: boolean
  onClose: () => void
}

export default function LogViewer({ open, onClose }: LogViewerProps) {
  const { getLogs, clearLogs, exportLogs, getSessionStats } = useLogger()
  const [logs, setLogs] = useState<any[]>([])
  const [filteredLogs, setFilteredLogs] = useState<any[]>([])
  const [typeFilter, setTypeFilter] = useState("")
  const [levelFilter, setLevelFilter] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [stats, setStats] = useState<any>({})

  useEffect(() => {
    if (open) {
      refreshLogs()
    }
  }, [open])

  useEffect(() => {
    applyFilters()
  }, [logs, typeFilter, levelFilter, searchTerm])

  const refreshLogs = () => {
    const allLogs = getLogs()
    setLogs(allLogs)
    setStats(getSessionStats())
  }

  const applyFilters = () => {
    let filtered = [...logs]

    if (typeFilter) {
      filtered = filtered.filter((log) => log.type === typeFilter)
    }

    if (levelFilter) {
      filtered = filtered.filter((log) => log.level === levelFilter)
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (log) =>
          JSON.stringify(log.data).toLowerCase().includes(searchTerm.toLowerCase()) ||
          log.type.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    setFilteredLogs(filtered)
  }

  const handleExport = () => {
    const exportData = exportLogs()
    const blob = new Blob([exportData], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `url-shortener-logs-${new Date().toISOString().split("T")[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleClearLogs = () => {
    if (window.confirm("Are you sure you want to clear all logs? This action cannot be undone.")) {
      clearLogs()
      refreshLogs()
    }
  }

  const getLevelColor = (level: string) => {
    switch (level) {
      case "error":
        return "error"
      case "warn":
        return "warning"
      case "debug":
        return "info"
      default:
        return "default"
    }
  }

  const uniqueTypes = [...new Set(logs.map((log) => log.type))]
  const uniqueLevels = [...new Set(logs.map((log) => log.level))]

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="h6">System Logs & Analytics</Typography>
          <Box>
            <Button startIcon={<Refresh />} onClick={refreshLogs} size="small">
              Refresh
            </Button>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent>
        {/* Session Stats */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={3}>
            <Card>
              <CardContent sx={{ textAlign: "center", py: 2 }}>
                <Typography variant="h4" color="primary">
                  {stats.totalActions || 0}
                </Typography>
                <Typography variant="caption">Total Actions</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={3}>
            <Card>
              <CardContent sx={{ textAlign: "center", py: 2 }}>
                <Typography variant="h4" color="error">
                  {stats.errorCount || 0}
                </Typography>
                <Typography variant="caption">Errors</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={3}>
            <Card>
              <CardContent sx={{ textAlign: "center", py: 2 }}>
                <Typography variant="h4" color="info">
                  {stats.sessionDuration ? Math.round(stats.sessionDuration / 1000 / 60) : 0}m
                </Typography>
                <Typography variant="caption">Session Time</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={3}>
            <Card>
              <CardContent sx={{ textAlign: "center", py: 2 }}>
                <Typography variant="h4" color="success">
                  {filteredLogs.length}
                </Typography>
                <Typography variant="caption">Filtered Logs</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Filters */}
        <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
          <TextField
            label="Search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            size="small"
            sx={{ minWidth: 200 }}
          />

          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Type</InputLabel>
            <Select value={typeFilter} label="Type" onChange={(e) => setTypeFilter(e.target.value)}>
              <MenuItem value="">All Types</MenuItem>
              {uniqueTypes.map((type) => (
                <MenuItem key={type} value={type}>
                  {type}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Level</InputLabel>
            <Select value={levelFilter} label="Level" onChange={(e) => setLevelFilter(e.target.value)}>
              <MenuItem value="">All Levels</MenuItem>
              {uniqueLevels.map((level) => (
                <MenuItem key={level} value={level}>
                  {level}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* Logs Table */}
        <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell>Timestamp</TableCell>
                <TableCell>Level</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Data</TableCell>
                <TableCell>Session</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <Typography variant="caption">{log.timestamp.toLocaleString()}</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip label={log.level} size="small" color={getLevelColor(log.level) as any} />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight="medium">
                      {log.type}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography
                      variant="caption"
                      sx={{
                        maxWidth: 300,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        display: "block",
                      }}
                    >
                      {JSON.stringify(log.data)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption">{log.sessionId.slice(0, 8)}...</Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClearLogs} startIcon={<Clear />} color="error">
          Clear Logs
        </Button>
        <Button onClick={handleExport} startIcon={<Download />}>
          Export Logs
        </Button>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}
