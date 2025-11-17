import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  Avatar,
  Chip,
  Alert,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Divider,
  Menu,
  MenuItem,
  Switch,
  FormControlLabel
} from '@mui/material';
import {
  Add,
  MoreVert,
  Edit,
  Delete,
  Person,
  LocationOn,
  Warning,
  CheckCircle
} from '@mui/icons-material';

const TrackeeManagement = () => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedTrackee, setSelectedTrackee] = useState(null);
  
  // Mock data - replace with actual data from your backend
  const [trackees, setTrackees] = useState([
    {
      id: '1',
      name: 'Sarah Johnson',
      type: 'child',
      deviceId: 'device-123',
      isActive: true,
      lastLocation: { lat: 40.7128, lng: -74.0060 },
      lastUpdate: new Date('2024-01-15T10:30:00'),
      batteryLevel: 85
    },
    {
      id: '2',
      name: 'Michael Chen',
      type: 'elderly',
      deviceId: 'device-456',
      isActive: false,
      lastLocation: { lat: 40.7589, lng: -73.9851 },
      lastUpdate: new Date('2024-01-14T15:45:00'),
      batteryLevel: 45
    }
  ]);

  const [formData, setFormData] = useState({
    name: '',
    type: 'child',
    deviceId: '',
    isActive: true
  });

  const handleOpenDialog = (trackee = null) => {
    if (trackee) {
      setSelectedTrackee(trackee);
      setFormData({
        name: trackee.name,
        type: trackee.type,
        deviceId: trackee.deviceId,
        isActive: trackee.isActive
      });
    } else {
      setSelectedTrackee(null);
      setFormData({
        name: '',
        type: 'child',
        deviceId: '',
        isActive: true
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedTrackee(null);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (selectedTrackee) {
      // Update existing trackee
      setTrackees(prev => prev.map(t => 
        t.id === selectedTrackee.id 
          ? { ...t, ...formData }
          : t
      ));
    } else {
      // Add new trackee
      const newTrackee = {
        id: Date.now().toString(),
        ...formData,
        lastLocation: { lat: 0, lng: 0 },
        lastUpdate: new Date(),
        batteryLevel: 100
      };
      setTrackees(prev => [...prev, newTrackee]);
    }
    
    handleCloseDialog();
  };

  const handleMenuOpen = (event, trackee) => {
    setMenuAnchor(event.currentTarget);
    setSelectedTrackee(trackee);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setSelectedTrackee(null);
  };

  const handleDelete = () => {
    if (selectedTrackee) {
      setTrackees(prev => prev.filter(t => t.id !== selectedTrackee.id));
      handleMenuClose();
    }
  };

  const handleToggleActive = () => {
    if (selectedTrackee) {
      setTrackees(prev => prev.map(t => 
        t.id === selectedTrackee.id 
          ? { ...t, isActive: !t.isActive }
          : t
      ));
      handleMenuClose();
    }
  };

  const getStatusColor = (trackee) => {
    if (!trackee.isActive) return 'default';
    const minutesSinceUpdate = (new Date() - trackee.lastUpdate) / (1000 * 60);
    if (minutesSinceUpdate > 60) return 'error';
    if (minutesSinceUpdate > 15) return 'warning';
    return 'success';
  };

  const getStatusText = (trackee) => {
    if (!trackee.isActive) return 'Inactive';
    const minutesSinceUpdate = (new Date() - trackee.lastUpdate) / (1000 * 60);
    if (minutesSinceUpdate > 60) return 'Offline';
    if (minutesSinceUpdate > 15) return 'No Recent Data';
    return 'Online';
  };

  const getBatteryColor = (level) => {
    if (level > 70) return 'success';
    if (level > 30) return 'warning';
    return 'error';
  };

  return (
    <Box className="trackee-management">
      {/* Header */}
      <Card elevation={2} sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h5" gutterBottom>
                Trackee Management
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Manage people you are monitoring and their devices
              </Typography>
            </Box>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenDialog()}
            >
              Add Trackee
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Trackees List */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card elevation={2}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Trackees ({trackees.length})
              </Typography>
              
              <List>
                {trackees.map((trackee) => (
                  <React.Fragment key={trackee.id}>
                    <ListItem>
                      <ListItemAvatar>
                        <Avatar className={`avatar-${getStatusColor(trackee)}`}>
                          <Person />
                        </Avatar>
                      </ListItemAvatar>
                      
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="subtitle1">
                              {trackee.name}
                            </Typography>
                            <Chip
                              label={trackee.type}
                              size="small"
                              variant="outlined"
                            />
                          </Box>
                        }
                        secondary={
                          <Box sx={{ mt: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                              <Chip
                                label={getStatusText(trackee)}
                                color={getStatusColor(trackee)}
                                size="small"
                              />
                              <Chip
                                icon={<Warning />}
                                label={`${trackee.batteryLevel}%`}
                                color={getBatteryColor(trackee.batteryLevel)}
                                size="small"
                                variant="outlined"
                              />
                            </Box>
                            <Typography variant="caption" color="text.secondary">
                              Last update: {trackee.lastUpdate.toLocaleString()}
                            </Typography>
                            <br />
                            <Typography variant="caption" color="text.secondary">
                              Device: {trackee.deviceId}
                            </Typography>
                          </Box>
                        }
                      />
                      
                      <ListItemSecondaryAction>
                        <IconButton
                          edge="end"
                          onClick={(e) => handleMenuOpen(e, trackee)}
                        >
                          <MoreVert />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                    <Divider />
                  </React.Fragment>
                ))}
                
                {trackees.length === 0 && (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Person sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                    <Typography variant="body1" color="text.secondary">
                      No trackees added yet
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      Add your first trackee to start monitoring
                    </Typography>
                  </Box>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Statistics Panel */}
        <Grid item xs={12} md={6}>
          <Card elevation={2} sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Statistics
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Box sx={{ textAlign: 'center', p: 2 }}>
                    <Typography variant="h4" color="primary" fontWeight="bold">
                      {trackees.filter(t => t.isActive).length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Active
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={6}>
                  <Box sx={{ textAlign: 'center', p: 2 }}>
                    <Typography variant="h4" color="text.secondary" fontWeight="bold">
                      {trackees.filter(t => !t.isActive).length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Inactive
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={6}>
                  <Box sx={{ textAlign: 'center', p: 2 }}>
                    <Typography variant="h4" color="success.main" fontWeight="bold">
                      {trackees.filter(t => getStatusColor(t) === 'success').length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Online
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={6}>
                  <Box sx={{ textAlign: 'center', p: 2 }}>
                    <Typography variant="h4" color="warning.main" fontWeight="bold">
                      {trackees.filter(t => getStatusColor(t) === 'warning').length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Warning
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card elevation={2}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button
                  variant="outlined"
                  startIcon={<LocationOn />}
                  fullWidth
                  sx={{ justifyContent: 'flex-start' }}
                >
                  Refresh All Locations
                </Button>
                
                <Button
                  variant="outlined"
                  startIcon={<CheckCircle />}
                  fullWidth
                  sx={{ justifyContent: 'flex-start' }}
                >
                  Check Device Status
                </Button>
                
                <Button
                  variant="outlined"
                  startIcon={<Warning />}
                  fullWidth
                  sx={{ justifyContent: 'flex-start' }}
                >
                  Test Alert System
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Trackee Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => { handleOpenDialog(selectedTrackee); handleMenuClose(); }}>
          <Edit sx={{ mr: 1 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={handleToggleActive}>
          <Switch
            size="small"
            checked={selectedTrackee?.isActive || false}
            onChange={handleToggleActive}
          />
          {selectedTrackee?.isActive ? 'Deactivate' : 'Activate'}
        </MenuItem>
        <MenuItem onClick={handleDelete} sx={{ color: 'error.main' }}>
          <Delete sx={{ mr: 1 }} />
          Delete
        </MenuItem>
      </Menu>

      {/* Add/Edit Dialog */}
      <Dialog 
        open={dialogOpen} 
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {selectedTrackee ? 'Edit Trackee' : 'Add New Trackee'}
        </DialogTitle>
        
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Full Name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  select
                  label="Type"
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  required
                >
                  <MenuItem value="child">Child</MenuItem>
                  <MenuItem value="elderly">Elderly</MenuItem>
                  <MenuItem value="special_needs">Special Needs</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </TextField>
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Device ID"
                  name="deviceId"
                  value={formData.deviceId}
                  onChange={handleInputChange}
                  required
                  helperText="Unique identifier for the tracking device"
                />
              </Grid>
              
              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      name="isActive"
                      checked={formData.isActive}
                      onChange={handleInputChange}
                    />
                  }
                  label="Active Monitoring"
                />
              </Grid>
            </Grid>
          </DialogContent>

          <DialogActions>
            <Button onClick={handleCloseDialog}>
              Cancel
            </Button>
            <Button type="submit" variant="contained">
              {selectedTrackee ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default TrackeeManagement;