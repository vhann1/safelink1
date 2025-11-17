import React, { useState, useRef } from 'react';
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
  Switch,
  FormControlLabel,
  Alert,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  Slider
} from '@mui/material';
import {
  Add,
  MoreVert,
  Edit,
  Delete,
  Fence,
  LocationOn,
  MyLocation
} from '@mui/icons-material';
import { useGeofences } from '../hooks/useGeofences';
import MapComponent from './MapComponent';

const GeofenceManager = () => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGeofence, setEditingGeofence] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedGeofence, setSelectedGeofence] = useState(null);
  const [mapCenter, setMapCenter] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [radius, setRadius] = useState(100);
  const mapRef = useRef();
  
  const { 
    geofences, 
    loading, 
    error, 
    createGeofence, 
    updateGeofence, 
    deleteGeofence,
    toggleGeofence,
    clearError 
  } = useGeofences();

  const [formData, setFormData] = useState({
    name: '',
    alertType: 'exit',
    isActive: true,
    dwellTime: '30'
  });

  const handleOpenDialog = (geofence = null) => {
    if (geofence) {
      setEditingGeofence(geofence);
      setFormData({
        name: geofence.name,
        alertType: geofence.alertType,
        isActive: geofence.isActive,
        dwellTime: geofence.dwellTime?.toString() || '30'
      });
      setSelectedLocation({ lat: geofence.latitude, lng: geofence.longitude });
      setRadius(geofence.radius);
      setMapCenter({ lat: geofence.latitude, lng: geofence.longitude });
    } else {
      setEditingGeofence(null);
      setFormData({
        name: '',
        alertType: 'exit',
        isActive: true,
        dwellTime: '30'
      });
      setSelectedLocation(null);
      setRadius(100);
      
      // Try to get user's current location for default map center
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const userLocation = {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            };
            setMapCenter(userLocation);
            setSelectedLocation(userLocation); // Auto-select user location
          },
          (error) => {
            console.log('Geolocation error:', error);
            // Default center
            const defaultLocation = { lat: 40.7128, lng: -74.0060 };
            setMapCenter(defaultLocation);
            setSelectedLocation(defaultLocation);
          }
        );
      } else {
        const defaultLocation = { lat: 40.7128, lng: -74.0060 };
        setMapCenter(defaultLocation);
        setSelectedLocation(defaultLocation);
      }
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingGeofence(null);
    setSelectedLocation(null);
    clearError();
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleMapClick = (location) => {
    console.log('Map clicked:', location);
    setSelectedLocation(location);
    
    // Center map on clicked location
    if (mapRef.current && mapRef.current.setView) {
      mapRef.current.setView([location.lat, location.lng], 15);
    }
  };

  const handleRadiusChange = (event, newValue) => {
    setRadius(newValue);
  };

  const handleUseCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setSelectedLocation(userLocation);
          setMapCenter(userLocation);
          
          // Center map on current location
          if (mapRef.current && mapRef.current.setView) {
            mapRef.current.setView([userLocation.lat, userLocation.lng], 15);
          }
        },
        (error) => {
          console.log('Geolocation error:', error);
          alert('Unable to get your current location. Please allow location access or click on the map.');
        }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedLocation) {
      alert('Please select a location on the map first.');
      return;
    }

    try {
      const geofenceData = {
        name: formData.name,
        latitude: selectedLocation.lat,
        longitude: selectedLocation.lng,
        radius: radius,
        alertType: formData.alertType,
        isActive: formData.isActive,
        dwellTime: parseInt(formData.dwellTime)
      };

      if (editingGeofence) {
        await updateGeofence(editingGeofence.id, geofenceData);
      } else {
        await createGeofence(geofenceData);
      }

      handleCloseDialog();
    } catch (error) {
      // Error handled by context
    }
  };

  const handleMenuOpen = (event, geofence) => {
    setMenuAnchor(event.currentTarget);
    setSelectedGeofence(geofence);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setSelectedGeofence(null);
  };

  const handleToggleActive = async () => {
    if (selectedGeofence) {
      await toggleGeofence(selectedGeofence.id, !selectedGeofence.isActive);
      handleMenuClose();
    }
  };

  const handleDelete = async () => {
    if (selectedGeofence) {
      if (window.confirm(`Are you sure you want to delete "${selectedGeofence.name}"?`)) {
        await deleteGeofence(selectedGeofence.id);
      }
      handleMenuClose();
    }
  };

  const handleEdit = () => {
    if (selectedGeofence) {
      handleOpenDialog(selectedGeofence);
      handleMenuClose();
    }
  };

  const handleGeofenceClick = (geofence) => {
    setSelectedGeofence(geofence);
  };

  return (
    <Box className="geofence-manager">
      {/* Header */}
      <Card elevation={2} sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Typography variant="h5" gutterBottom>
                Geofence Management
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Click on the map to create virtual boundaries for location monitoring
              </Typography>
            </Box>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenDialog()}
            >
              Add Geofence
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        {/* Geofences List */}
        <Grid item xs={12} md={5}>
          <Card elevation={2}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Your Geofences ({geofences.length})
              </Typography>
              
              {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={clearError}>
                  {error}
                </Alert>
              )}

              <List>
                {geofences.map((geofence) => (
                  <React.Fragment key={geofence.id}>
                    <ListItem>
                      <Box sx={{ flex: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          <Fence sx={{ mr: 1, color: 'primary.main' }} />
                          <ListItemText
                            primary={geofence.name}
                            secondary={
                              <Box>
                                <Typography variant="body2" component="span">
                                  {geofence.radius}m radius • {geofence.alertType} alerts
                                </Typography>
                                <br />
                                <Typography variant="caption" color="text.secondary">
                                  Lat: {geofence.latitude.toFixed(6)}, Lng: {geofence.longitude.toFixed(6)}
                                </Typography>
                              </Box>
                            }
                          />
                        </Box>
                        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                          <Chip
                            label={geofence.isActive ? 'Active' : 'Inactive'}
                            color={geofence.isActive ? 'success' : 'default'}
                            size="small"
                          />
                          <Chip
                            label={geofence.alertType}
                            variant="outlined"
                            size="small"
                          />
                        </Box>
                      </Box>
                      <ListItemSecondaryAction>
                        <IconButton
                          edge="end"
                          onClick={(e) => handleMenuOpen(e, geofence)}
                        >
                          <MoreVert />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                    <Divider />
                  </React.Fragment>
                ))}
                
                {geofences.length === 0 && !loading && (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Fence sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                    <Typography variant="body1" color="text.secondary">
                      No geofences created yet
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      Click "Add Geofence" to create your first virtual boundary
                    </Typography>
                  </Box>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Map Preview */}
        <Grid item xs={12} md={7}>
          <MapComponent
            height="500px"
            showGeofences={true}
            interactive={true}
            onGeofenceClick={handleGeofenceClick}
            ref={mapRef}
          />
        </Grid>
      </Grid>

      {/* Geofence Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleEdit}>
          <Edit sx={{ mr: 1 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={handleToggleActive}>
          <Switch
            size="small"
            checked={selectedGeofence?.isActive || false}
            onChange={handleToggleActive}
          />
          {selectedGeofence?.isActive ? 'Deactivate' : 'Activate'}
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
        maxWidth="lg"
        fullWidth
        sx={{ 
          '& .MuiDialog-paper': { 
            height: '80vh',
            maxHeight: '700px'
          } 
        }}
      >
        <DialogTitle>
          {editingGeofence ? 'Edit Geofence' : 'Create New Geofence'}
        </DialogTitle>
        
        <form onSubmit={handleSubmit}>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
            {error && (
              <Alert severity="error">
                {error}
              </Alert>
            )}

            <Grid container spacing={3} sx={{ flex: 1, minHeight: '400px' }}>
              {/* Form Controls */}
              <Grid item xs={12} md={4}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, height: '100%' }}>
                  <TextField
                    fullWidth
                    label="Geofence Name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    placeholder="Home, School, Work..."
                  />
                  
                  <TextField
                    fullWidth
                    select
                    label="Alert Type"
                    name="alertType"
                    value={formData.alertType}
                    onChange={handleInputChange}
                  >
                    <MenuItem value="enter">Enter Zone</MenuItem>
                    <MenuItem value="exit">Exit Zone</MenuItem>
                    <MenuItem value="both">Both Enter & Exit</MenuItem>
                  </TextField>

                  <Box>
                    <Typography gutterBottom>
                      Radius: {radius}m
                    </Typography>
                    <Slider
                      value={radius}
                      onChange={handleRadiusChange}
                      min={50}
                      max={1000}
                      step={10}
                      valueLabelDisplay="auto"
                      valueLabelFormat={(value) => `${value}m`}
                      sx={{ mt: 2 }}
                    />
                  </Box>

                  <TextField
                    fullWidth
                    label="Dwell Time (seconds)"
                    name="dwellTime"
                    type="number"
                    value={formData.dwellTime}
                    onChange={handleInputChange}
                    inputProps={{ min: "0", max: "300" }}
                    helperText="Time before triggering alert"
                  />

                  <FormControlLabel
                    control={
                      <Switch
                        name="isActive"
                        checked={formData.isActive}
                        onChange={handleInputChange}
                      />
                    }
                    label="Active"
                  />

                  <Button
                    startIcon={<MyLocation />}
                    onClick={handleUseCurrentLocation}
                    variant="outlined"
                    fullWidth
                    sx={{ mt: 1 }}
                  >
                    Use My Current Location
                  </Button>

                  {selectedLocation && (
                    <Alert severity="success">
                      <Typography variant="body2">
                        Location selected:
                      </Typography>
                      <Typography variant="caption">
                        Lat: {selectedLocation.lat.toFixed(6)}
                        <br />
                        Lng: {selectedLocation.lng.toFixed(6)}
                      </Typography>
                    </Alert>
                  )}

                  {!selectedLocation && (
                    <Alert severity="info">
                      Click on the map to select a location for your geofence
                    </Alert>
                  )}
                </Box>
              </Grid>

              {/* Map */}
              <Grid item xs={12} md={8}>
                <Box sx={{ height: '100%', minHeight: '400px' }}>
                  <Typography variant="h6" gutterBottom>
                    Select Location on Map
                  </Typography>
                  <Box sx={{ 
                    height: 'calc(100% - 40px)', 
                    border: '2px dashed #e0e0e0', 
                    borderRadius: 1, 
                    overflow: 'hidden',
                    backgroundColor: '#fafafa'
                  }}>
                    <MapComponent
                      height="100%"
                      interactive={true}
                      onClick={handleMapClick}
                      center={mapCenter}
                      selectedLocation={selectedLocation}
                      selectedRadius={radius}
                      showGeofences={false}
                      showControls={false}
                      ref={mapRef}
                    />
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                    Click anywhere on the map to set the geofence center
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </DialogContent>

          <DialogActions>
            <Button onClick={handleCloseDialog}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              variant="contained"
              disabled={loading || !selectedLocation}
            >
              {loading ? 'Saving...' : (editingGeofence ? 'Update' : 'Create')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default GeofenceManager;