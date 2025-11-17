import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { GEOFENCE_CONFIG } from '../../utils/constants';

export class LocationTracker {
  constructor() {
    this.isTracking = false;
    this.watchId = null;
    this.callbacks = new Set();
    this.lastLocation = null;
    this.options = {
      enableHighAccuracy: true,
      timeout: 30000,
      maximumAge: 10000
    };
  }

  // Start location tracking
  async startTracking(options = {}) {
    if (this.isTracking) {
      console.warn('Location tracking is already active');
      return false;
    }

    try {
      // Check and request permissions
      if (!await this.checkPermissions()) {
        throw new Error('Location permissions not granted');
      }

      this.options = { ...this.options, ...options };
      this.isTracking = true;

      if (Capacitor.isNativePlatform()) {
        // Native implementation
        this.watchId = await Geolocation.watchPosition(
          this.options,
          this.handlePositionUpdate.bind(this)
        );
      } else {
        // Web implementation
        this.watchId = navigator.geolocation.watchPosition(
          this.handlePositionUpdate.bind(this),
          this.handlePositionError.bind(this),
          this.options
        );
      }

      console.log('Location tracking started');
      return true;
    } catch (error) {
      console.error('Error starting location tracking:', error);
      this.isTracking = false;
      throw error;
    }
  }

  // Stop location tracking
  stopTracking() {
    if (!this.isTracking) return;

    this.isTracking = false;

    if (this.watchId) {
      if (Capacitor.isNativePlatform()) {
        Geolocation.clearWatch({ id: this.watchId });
      } else {
        navigator.geolocation.clearWatch(this.watchId);
      }
      this.watchId = null;
    }

    console.log('Location tracking stopped');
  }

  // Handle position updates
  handlePositionUpdate(position) {
    const location = this.formatLocation(position);
    this.lastLocation = location;

    // Notify all callbacks
    this.callbacks.forEach(callback => {
      callback(location);
    });
  }

  // Handle position errors
  handlePositionError(error) {
    console.error('Location tracking error:', error);
    
    // Notify callbacks of error
    this.callbacks.forEach(callback => {
      if (callback.onError) {
        callback.onError(error);
      }
    });
  }

  // Format location data
  formatPosition(position) {
    if (Capacitor.isNativePlatform()) {
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude,
        altitudeAccuracy: position.coords.altitudeAccuracy,
        heading: position.coords.heading,
        speed: position.coords.speed,
        timestamp: position.timestamp
      };
    } else {
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude,
        altitudeAccuracy: position.coords.altitudeAccuracy,
        heading: position.coords.heading,
        speed: position.coords.speed,
        timestamp: position.timestamp
      };
    }
  }

  // Check and request permissions
  async checkPermissions() {
    try {
      if (Capacitor.isNativePlatform()) {
        const status = await Geolocation.checkPermissions();
        if (status.location === 'granted') {
          return true;
        }

        const newStatus = await Geolocation.requestPermissions();
        return newStatus.location === 'granted';
      } else {
        // Browser implementation
        if (!navigator.permissions) {
          return true; // Assume granted for browsers without permissions API
        }

        const status = await navigator.permissions.query({ name: 'geolocation' });
        return status.state === 'granted';
      }
    } catch (error) {
      console.error('Error checking permissions:', error);
      return false;
    }
  }

  // Get current position once
  async getCurrentPosition(options = {}) {
    try {
      if (!await this.checkPermissions()) {
        throw new Error('Location permissions not granted');
      }

      const position = await Geolocation.getCurrentPosition({
        ...this.options,
        ...options
      });

      return this.formatPosition(position);
    } catch (error) {
      console.error('Error getting current position:', error);
      throw error;
    }
  }

  // Register location update callback
  onLocationUpdate(callback) {
    this.callbacks.add(callback);
    
    // Return unsubscribe function
    return () => {
      this.callbacks.delete(callback);
    };
  }

  // Get last known location
  getLastLocation() {
    return this.lastLocation;
  }

  // Check if tracking is active
  getIsTracking() {
    return this.isTracking;
  }

  // Update tracking options
  updateOptions(newOptions) {
    this.options = { ...this.options, ...newOptions };
    
    // Restart tracking with new options if active
    if (this.isTracking) {
      this.stopTracking();
      this.startTracking(this.options);
    }
  }

  // Cleanup
  destroy() {
    this.stopTracking();
    this.callbacks.clear();
  }
}

// Singleton instance
export const locationTracker = new LocationTracker();