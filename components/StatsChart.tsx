"use client"

import { Box, Paper, Typography, Grid, Card, CardContent, List, ListItem, ListItemText, Chip } from "@mui/material"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"

interface StatsChartProps {
  analytics: {
    shortCode: string
    totalClicks: number
    uniqueClicks: number
    clicksByDay: Record<string, number>
    clicksByHour: Record<string, number>
    topReferrers: Record<string, number>
    clickEvents: Array<{
      timestamp: Date
      referrer: string
      location: string
    }>
  }
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8"]

export default function StatsChart({ analytics }: StatsChartProps) {
  // Prepare daily clicks data
  const dailyData = Object.entries(analytics.clicksByDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7) // Last 7 days
    .map(([date, clicks]) => ({
      date: new Date(date).toLocaleDateString(),
      clicks,
    }))

  // Prepare hourly data
  const hourlyData = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${hour}:00`,
    clicks: analytics.clicksByHour[hour.toString()] || 0,
  }))

  // Prepare referrer data
  const referrerData = Object.entries(analytics.topReferrers)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([referrer, clicks]) => ({
      name: referrer === "Direct" ? "Direct" : referrer,
      value: clicks,
    }))

  return (
    <Box sx={{ mt: 3 }}>
      <Grid container spacing={3}>
        {/* Summary Cards */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ textAlign: "center" }}>
              <Typography variant="h4" color="primary">
                {analytics.totalClicks}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total Clicks
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ textAlign: "center" }}>
              <Typography variant="h4" color="secondary">
                {analytics.uniqueClicks}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Unique Visitors
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ textAlign: "center" }}>
              <Typography variant="h4" color="success.main">
                {analytics.uniqueClicks > 0 ? (analytics.totalClicks / analytics.uniqueClicks).toFixed(1) : "0"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Avg Clicks/Visitor
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Daily Clicks Chart */}
        {dailyData.length > 0 && (
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Daily Clicks (Last 7 Days)
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="clicks" fill="#1976d2" />
                </BarChart>
              </ResponsiveContainer>
            </Paper>
          </Grid>
        )}

        {/* Top Referrers */}
        {referrerData.length > 0 && (
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>
                Top Referrers
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={referrerData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {referrerData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Paper>
          </Grid>
        )}

        {/* Hourly Distribution */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Clicks by Hour of Day
            </Typography>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="clicks" fill="#00C49F" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Recent Activity */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Recent Activity
            </Typography>
            <List>
              {analytics.clickEvents.slice(0, 10).map((event, index) => (
                <ListItem key={index} divider>
                  <ListItemText
                    primary={`Click from ${event.referrer === "" ? "Direct" : event.referrer}`}
                    secondary={`${event.timestamp.toLocaleString()} • ${event.location}`}
                  />
                  <Chip label="Click" size="small" color="primary" />
                </ListItem>
              ))}
              {analytics.clickEvents.length === 0 && (
                <ListItem>
                  <ListItemText primary="No clicks yet" secondary="Share your link to start tracking clicks" />
                </ListItem>
              )}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  )
}
