import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  Button,
  Alert,
  TextField,
  MenuItem,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Warning,
  CheckCircle,
  FilterList,
  Delete,
  MarkEmailRead,
  Refresh
} from '@mui/icons-material';
import { useAlerts } from '../hooks/useAlerts';
import { ALERT_TYPES, ALERT_SEVERITY } from '../utils/constants';

const AlertHistory = () => {
  const { alerts, loading, error, markAsRead, markAllAsRead, clearError } = useAlerts();
  
  const [filter, setFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const getAlertIcon = (type) => {
    switch (type) {
      case ALERT_TYPES.GEOFENCE_EXIT:
        return <Warning color="error" />;
      case ALERT_TYPES.GEOFENCE_ENTER:
        return <CheckCircle color="success" />;
      case ALERT_TYPES.LOW_BATTERY:
        return <Warning color="warning" />;
      default:
        return <Warning color="info" />;
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case ALERT_SEVERITY.CRITICAL:
        return 'error';
      case ALERT_SEVERITY.HIGH:
        return 'warning';
      case ALERT_SEVERITY.MEDIUM:
        return 'info';
      case ALERT_SEVERITY.LOW:
        return 'success';
      default:
        return 'default';
    }
  };

  const filteredAlerts = alerts.filter(alert => {
    // Type filter
    if (filter !== 'all' && alert.type !== filter) return false;
    
    // Severity filter
    if (severityFilter !== 'all' && alert.severity !== severityFilter) return false;
    
    // Search filter
    if (searchTerm && !alert.message.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    
    return true;
  });

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const paginatedAlerts = filteredAlerts.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const unreadCount = alerts.filter(alert => !alert.isRead).length;

  return (
    <Box className="alert-history">
      {/* Header */}
      <Card elevation={2} sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h5" gutterBottom>
                Alert History
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Review and manage all safety alerts and notifications
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {unreadCount > 0 && (
                <Button
                  variant="outlined"
                  startIcon={<MarkEmailRead />}
                  onClick={markAllAsRead}
                >
                  Mark All Read ({unreadCount})
                </Button>
              )}
              <Button
                variant="contained"
                startIcon={<Refresh />}
                onClick={() => window.location.reload()}
              >
                Refresh
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card elevation={2} sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                select
                label="Alert Type"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                size="small"
              >
                <MenuItem value="all">All Types</MenuItem>
                <MenuItem value={ALERT_TYPES.GEOFENCE_ENTER}>Zone Entered</MenuItem>
                <MenuItem value={ALERT_TYPES.GEOFENCE_EXIT}>Zone Exited</MenuItem>
                <MenuItem value={ALERT_TYPES.LOW_BATTERY}>Low Battery</MenuItem>
                <MenuItem value={ALERT_TYPES.DEVICE_OFFLINE}>Device Offline</MenuItem>
              </TextField>
            </Grid>
            
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                select
                label="Severity"
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                size="small"
              >
                <MenuItem value="all">All Severities</MenuItem>
                <MenuItem value={ALERT_SEVERITY.CRITICAL}>Critical</MenuItem>
                <MenuItem value={ALERT_SEVERITY.HIGH}>High</MenuItem>
                <MenuItem value={ALERT_SEVERITY.MEDIUM}>Medium</MenuItem>
                <MenuItem value={ALERT_SEVERITY.LOW}>Low</MenuItem>
              </TextField>
            </Grid>
            
            <Grid item xs={12} sm={12} md={6}>
              <TextField
                fullWidth
                label="Search Alerts"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                size="small"
                placeholder="Search by message or trackee name..."
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={clearError}>
          {error}
        </Alert>
      )}

      {/* Alerts Table */}
      <Card elevation={2}>
        <CardContent sx={{ p: 0 }}>
          <TableContainer component={Paper} elevation={0}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Status</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Message</TableCell>
                  <TableCell>Severity</TableCell>
                  <TableCell>Time</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedAlerts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <Box sx={{ textAlign: 'center', color: 'text.secondary' }}>
                        <FilterList sx={{ fontSize: 48, mb: 2, opacity: 0.5 }} />
                        <Typography variant="body1">
                          No alerts found
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 1 }}>
                          {filter !== 'all' || severityFilter !== 'all' || searchTerm
                            ? 'Try adjusting your filters'
                            : 'No alerts have been triggered yet'
                          }
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedAlerts.map((alert) => (
                    <TableRow 
                      key={alert.id}
                      sx={{ 
                        backgroundColor: alert.isRead ? 'transparent' : 'action.hover',
                        '&:hover': {
                          backgroundColor: 'action.selected'
                        }
                      }}
                    >
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          {getAlertIcon(alert.type)}
                          <Chip
                            label={alert.isRead ? 'Read' : 'Unread'}
                            color={alert.isRead ? 'default' : 'primary'}
                            size="small"
                            sx={{ ml: 1 }}
                          />
                        </Box>
                      </TableCell>
                      
                      <TableCell>
                        <Typography variant="body2" fontWeight="medium">
                          {alert.type === ALERT_TYPES.GEOFENCE_ENTER && 'Zone Entered'}
                          {alert.type === ALERT_TYPES.GEOFENCE_EXIT && 'Zone Exited'}
                          {alert.type === ALERT_TYPES.LOW_BATTERY && 'Low Battery'}
                          {alert.type === ALERT_TYPES.DEVICE_OFFLINE && 'Device Offline'}
                        </Typography>
                      </TableCell>
                      
                      <TableCell>
                        <Typography variant="body2">
                          {alert.message}
                        </Typography>
                        {alert.geofenceName && (
                          <Typography variant="caption" color="text.secondary">
                            Geofence: {alert.geofenceName}
                          </Typography>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        <Chip
                          label={alert.severity}
                          color={getSeverityColor(alert.severity)}
                          size="small"
                        />
                      </TableCell>
                      
                      <TableCell>
                        <Typography variant="body2">
                          {alert.createdAt?.toDate 
                            ? new Date(alert.createdAt.toDate()).toLocaleString()
                            : 'Unknown time'
                          }
                        </Typography>
                      </TableCell>
                      
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          {!alert.isRead && (
                            <Tooltip title="Mark as read">
                              <IconButton
                                size="small"
                                onClick={() => markAsRead(alert.id)}
                                color="primary"
                              >
                                <MarkEmailRead />
                              </IconButton>
                            </Tooltip>
                          )}
                          
                          <Tooltip title="Delete alert">
                            <IconButton size="small" color="error">
                              <Delete />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Pagination */}
          <TablePagination
            rowsPerPageOptions={[5, 10, 25, 50]}
            component="div"
            count={filteredAlerts.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </CardContent>
      </Card>

      {/* Stats Summary */}
      <Grid container spacing={2} sx={{ mt: 2 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Paper elevation={1} sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" color="primary" fontWeight="bold">
              {alerts.length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total Alerts
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper elevation={1} sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" color="error" fontWeight="bold">
              {alerts.filter(a => a.severity === ALERT_SEVERITY.CRITICAL).length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Critical Alerts
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper elevation={1} sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" color="warning" fontWeight="bold">
              {unreadCount}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Unread Alerts
            </Typography>
          </Paper>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Paper elevation={1} sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" color="success" fontWeight="bold">
              {alerts.filter(a => a.type === ALERT_TYPES.GEOFENCE_ENTER).length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Safe Entries
            </Typography>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AlertHistory;