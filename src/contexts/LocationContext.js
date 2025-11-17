import React, { createContext, useState, useContext, useEffect } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import { Capacitor } from '@capacitor/core';
import { GEOFENCE_CONFIG } from '../utils/constants';

const LocationContext = createContext();

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

export const LocationProvider = ({ children }) => {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [isTracking, setIsTracking] = useState(false);
  const [watchId, setWatchId] = useState(null);
  const [permissionStatus, setPermissionStatus] = useState('prompt');

  // Check location permissions
  const checkPermissions = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        const status = await Geolocation.checkPermissions();
        setPermissionStatus(status.location);
        return status.location === 'granted';
      } else {
        // Browser permissions
        if (!navigator.permissions) {
          return true; // Assume granted for browsers without permissions API
        }
        
        const status = await navigator.permissions.query({ name: 'geolocation' });
        setPermissionStatus(status.state);
        return status.state === 'granted';
      }
    } catch (error) {
      console.error('Error checking permissions:', error);
      return false;
    }
  };

  // Request location permissions
  const requestPermissions = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        const status = await Geolocation.requestPermissions();
        setPermissionStatus(status.location);
        return status.location === 'granted';
      } else {
        // Browser implementation
        return new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            () => {
              setPermissionStatus('granted');
              resolve(true);
            },
            () => {
              setPermissionStatus('denied');
              resolve(false);
            }
          );
        });
      }
    } catch (error) {
      console.error('Error requesting permissions:', error);
      setPermissionStatus('denied');
      return false;
    }
  };

  // Get current position once
  const getCurrentPosition = async () => {
    try {
      setLocationError('');
      
      if (!await checkPermissions()) {
        const granted = await requestPermissions();
        if (!granted) {
          setLocationError('Location permission denied');
          return null;
        }
      }

      const coordinates = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000
      });

      const location = {
        latitude: coordinates.coords.latitude,
        longitude: coordinates.coords.longitude,
        accuracy: coordinates.coords.accuracy,
        altitude: coordinates.coords.altitude,
        altitudeAccuracy: coordinates.coords.altitudeAccuracy,
        heading: coordinates.coords.heading,
        speed: coordinates.coords.speed,
        timestamp: coordinates.timestamp
      };

      setCurrentLocation(location);
      return location;
    } catch (error) {
      const errorMessage = getLocationErrorMessage(error);
      setLocationError(errorMessage);
      console.error('Error getting current position:', error);
      return null;
    }
  };

  // Start continuous location tracking
  const startTracking = async (options = {}) => {
    try {
      setLocationError('');
      
      if (!await checkPermissions()) {
        const granted = await requestPermissions();
        if (!granted) {
          setLocationError('Location permission denied');
          return false;
        }
      }

      const trackingOptions = {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 10000,
        ...options
      };

      if (Capacitor.isNativePlatform()) {
        const id = await Geolocation.watchPosition(trackingOptions, (position, err) => {
          if (err) {
            const errorMessage = getLocationErrorMessage(err);
            setLocationError(errorMessage);
            return;
          }

          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            altitude: position.coords.altitude,
            altitudeAccuracy: position.coords.altitudeAccuracy,
            heading: position.coords.heading,
            speed: position.coords.speed,
            timestamp: position.timestamp
          };

          setCurrentLocation(location);
        });

        setWatchId(id);
        setIsTracking(true);
        return true;
      } else {
        // Browser implementation
        const id = navigator.geolocation.watchPosition(
          (position) => {
            const location = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              altitude: position.coords.altitude,
              altitudeAccuracy: position.coords.altitudeAccuracy,
              heading: position.coords.heading,
              speed: position.coords.speed,
              timestamp: position.timestamp
            };

            setCurrentLocation(location);
          },
          (error) => {
            const errorMessage = getLocationErrorMessage(error);
            setLocationError(errorMessage);
          },
          trackingOptions
        );

        setWatchId(id);
        setIsTracking(true);
        return true;
      }
    } catch (error) {
      const errorMessage = getLocationErrorMessage(error);
      setLocationError(errorMessage);
      console.error('Error starting location tracking:', error);
      return false;
    }
  };

  // Stop location tracking
  const stopTracking = () => {
    try {
      if (watchId) {
        if (Capacitor.isNativePlatform()) {
          Geolocation.clearWatch({ id: watchId });
        } else {
          navigator.geolocation.clearWatch(watchId);
        }
        setWatchId(null);
      }
      setIsTracking(false);
    } catch (error) {
      console.error('Error stopping location tracking:', error);
    }
  };

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in meters
  };

  // Check if location is within geofence
  const isInsideGeofence = (location, geofence) => {
    if (!location || !geofence) return false;
    
    const distance = calculateDistance(
      location.latitude,
      location.longitude,
      geofence.latitude,
      geofence.longitude
    );

    return distance <= geofence.radius;
  };

  const getLocationErrorMessage = (error) => {
    if (Capacitor.isNativePlatform()) {
      return error.message || 'Unable to get location';
    }

    switch (error.code) {
      case error.PERMISSION_DENIED:
        return 'Location access denied. Please enable location permissions.';
      case error.POSITION_UNAVAILABLE:
        return 'Location information unavailable.';
      case error.TIMEOUT:
        return 'Location request timed out.';
      default:
        return 'An unknown error occurred while getting location.';
    }
  };

  const clearError = () => setLocationError('');

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (watchId) {
        stopTracking();
      }
    };
  }, [watchId]);

  const value = {
    currentLocation,
    locationError,
    isTracking,
    permissionStatus,
    getCurrentPosition,
    startTracking,
    stopTracking,
    calculateDistance,
    isInsideGeofence,
    clearError,
    hasPermission: permissionStatus === 'granted'
  };

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
};

export { LocationContext };