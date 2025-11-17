import { Capacitor } from '@capacitor/core';
import { BackgroundTask } from '@capacitor/background-task';
import { Geolocation } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';
import { GEOFENCE_CONFIG, ALERT_TYPES } from '../../utils/constants';
import { geofenceManager } from './geofencing';
import { locationTracker } from './tracking';
import { db } from '../firebase/config';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

/**
 * Background location tracking service for continuous monitoring
 */
class BackgroundLocationService {
  constructor() {
    this.isBackgroundTracking = false;
    this.backgroundTaskId = null;
    this.watchId = null;
    this.updateInterval = null;
    this.lastLocation = null;
    this.isNative = Capacitor.isNativePlatform();
    this.callbacks = new Set();
    
    // Background tracking configuration
    this.config = {
      updateInterval: GEOFENCE_CONFIG.BACKGROUND_UPDATE_INTERVAL, // 60 seconds
      highAccuracy: true,
      maximumAge: 30000,
      timeout: 10000
    };
  }

  /**
   * Initialize background location service
   */
  async initialize() {
    try {
      if (!this.isNative) {
        console.log('Background tracking: Web environment - using simplified tracking');
        return true;
      }

      // Check if background capabilities are available
      const hasBackgroundTask = typeof BackgroundTask !== 'undefined';
      
      if (!hasBackgroundTask) {
        console.warn('Background task plugin not available');
        return false;
      }

      console.log('Background location service initialized');
      return true;
    } catch (error) {
      console.error('Background service initialization error:', error);
      return false;
    }
  }

  /**
   * Start background location tracking
   * @param {Object} options - Tracking options
   * @returns {Promise<boolean>} Success status
   */
  async startBackgroundTracking(options = {}) {
    try {
      if (this.isBackgroundTracking) {
        console.log('Background tracking already active');
        return true;
      }

      this.config = { ...this.config, ...options };
      this.isBackgroundTracking = true;

      if (this.isNative) {
        await this.startNativeBackgroundTracking();
      } else {
        await this.startWebBackgroundTracking();
      }

      console.log('Background location tracking started');
      return true;
    } catch (error) {
      console.error('Start background tracking error:', error);
      this.isBackgroundTracking = false;
      return false;
    }
  }

  /**
   * Start background tracking on native platforms
   */
  async startNativeBackgroundTracking() {
    // Request necessary permissions
    await this.requestBackgroundPermissions();

    // Start background task
    this.backgroundTaskId = await BackgroundTask.beforeExit(async () => {
      await this.performBackgroundWork();
      BackgroundTask.finish({ taskId: this.backgroundTaskId });
    });

    // Start location watching with optimized settings for background
    this.watchId = await Geolocation.watchPosition(
      {
        enableHighAccuracy: this.config.highAccuracy,
        timeout: this.config.timeout,
        maximumAge: this.config.maximumAge
      },
      this.handleBackgroundLocationUpdate.bind(this)
    );

    // Set up periodic updates for battery efficiency
    this.setupPeriodicUpdates();
  }

  /**
   * Start background tracking on web platforms
   */
  async startWebBackgroundTracking() {
    // Web background tracking is limited, use page visibility API
    document.addEventListener('visibilitychange', this.handleVisibilityChange.bind(this));
    
    // Start regular location updates
    this.setupPeriodicUpdates();
  }

  /**
   * Stop background location tracking
   */
  async stopBackgroundTracking() {
    try {
      this.isBackgroundTracking = false;

      if (this.watchId) {
        await Geolocation.clearWatch({ id: this.watchId });
        this.watchId = null;
      }

      if (this.updateInterval) {
        clearInterval(this.updateInterval);
        this.updateInterval = null;
      }

      if (this.backgroundTaskId) {
        BackgroundTask.finish({ taskId: this.backgroundTaskId });
        this.backgroundTaskId = null;
      }

      // Remove web event listeners
      document.removeEventListener('visibilitychange', this.handleVisibilityChange.bind(this));

      console.log('Background location tracking stopped');
    } catch (error) {
      console.error('Stop background tracking error:', error);
    }
  }

  /**
   * Handle background location updates
   * @param {Object} position - Geolocation position
   * @param {string} error - Error message
   */
  async handleBackgroundLocationUpdate(position, error) {
    if (error) {
      console.error('Background location error:', error);
      this.handleBackgroundError(error);
      return;
    }

    try {
      const location = this.formatLocation(position);
      this.lastLocation = location;

      // Process location in background
      await this.processBackgroundLocation(location);

      // Notify callbacks
      this.notifyCallbacks('location', location);

    } catch (error) {
      console.error('Background location processing error:', error);
    }
  }

  /**
   * Process location data in background
   * @param {Object} location - Location data
   */
  async processBackgroundLocation(location) {
    // Update geofence manager with current location
    // In a real app, you'd have trackee IDs - using 'default' for demo
    geofenceManager.updateTrackeeLocation('default', location);

    // Check geofences for breaches
    geofenceManager.checkGeofences();

    // Save location to local storage for offline support
    await this.saveLocationToStorage(location);

    // Sync with Firebase if online (in real implementation)
    await this.syncLocationToFirebase(location);

    // Check if we need to adjust tracking frequency based on movement
    this.adaptTrackingFrequency(location);
  }

  /**
   * Perform background work when app is about to be suspended
   */
  async performBackgroundWork() {
    try {
      console.log('Performing background work...');

      // Get one final location update
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false, // Use less battery in background
        timeout: 5000,
        maximumAge: 60000
      });

      if (position) {
        const location = this.formatLocation(position);
        await this.processBackgroundLocation(location);
      }

      // Save state for when app resumes
      await this.saveBackgroundState();

    } catch (error) {
      console.error('Background work error:', error);
    }
  }

  /**
   * Handle page visibility changes (web)
   */
  async handleVisibilityChange() {
    if (document.hidden) {
      // Page is hidden - reduce update frequency
      this.adjustTrackingForBackground();
    } else {
      // Page is visible - resume normal tracking
      this.adjustTrackingForForeground();
    }
  }

  /**
   * Adjust tracking for background state
   */
  adjustTrackingForBackground() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }

    // Slower updates in background to save battery
    this.updateInterval = setInterval(async () => {
      try {
        const position = await Geolocation.getCurrentPosition({
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 120000
        });

        if (position) {
          const location = this.formatLocation(position);
          await this.processBackgroundLocation(location);
        }
      } catch (error) {
        console.error('Background interval location error:', error);
      }
    }, 120000); // 2 minutes in background
  }

  /**
   * Adjust tracking for foreground state
   */
  adjustTrackingForForeground() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }

    // Faster updates in foreground for better accuracy
    this.updateInterval = setInterval(async () => {
      try {
        const position = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 30000
        });

        if (position) {
          const location = this.formatLocation(position);
          await this.processBackgroundLocation(location);
        }
      } catch (error) {
        console.error('Foreground interval location error:', error);
      }
    }, 30000); // 30 seconds in foreground
  }

  /**
   * Set up periodic location updates
   */
  setupPeriodicUpdates() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }

    const interval = document.hidden ? 
      120000 : // 2 minutes in background
      30000;   // 30 seconds in foreground

    this.updateInterval = setInterval(async () => {
      if (!this.isBackgroundTracking) return;

      try {
        const position = await Geolocation.getCurrentPosition({
          enableHighAccuracy: !document.hidden, // Less accuracy in background
          timeout: 10000,
          maximumAge: document.hidden ? 120000 : 30000
        });

        if (position) {
          const location = this.formatLocation(position);
          await this.processBackgroundLocation(location);
        }
      } catch (error) {
        console.error('Periodic location update error:', error);
      }
    }, interval);
  }

  /**
   * Adapt tracking frequency based on movement
   * @param {Object} location - Current location
   */
  adaptTrackingFrequency(location) {
    if (!this.lastLocation) return;

    const { calculateDistance } = require('../../utils/calculations');
    const distance = calculateDistance(
      this.lastLocation.latitude,
      this.lastLocation.longitude,
      location.latitude,
      location.longitude
    );

    // If moving fast, increase update frequency
    if (distance > 100) { // More than 100 meters moved
      this.config.updateInterval = Math.max(15000, this.config.updateInterval - 5000);
    } 
    // If stationary, decrease update frequency
    else if (distance < 10) { // Less than 10 meters moved
      this.config.updateInterval = Math.min(120000, this.config.updateInterval + 10000);
    }

    // Update interval if changed significantly
    if (Math.abs(this.config.updateInterval - GEOFENCE_CONFIG.BACKGROUND_UPDATE_INTERVAL) > 15000) {
      this.setupPeriodicUpdates();
    }
  }

  /**
   * Request background location permissions
   */
  async requestBackgroundPermissions() {
    try {
      // Request location permissions
      const locationStatus = await Geolocation.requestPermissions();
      
      if (locationStatus.location !== 'granted') {
        throw new Error('Location permissions not granted');
      }

      // Request notification permissions for background alerts
      await LocalNotifications.requestPermissions();

      console.log('Background permissions granted');
    } catch (error) {
      console.error('Background permission request error:', error);
      throw error;
    }
  }

  /**
   * Format location data
   * @param {Object} position - Geolocation position
   * @returns {Object} Formatted location
   */
  formatLocation(position) {
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      altitude: position.coords.altitude,
      altitudeAccuracy: position.coords.altitudeAccuracy,
      heading: position.coords.heading,
      speed: position.coords.speed,
      timestamp: position.timestamp,
      batteryLevel: this.getBatteryLevel(),
      provider: this.isNative ? 'native' : 'web'
    };
  }

  /**
   * Get current battery level (if available)
   * @returns {number|null} Battery level percentage
   */
  getBatteryLevel() {
    if ('getBattery' in navigator) {
      return navigator.getBattery().then(battery => Math.round(battery.level * 100));
    }
    return null;
  }

  /**
   * Save location to local storage
   * @param {Object} location - Location data
   */
  async saveLocationToStorage(location) {
    try {
      const locations = JSON.parse(localStorage.getItem('backgroundLocations') || '[]');
      
      // Keep only last 50 locations to prevent storage overflow
      locations.push({
        ...location,
        savedAt: Date.now()
      });

      if (locations.length > 50) {
        locations.splice(0, locations.length - 50);
      }

      localStorage.setItem('backgroundLocations', JSON.stringify(locations));
    } catch (error) {
      console.error('Save location to storage error:', error);
    }
  }

  /**
   * Sync location to Firebase
   * @param {Object} location - Location data
   */
  async syncLocationToFirebase(location) {
    try {
      // In a real implementation, you'd sync with Firebase
      // This is a placeholder for the actual sync logic
      
      /* Real implementation would be:
      const locationRef = doc(db, 'locations', `${Date.now()}`);
      await setDoc(locationRef, {
        ...location,
        userId: 'current-user-id', // You'd get this from auth
        syncedAt: serverTimestamp()
      });
      */

      console.log('Location ready for Firebase sync:', location);
    } catch (error) {
      console.error('Firebase sync error:', error);
      // Queue for retry later
      this.queueForRetry(location);
    }
  }

  /**
   * Queue location for retry
   * @param {Object} location - Location data
   */
  queueForRetry(location) {
    const queue = JSON.parse(localStorage.getItem('syncQueue') || '[]');
    queue.push({
      ...location,
      retryCount: 0,
      queuedAt: Date.now()
    });

    // Keep queue manageable
    if (queue.length > 100) {
      queue.splice(0, queue.length - 100);
    }

    localStorage.setItem('syncQueue', JSON.stringify(queue));
  }

  /**
   * Save background service state
   */
  async saveBackgroundState() {
    const state = {
      isTracking: this.isBackgroundTracking,
      lastLocation: this.lastLocation,
      config: this.config,
      timestamp: Date.now()
    };

    localStorage.setItem('backgroundServiceState', JSON.stringify(state));
  }

  /**
   * Restore background service state
   */
  async restoreBackgroundState() {
    try {
      const state = JSON.parse(localStorage.getItem('backgroundServiceState') || '{}');
      
      if (state.timestamp && Date.now() - state.timestamp < 3600000) { // Within 1 hour
        this.isBackgroundTracking = state.isTracking;
        this.lastLocation = state.lastLocation;
        this.config = { ...this.config, ...state.config };
        
        if (this.isBackgroundTracking) {
          await this.startBackgroundTracking();
        }
      }
    } catch (error) {
      console.error('Restore background state error:', error);
    }
  }

  /**
   * Handle background errors
   * @param {string} error - Error message
   */
  handleBackgroundError(error) {
    console.error('Background location error:', error);
    
    // Notify callbacks of error
    this.notifyCallbacks('error', error);

    // Show local notification for critical errors
    if (error.includes('permission') || error.includes('timeout')) {
      this.showErrorNotification(error);
    }
  }

  /**
   * Show error notification
   * @param {string} error - Error message
   */
  async showErrorNotification(error) {
    try {
      if (this.isNative) {
        await LocalNotifications.schedule({
          notifications: [
            {
              title: 'Location Tracking Issue',
              body: 'SafeLink is having trouble getting your location',
              id: Math.floor(Math.random() * 10000),
              schedule: { at: new Date(Date.now() + 1000) },
              sound: 'beep.wav'
            }
          ]
        });
      }
    } catch (notificationError) {
      console.error('Error notification failed:', notificationError);
    }
  }

  /**
   * Register callback for background service events
   * @param {Function} callback - Callback function
   * @returns {Function} Unsubscribe function
   */
  onEvent(callback) {
    this.callbacks.add(callback);
    
    return () => {
      this.callbacks.delete(callback);
    };
  }

  /**
   * Notify all registered callbacks
   * @param {string} type - Event type
   * @param {any} data - Event data
   */
  notifyCallbacks(type, data) {
    this.callbacks.forEach(callback => {
      try {
        callback(type, data);
      } catch (error) {
        console.error('Background service callback error:', error);
      }
    });
  }

  /**
   * Get background service status
   * @returns {Object} Service status
   */
  getStatus() {
    return {
      isBackgroundTracking: this.isBackgroundTracking,
      isNative: this.isNative,
      lastLocation: this.lastLocation,
      config: this.config,
      callbacksCount: this.callbacks.size
    };
  }

  /**
   * Clean up resources
   */
  async cleanup() {
    await this.stopBackgroundTracking();
    this.callbacks.clear();
    
    // Clear any stored state
    localStorage.removeItem('backgroundServiceState');
  }
}

// Create and export singleton instance
export const backgroundLocationService = new BackgroundLocationService();

// Export individual functions for convenience
export const startBackgroundTracking = (options) => backgroundLocationService.startBackgroundTracking(options);
export const stopBackgroundTracking = () => backgroundLocationService.stopBackgroundTracking();
export const initializeBackgroundService = () => backgroundLocationService.initialize();
export const getBackgroundStatus = () => backgroundLocationService.getStatus();
export const onBackgroundEvent = (callback) => backgroundLocationService.onEvent(callback);
export const restoreBackgroundState = () => backgroundLocationService.restoreBackgroundState();