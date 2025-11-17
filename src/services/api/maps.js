import { GEOFENCE_CONFIG } from '../../utils/constants';

/**
 * Maps service for map-related utilities and calculations
 */
class MapsService {
  constructor() {
    this.isGoogleMapsAvailable = false;
    this.checkGoogleMapsAvailability();
  }

  // Check if Google Maps is available
  checkGoogleMapsAvailability() {
    this.isGoogleMapsAvailable = 
      window.google && 
      window.google.maps &&
      process.env.REACT_APP_GOOGLE_MAPS_API_KEY &&
      process.env.REACT_APP_GOOGLE_MAPS_API_KEY !== 'your_google_maps_api_key_here';
  }

  /**
   * Calculate optimal map bounds for a set of locations
   * @param {Array} locations - Array of {latitude, longitude} objects
   * @param {number} padding - Padding in meters
   * @returns {Object} Map bounds {north, south, east, west}
   */
  calculateMapBounds(locations, padding = 100) {
    if (!locations || locations.length === 0) {
      return this.getDefaultBounds();
    }

    let north = -90;
    let south = 90;
    let east = -180;
    let west = 180;

    // Find the extreme coordinates
    locations.forEach(location => {
      if (location.latitude > north) north = location.latitude;
      if (location.latitude < south) south = location.latitude;
      if (location.longitude > east) east = location.longitude;
      if (location.longitude < west) west = location.longitude;
    });

    // Add padding
    const paddingDegrees = this.metersToDegrees(padding);
    north += paddingDegrees;
    south -= paddingDegrees;
    east += paddingDegrees;
    west -= paddingDegrees;

    return { north, south, east, west };
  }

  /**
   * Calculate optimal zoom level for given bounds
   * @param {Object} bounds - Map bounds {north, south, east, west}
   * @param {Object} mapDimensions - Map dimensions {width, height} in pixels
   * @returns {number} Optimal zoom level
   */
  calculateOptimalZoom(bounds, mapDimensions = { width: 400, height: 400 }) {
    if (!bounds || !mapDimensions) return 12;

    const { calculateDistance } = require('../../utils/calculations');
    
    // Calculate diagonal distance of bounds
    const diagonalDistance = calculateDistance(
      bounds.south,
      bounds.west,
      bounds.north,
      bounds.east
    );

    // Simple zoom calculation based on distance
    // This is a simplified version - Google Maps has more complex calculations
    if (diagonalDistance > 5000000) return 4;    // Continent level
    if (diagonalDistance > 1000000) return 6;    // Country level
    if (diagonalDistance > 100000) return 8;     // Regional level
    if (diagonalDistance > 50000) return 10;     // City level
    if (diagonalDistance > 10000) return 12;     // District level
    if (diagonalDistance > 5000) return 14;      // Neighborhood level
    if (diagonalDistance > 1000) return 16;      // Street level
    return 18;                                   // Building level
  }

  /**
   * Convert meters to approximate degrees at equator
   * @param {number} meters - Distance in meters
   * @returns {number} Approximate degrees
   */
  metersToDegrees(meters) {
    // At equator, 1 degree ≈ 111,319 meters
    return meters / 111319;
  }

  /**
   * Get default map bounds (centered on NYC)
   * @returns {Object} Default bounds
   */
  getDefaultBounds() {
    return {
      north: 40.9,
      south: 40.5,
      east: -73.7,
      west: -74.3
    };
  }

  /**
   * Get default map center (NYC)
   * @returns {Object} Default center coordinates
   */
  getDefaultCenter() {
    return {
      latitude: 40.7128,
      longitude: -74.0060
    };
  }

  /**
   * Create a map instance with common configuration
   * @param {HTMLElement} mapContainer - DOM element for the map
   * @param {Object} options - Map options
   * @returns {Object} Google Maps instance or null
   */
  createMapInstance(mapContainer, options = {}) {
    if (!this.isGoogleMapsAvailable || !mapContainer) {
      return null;
    }

    const defaultOptions = {
      zoom: 12,
      center: { lat: 40.7128, lng: -74.0060 },
      styles: this.getMapStyles(),
      disableDefaultUI: false,
      zoomControl: true,
      mapTypeControl: true,
      scaleControl: true,
      streetViewControl: true,
      rotateControl: true,
      fullscreenControl: true
    };

    const mapOptions = { ...defaultOptions, ...options };
    return new window.google.maps.Map(mapContainer, mapOptions);
  }

  /**
   * Get predefined map styles
   * @returns {Array} Map styles array
   */
  getMapStyles() {
    return [
      {
        featureType: 'all',
        elementType: 'geometry',
        stylers: [{ color: '#f5f5f5' }]
      },
      {
        featureType: 'all',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#616161' }]
      },
      {
        featureType: 'all',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#f5f5f5' }]
      },
      {
        featureType: 'water',
        elementType: 'geometry',
        stylers: [{ color: '#c9c9c9' }]
      },
      {
        featureType: 'water',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#9e9e9e' }]
      }
    ];
  }

  /**
   * Add a marker to the map
   * @param {Object} map - Google Maps instance
   * @param {Object} position - {lat, lng} coordinates
   * @param {Object} options - Marker options
   * @returns {Object} Marker instance
   */
  addMarker(map, position, options = {}) {
    if (!this.isGoogleMapsAvailable || !map) {
      return null;
    }

    const defaultOptions = {
      position,
      map,
      title: 'Location',
      icon: {
        url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyIDJDNy41ODYgMiA0IDUuNTg2IDQgMTBDNCAxNC40MTQgNy41ODYgMTggMTIgMThDMTYuNDE0IDE4IDIwIDE0LjQxNCAyMCAxMEMyMCA1LjU4NiAxNi40MTQgMiAxMiAyWk0xMiAxMkMxMC44OTcgMTIgMTAgMTEuMTAzIDEwIDEwQzEwIDguODk3IDEwLjg5NyA4IDEyIDhDMTMuMTAzIDggMTQgOC44OTcgMTQgMTBDMTQgMTEuMTAzIDEzLjEwMyAxMiAxMiAxMloiIGZpbGw9IiM0Mjg1RjQiLz4KPC9zdmc+',
        scaledSize: new window.google.maps.Size(24, 24),
        anchor: new window.google.maps.Point(12, 12)
      }
    };

    const markerOptions = { ...defaultOptions, ...options };
    return new window.google.maps.Marker(markerOptions);
  }

  /**
   * Add a circle (geofence) to the map
   * @param {Object} map - Google Maps instance
   * @param {Object} geofence - Geofence data
   * @returns {Object} Circle instance
   */
  addGeofenceCircle(map, geofence) {
    if (!this.isGoogleMapsAvailable || !map) {
      return null;
    }

    const circleOptions = {
      strokeColor: geofence.alertType === 'exit' ? '#FF0000' : '#00FF00',
      strokeOpacity: 0.8,
      strokeWeight: 2,
      fillColor: geofence.alertType === 'exit' ? '#FF0000' : '#00FF00',
      fillOpacity: 0.15,
      map: map,
      center: {
        lat: geofence.latitude,
        lng: geofence.longitude
      },
      radius: geofence.radius
    };

    return new window.google.maps.Circle(circleOptions);
  }

  /**
   * Fit map to show all markers and geofences
   * @param {Object} map - Google Maps instance
   * @param {Array} markers - Array of marker instances
   * @param {Array} circles - Array of circle instances
   */
  fitMapToBounds(map, markers = [], circles = []) {
    if (!this.isGoogleMapsAvailable || !map) return;

    const bounds = new window.google.maps.LatLngBounds();

    // Extend bounds for markers
    markers.forEach(marker => {
      if (marker && marker.getPosition()) {
        bounds.extend(marker.getPosition());
      }
    });

    // Extend bounds for circles
    circles.forEach(circle => {
      if (circle && circle.getCenter()) {
        const center = circle.getCenter();
        const radius = circle.getRadius();
        
        // Calculate bounds that include the entire circle
        const north = center.lat() + (radius / 111319);
        const south = center.lat() - (radius / 111319);
        const east = center.lng() + (radius / (111319 * Math.cos(center.lat() * Math.PI / 180)));
        const west = center.lng() - (radius / (111319 * Math.cos(center.lat() * Math.PI / 180)));
        
        bounds.extend(new window.google.maps.LatLng(north, east));
        bounds.extend(new window.google.maps.LatLng(south, west));
      }
    });

    // If we have bounds, fit the map to them
    if (!bounds.isEmpty()) {
      map.fitBounds(bounds);
      
      // Prevent excessive zooming in
      const listener = window.google.maps.event.addListener(map, 'idle', () => {
        if (map.getZoom() > 16) {
          map.setZoom(16);
        }
        window.google.maps.event.removeListener(listener);
      });
    }
  }

  /**
   * Calculate route between two points
   * @param {Object} origin - {lat, lng} starting point
   * @param {Object} destination - {lat, lng} ending point
   * @param {string} travelMode - Travel mode (DRIVING, WALKING, etc.)
   * @returns {Promise<Object>} Route information
   */
  async calculateRoute(origin, destination, travelMode = 'DRIVING') {
    if (!this.isGoogleMapsAvailable) {
      return this.calculateRouteMock(origin, destination, travelMode);
    }

    return new Promise((resolve, reject) => {
      const directionsService = new window.google.maps.DirectionsService();

      const request = {
        origin: new window.google.maps.LatLng(origin.lat, origin.lng),
        destination: new window.google.maps.LatLng(destination.lat, destination.lng),
        travelMode: window.google.maps.TravelMode[travelMode]
      };

      directionsService.route(request, (result, status) => {
        if (status === 'OK') {
          const route = result.routes[0];
          const leg = route.legs[0];
          
          resolve({
            distance: leg.distance,
            duration: leg.duration,
            steps: leg.steps,
            polyline: route.overview_polyline
          });
        } else {
          reject(new Error(`Directions request failed: ${status}`));
        }
      });
    });
  }

  /**
   * Mock route calculation for development
   * @param {Object} origin - Starting point
   * @param {Object} destination - Ending point
   * @param {string} travelMode - Travel mode
   * @returns {Promise<Object>} Mock route information
   */
  async calculateRouteMock(origin, destination, travelMode) {
    await new Promise(resolve => setTimeout(resolve, 1000));

    const { calculateDistance } = require('../../utils/calculations');
    const distance = calculateDistance(origin.lat, origin.lng, destination.lat, destination.lng);
    
    // Estimate duration based on travel mode
    let duration;
    switch (travelMode) {
      case 'WALKING':
        duration = distance / 1.4; // 1.4 m/s walking speed
        break;
      case 'BICYCLING':
        duration = distance / 4.0; // 4.0 m/s cycling speed
        break;
      default: // DRIVING
        duration = distance / 13.9; // 13.9 m/s (~50 km/h) driving speed
    }

    return {
      distance: { text: `${(distance / 1000).toFixed(1)} km`, value: distance },
      duration: { text: `${Math.round(duration / 60)} mins`, value: duration },
      steps: [],
      polyline: 'mock_polyline',
      provider: 'mock'
    };
  }

  /**
   * Check if a point is within any geofence
   * @param {Object} point - {latitude, longitude} to check
   * @param {Array} geofences - Array of geofence objects
   * @returns {Object} {isInside: boolean, geofence: Object|null}
   */
  isPointInAnyGeofence(point, geofences) {
    if (!point || !geofences || !Array.isArray(geofences)) {
      return { isInside: false, geofence: null };
    }

    const { calculateDistance } = require('../../utils/calculations');

    for (const geofence of geofences) {
      if (!geofence.isActive) continue;

      const distance = calculateDistance(
        point.latitude,
        point.longitude,
        geofence.latitude,
        geofence.longitude
      );

      if (distance <= geofence.radius) {
        return { isInside: true, geofence };
      }
    }

    return { isInside: false, geofence: null };
  }

  /**
   * Get map type options
   * @returns {Array} Available map types
   */
  getMapTypes() {
    return [
      { value: 'roadmap', label: 'Road Map' },
      { value: 'satellite', label: 'Satellite' },
      { value: 'hybrid', label: 'Hybrid' },
      { value: 'terrain', label: 'Terrain' }
    ];
  }

  /**
   * Get travel mode options
   * @returns {Array} Available travel modes
   */
  getTravelModes() {
    return [
      { value: 'DRIVING', label: 'Driving' },
      { value: 'WALKING', label: 'Walking' },
      { value: 'BICYCLING', label: 'Bicycling' },
      { value: 'TRANSIT', label: 'Transit' }
    ];
  }
}

// Create and export singleton instance
export const mapsService = new MapsService();

// Export individual functions for convenience
export const createMapInstance = (container, options) => mapsService.createMapInstance(container, options);
export const addMarker = (map, position, options) => mapsService.addMarker(map, position, options);
export const addGeofenceCircle = (map, geofence) => mapsService.addGeofenceCircle(map, geofence);
export const fitMapToBounds = (map, markers, circles) => mapsService.fitMapToBounds(map, markers, circles);
export const calculateRoute = (origin, destination, travelMode) => mapsService.calculateRoute(origin, destination, travelMode);
export const isPointInAnyGeofence = (point, geofences) => mapsService.isPointInAnyGeofence(point, geofences);
export const calculateMapBounds = (locations, padding) => mapsService.calculateMapBounds(locations, padding);
export const calculateOptimalZoom = (bounds, dimensions) => mapsService.calculateOptimalZoom(bounds, dimensions);