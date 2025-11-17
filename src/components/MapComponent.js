import React, { useEffect, useRef, forwardRef, useImperativeHandle, useState } from 'react';
import { Box, Card, CardContent, Typography, CircularProgress, Button } from '@mui/material';
import { useGeofences } from '../hooks/useGeofences';
import { useLocation } from '../hooks/useLocation';
import { MyLocation, ZoomIn, ZoomOut } from '@mui/icons-material';

const MapComponent = forwardRef(({ 
  height = '400px', 
  showGeofences = true,
  interactive = true,
  onClick,
  center,
  selectedLocation,
  selectedRadius,
  showControls = true,
  onGeofenceClick
}, ref) => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const leafletRef = useRef(null);
  const circlesRef = useRef([]);
  const [mapReady, setMapReady] = useState(false);

  const { geofences } = useGeofences();
  const { currentLocation, getCurrentPosition } = useLocation();

  useImperativeHandle(ref, () => ({
    setView: (center, zoom = 15) => {
      if (mapRef.current) {
        mapRef.current.setView(center, zoom);
      }
    },
    centerOnUser: () => {
      if (mapRef.current && currentLocation) {
        mapRef.current.setView([currentLocation.latitude, currentLocation.longitude], 15);
      }
    },
    getMap: () => mapRef.current
  }));

  // Initialize map with user's location
  useEffect(() => {
    if (typeof window !== 'undefined' && mapContainerRef.current && !mapRef.current) {
      const L = require('leaflet');

      // Get initial center - prefer user location, fallback to default
      let initialCenter = [40.7128, -74.0060]; // NYC fallback
      let initialZoom = 13;

      if (center) {
        initialCenter = [center.lat, center.lng];
        initialZoom = 15;
      } else if (currentLocation) {
        initialCenter = [currentLocation.latitude, currentLocation.longitude];
        initialZoom = 15;
      }

      console.log('🗺️ Map starting at:', initialCenter);

      // Initialize map
      const map = L.map(mapContainerRef.current, {
        center: initialCenter,
        zoom: initialZoom,
        scrollWheelZoom: interactive,
        zoomControl: false, // We'll add custom controls
        dragging: interactive
      });

      // Add tile layer
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);

      // Add custom zoom control
      if (interactive) {
        L.control.zoom({
          position: 'topright'
        }).addTo(map);
      }

      mapRef.current = map;
      leafletRef.current = L;
      setMapReady(true);

      // Handle map clicks
      if (onClick) {
        map.on('click', function(e) {
          onClick({ lat: e.latlng.lat, lng: e.latlng.lng });
        });
      }

      // Force map to resize and render
      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Auto-center on user when location is available
  useEffect(() => {
    if (mapRef.current && currentLocation && !center) {
      console.log('🗺️ Auto-centering on user location:', currentLocation);
      mapRef.current.setView([currentLocation.latitude, currentLocation.longitude], 15);
    }
  }, [currentLocation, center]);

  // Update map when center prop changes
  useEffect(() => {
    if (mapRef.current && center) {
      mapRef.current.setView([center.lat, center.lng], 15);
    }
  }, [center]);

  // Draw geofences on the map
  useEffect(() => {
    if (!mapRef.current || !leafletRef.current || !showGeofences || !mapReady) return;

    const map = mapRef.current;
    const L = leafletRef.current;

    // Clear existing geofence circles
    circlesRef.current.forEach(circle => {
      if (map.hasLayer(circle)) {
        map.removeLayer(circle);
      }
    });
    circlesRef.current = [];

    // Add geofence circles
    geofences.forEach(geofence => {
      const circle = L.circle([geofence.latitude, geofence.longitude], {
        radius: geofence.radius,
        color: geofence.alertType === 'exit' ? '#ef4444' : '#10b981',
        fillColor: geofence.alertType === 'exit' ? '#ef4444' : '#10b981',
        fillOpacity: 0.3,
        weight: 3,
        opacity: 0.8
      }).addTo(map);

      // Add popup
      circle.bindPopup(`
        <div style="padding: 8px; min-width: 200px;">
          <h3 style="margin: 0 0 8px 0; color: #333;">${geofence.name}</h3>
          <p style="margin: 4px 0;"><strong>Radius:</strong> ${geofence.radius}m</p>
          <p style="margin: 4px 0;"><strong>Type:</strong> ${geofence.alertType}</p>
          <p style="margin: 4px 0;"><strong>Status:</strong> ${geofence.isActive ? 'Active' : 'Inactive'}</p>
        </div>
      `);

      // Add click handler
      circle.on('click', () => {
        if (onGeofenceClick) {
          onGeofenceClick(geofence);
        }
      });

      circlesRef.current.push(circle);
    });

    // Force map update
    map.invalidateSize();
  }, [geofences, showGeofences, onGeofenceClick, mapReady]);

  // Update selected location and radius
  useEffect(() => {
    if (!mapRef.current || !leafletRef.current || !mapReady) return;

    const map = mapRef.current;
    const L = leafletRef.current;

    // Clear existing selected markers and circles
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker && layer._icon?.className?.includes('selected-marker')) {
        map.removeLayer(layer);
      }
      if (layer instanceof L.Circle && layer.options.dashArray === '5,5') {
        map.removeLayer(layer);
      }
    });

    // Add selected location marker
    if (selectedLocation) {
      const selectedMarker = L.marker([selectedLocation.lat, selectedLocation.lng], {
        icon: L.divIcon({
          html: `
            <div style="
              background-color: #8b5cf6;
              width: 20px;
              height: 20px;
              border-radius: 50%;
              border: 3px solid white;
              box-shadow: 0 2px 8px rgba(139, 92, 246, 0.5);
            "></div>
          `,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
          className: 'selected-marker'
        })
      }).addTo(map);

      // Add radius circle
      if (selectedRadius) {
        L.circle([selectedLocation.lat, selectedLocation.lng], {
          radius: selectedRadius,
          color: '#8b5cf6',
          fillColor: '#8b5cf6',
          fillOpacity: 0.2,
          weight: 3,
          opacity: 0.8,
          dashArray: '5, 5'
        }).addTo(map);
      }
    }

    map.invalidateSize();
  }, [selectedLocation, selectedRadius, mapReady]);

  // Ensure map resizes when container changes
  useEffect(() => {
    if (mapRef.current && mapReady) {
      setTimeout(() => {
        mapRef.current.invalidateSize();
      }, 300);
    }
  }, [height, mapReady]);

  const handleCenterOnUser = () => {
    if (currentLocation && mapRef.current) {
      mapRef.current.setView([currentLocation.latitude, currentLocation.longitude], 15);
    } else {
      getCurrentPosition().then(location => {
        if (location && mapRef.current) {
          mapRef.current.setView([location.latitude, location.longitude], 15);
        }
      });
    }
  };

  const handleZoomIn = () => {
    if (mapRef.current) {
      mapRef.current.zoomIn();
    }
  };

  const handleZoomOut = () => {
    if (mapRef.current) {
      mapRef.current.zoomOut();
    }
  };

  return (
    <Card className="map-container" elevation={2} sx={{ width: '100%', position: 'relative' }}>
      <CardContent sx={{ p: 0, width: '100%' }}>
        {showControls && (
          <Box sx={{ p: 2, pb: 1 }}>
            <Typography variant="h6">
              Location Map {currentLocation && `- Your Location`}
            </Typography>
          </Box>
        )}
        
        <Box 
          ref={mapContainerRef}
          sx={{ 
            height: height,
            width: '100%',
            borderRadius: showControls ? '0 0 8px 8px' : '8px',
            overflow: 'hidden',
            backgroundColor: '#f5f5f5',
            minHeight: '300px'
          }}
        >
          {/* Fallback loading text */}
          {!mapReady && (
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              height: '100%',
              flexDirection: 'column',
              gap: 2
            }}>
              <CircularProgress size={24} />
              <Typography variant="body2" color="text.secondary">
                Loading map...
                {currentLocation && ` (Found your location!)`}
              </Typography>
            </Box>
          )}
        </Box>

        {/* Custom Map Controls */}
        {interactive && mapReady && (
          <Box sx={{ 
            position: 'absolute', 
            top: showControls ? 70 : 10, 
            right: 10, 
            display: 'flex', 
            flexDirection: 'column',
            gap: 1,
            zIndex: 1000
          }}>
            <Button
              variant="contained"
              size="small"
              onClick={handleCenterOnUser}
              sx={{ 
                minWidth: 'auto', 
                width: 40, 
                height: 40,
                borderRadius: '50%',
                backgroundColor: '#2563eb',
                '&:hover': {
                  backgroundColor: '#1d4ed8'
                }
              }}
              title="Center on my location"
            >
              <MyLocation sx={{ fontSize: 20 }} />
            </Button>
            
            <Button
              variant="contained"
              size="small"
              onClick={handleZoomIn}
              sx={{ 
                minWidth: 'auto', 
                width: 40, 
                height: 40,
                borderRadius: '50%',
                backgroundColor: 'white',
                color: 'black',
                border: '1px solid #ddd',
                '&:hover': {
                  backgroundColor: '#f5f5f5'
                }
              }}
              title="Zoom in"
            >
              <ZoomIn sx={{ fontSize: 20 }} />
            </Button>
            
            <Button
              variant="contained"
              size="small"
              onClick={handleZoomOut}
              sx={{ 
                minWidth: 'auto', 
                width: 40, 
                height: 40,
                borderRadius: '50%',
                backgroundColor: 'white',
                color: 'black',
                border: '1px solid #ddd',
                '&:hover': {
                  backgroundColor: '#f5f5f5'
                }
              }}
              title="Zoom out"
            >
              <ZoomOut sx={{ fontSize: 20 }} />
            </Button>
          </Box>
        )}

        {showControls && (
          <Box sx={{ p: 2, pt: 1, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#10b981' }} />
              <Typography variant="caption">Safe Zones</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#ef4444' }} />
              <Typography variant="caption">Alert Zones</Typography>
            </Box>
            {selectedLocation && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#8b5cf6' }} />
                <Typography variant="caption">Selected Location</Typography>
              </Box>
            )}
            {currentLocation && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: '#2563eb' }} />
                <Typography variant="caption">Your Location</Typography>
              </Box>
            )}
          </Box>
        )}
      </CardContent>
    </Card>
  );
});

export default MapComponent;