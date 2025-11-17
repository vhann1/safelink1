import { calculateDistance } from '../../utils/calculations';
import { GEOFENCE_CONFIG, ALERT_TYPES } from '../../utils/constants';

export class GeofenceManager {
  constructor() {
    this.geofences = new Map();
    this.trackedLocations = new Map();
    this.alertCallbacks = new Set();
    this.checkInterval = null;
  }

  // Add geofence to monitor
  addGeofence(geofence) {
    this.geofences.set(geofence.id, {
      ...geofence,
      lastState: null,
      lastTriggered: null
    });
  }

  // Remove geofence
  removeGeofence(geofenceId) {
    this.geofences.delete(geofenceId);
  }

  // Update trackee location
  updateTrackeeLocation(trackeeId, location) {
    this.trackedLocations.set(trackeeId, {
      ...location,
      timestamp: Date.now()
    });
  }

  // Check all geofences for breaches
  checkGeofences() {
    const now = Date.now();
    
    for (const [trackeeId, location] of this.trackedLocations) {
      for (const [geofenceId, geofence] of this.geofences) {
        // Skip if geofence is not active or doesn't belong to this trackee
        if (!geofence.isActive || geofence.trackeeId !== trackeeId) {
          continue;
        }

        const isInside = this.isInsideGeofence(location, geofence);
        const previousState = geofence.lastState;
        const currentState = isInside ? 'inside' : 'outside';

        // Check if state changed
        if (previousState !== currentState) {
          const timeSinceLastTrigger = geofence.lastTriggered ? 
            now - geofence.lastTriggered : Infinity;

          // Apply dwell time to reduce false alarms
          if (timeSinceLastTrigger >= (geofence.dwellTime || 0)) {
            this.triggerGeofenceEvent(geofence, trackeeId, location, currentState);
            
            // Update geofence state
            geofence.lastState = currentState;
            geofence.lastTriggered = now;
          }
        }
      }
    }
  }

  // Check if location is inside geofence
  isInsideGeofence(location, geofence) {
    if (!location || !geofence) return false;
    
    const distance = calculateDistance(
      location.latitude,
      location.longitude,
      geofence.latitude,
      geofence.longitude
    );

    // Consider location accuracy
    const effectiveRadius = Math.max(0, geofence.radius - (location.accuracy || 0));
    return distance <= effectiveRadius;
  }

  // Trigger geofence event
  triggerGeofenceEvent(geofence, trackeeId, location, state) {
    const eventType = state === 'inside' ? ALERT_TYPES.GEOFENCE_ENTER : ALERT_TYPES.GEOFENCE_EXIT;
    
    const alertData = {
      type: eventType,
      geofenceId: geofence.id,
      geofenceName: geofence.name,
      trackeeId: trackeeId,
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy
      },
      timestamp: Date.now(),
      message: this.generateAlertMessage(geofence, trackeeId, state),
      severity: state === 'outside' ? 'high' : 'low'
    };

    // Notify all registered callbacks
    this.alertCallbacks.forEach(callback => {
      callback(alertData);
    });
  }

  // Generate alert message
  generateAlertMessage(geofence, trackeeId, state) {
    const trackeeName = trackeeId; // In real app, you'd get the name
    const action = state === 'inside' ? 'entered' : 'left';
    
    return `${trackeeName} has ${action} ${geofence.name}`;
  }

  // Register alert callback
  onAlert(callback) {
    this.alertCallbacks.add(callback);
    return () => this.alertCallbacks.delete(callback);
  }

  // Start monitoring
  startMonitoring(interval = GEOFENCE_CONFIG.UPDATE_INTERVAL) {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }

    this.checkInterval = setInterval(() => {
      this.checkGeofences();
    }, interval);
  }

  // Stop monitoring
  stopMonitoring() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  // Get geofence by ID
  getGeofence(geofenceId) {
    return this.geofences.get(geofenceId);
  }

  // Get all geofences
  getAllGeofences() {
    return Array.from(this.geofences.values());
  }

  // Get geofences for specific trackee
  getGeofencesForTrackee(trackeeId) {
    return this.getAllGeofences().filter(geo => geo.trackeeId === trackeeId);
  }

  // Cleanup
  destroy() {
    this.stopMonitoring();
    this.geofences.clear();
    this.trackedLocations.clear();
    this.alertCallbacks.clear();
  }
}

// Singleton instance
export const geofenceManager = new GeofenceManager();