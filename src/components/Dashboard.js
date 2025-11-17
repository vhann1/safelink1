import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  Button,
  Alert,
  CircularProgress,
  Paper
} from '@mui/material';
import {
  LocationOn,
  Warning,
  CheckCircle,
  Group,
  Fence,
  Notifications
} from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { useAlerts } from '../hooks/useAlerts';
import { useGeofences } from '../hooks/useGeofences';
import MapComponent from './MapComponent';
import '../styles/components/Dashboard.css';

const Dashboard = () => {
  const { userProfile } = useAuth();
  const { alerts, unreadCount, markAllAsRead } = useAlerts();
  const { geofences, loading: geofencesLoading } = useGeofences();
  
  const [stats, setStats] = useState({
    activeGeofences: 0,
    totalAlerts: 0,
    criticalAlerts: 0,
    activeTrackees: 0
  });

  useEffect(() => {
    // Calculate stats
    const activeGeofences = geofences.filter(geo => geo.isActive).length;
    const totalAlerts = alerts.length;
    const criticalAlerts = alerts.filter(alert => 
      alert.severity === 'high' || alert.severity === 'critical'
    ).length;

    setStats({
      activeGeofences,
      totalAlerts,
      criticalAlerts,
      activeTrackees: 2 // Mock data - you'd get this from your trackees
    });
  }, [geofences, alerts]);

  const StatCard = ({ icon, title, value, subtitle, color = 'primary' }) => (
    <Card className="stat-card" elevation={2}>
      <CardContent>
        <Box className="stat-header">
          <Box className={`stat-icon stat-icon-${color}`}>
            {icon}
          </Box>
          <Typography variant="h4" component="div" className="stat-value">
            {value}
          </Typography>
        </Box>
        <Typography variant="h6" className="stat-title">
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" className="stat-subtitle">
          {subtitle}
        </Typography>
      </CardContent>
    </Card>
  );

  const RecentAlertItem = ({ alert }) => (
    <Box className="alert-item">
      <Box className="alert-icon-container">
        <Warning className="alert-icon" />
      </Box>
      <Box className="alert-content">
        <Typography variant="body2" className="alert-message">
          {alert.message}
        </Typography>
        <Typography variant="caption" className="alert-time">
          {alert.createdAt?.toDate ? new Date(alert.createdAt.toDate()).toLocaleString() : 'Recent'}
        </Typography>
      </Box>
      <Chip 
        label={alert.severity} 
        size="small"
        color={
          alert.severity === 'critical' ? 'error' :
          alert.severity === 'high' ? 'warning' : 'info'
        }
      />
    </Box>
  );

  return (
    <Box className="dashboard-container">
      {/* Welcome Section */}
      <Paper elevation={0} className="welcome-section">
        <Box className="welcome-content">
          <Typography variant="h4" className="welcome-title">
            Welcome back{userProfile?.name ? `, ${userProfile.name}` : ''}!
          </Typography>
          <Typography variant="body1" className="welcome-subtitle">
            Here's what's happening with your monitored areas.
          </Typography>
        </Box>
        {unreadCount > 0 && (
          <Button 
            variant="contained" 
            onClick={markAllAsRead}
            className="mark-read-btn"
          >
            Mark all as read
          </Button>
        )}
      </Paper>

      {/* Stats Grid */}
      <Grid container spacing={3} className="stats-grid">
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<Fence />}
            title="Active Geofences"
            value={stats.activeGeofences}
            subtitle="Monitored areas"
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<Group />}
            title="Trackees"
            value={stats.activeTrackees}
            subtitle="People being monitored"
            color="secondary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<Notifications />}
            title="Total Alerts"
            value={stats.totalAlerts}
            subtitle="This month"
            color="warning"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<Warning />}
            title="Critical Alerts"
            value={stats.criticalAlerts}
            subtitle="Require attention"
            color="error"
          />
        </Grid>
      </Grid>

      {/* Main Content Grid */}
      <Grid container spacing={3} className="main-content-grid">
        {/* Map Section */}
        <Grid item xs={12} lg={8}>
          <Card elevation={2} className="map-card">
            <CardContent>
              <Typography variant="h6" gutterBottom className="section-title">
                Live Location Overview
              </Typography>
              <Box className="map-container">
                <MapComponent 
                  height="400px"
                  showGeofences={true}
                  interactive={true}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Alerts Section */}
        <Grid item xs={12} lg={4}>
          <Card elevation={2} className="alerts-card">
            <CardContent>
              <Box className="alerts-header">
                <Typography variant="h6" className="section-title">
                  Recent Alerts
                </Typography>
                <Chip 
                  label={unreadCount} 
                  color="error" 
                  size="small"
                  className="unread-badge"
                />
              </Box>

              <Box className="alerts-list">
                {alerts.length === 0 ? (
                  <Box className="no-alerts">
                    <CheckCircle className="no-alerts-icon" />
                    <Typography variant="body2" color="text.secondary">
                      No recent alerts
                    </Typography>
                  </Box>
                ) : (
                  alerts.slice(0, 5).map((alert) => (
                    <RecentAlertItem key={alert.id} alert={alert} />
                  ))
                )}
              </Box>

              {alerts.length > 5 && (
                <Button 
                  fullWidth 
                  variant="outlined" 
                  className="view-all-btn"
                >
                  View All Alerts
                </Button>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* System Status */}
      <Card elevation={2} className="status-card">
        <CardContent>
          <Typography variant="h6" gutterBottom className="section-title">
            System Status
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <Box className="status-item">
                <LocationOn color="success" />
                <Typography variant="body2">Location Services</Typography>
                <Chip label="Active" color="success" size="small" />
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Box className="status-item">
                <Notifications color="success" />
                <Typography variant="body2">Push Notifications</Typography>
                <Chip label="Active" color="success" size="small" />
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Box className="status-item">
                <Fence color={stats.activeGeofences > 0 ? "success" : "warning"} />
                <Typography variant="body2">Geofence Monitoring</Typography>
                <Chip 
                  label={stats.activeGeofences > 0 ? "Active" : "Inactive"} 
                  color={stats.activeGeofences > 0 ? "success" : "warning"} 
                  size="small" 
                />
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Box className="status-item">
                <CheckCircle color="success" />
                <Typography variant="body2">System Health</Typography>
                <Chip label="Optimal" color="success" size="small" />
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Loading State */}
      {geofencesLoading && (
        <Box className="loading-overlay">
          <CircularProgress />
          <Typography variant="body2" sx={{ mt: 2 }}>
            Loading dashboard data...
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default Dashboard;