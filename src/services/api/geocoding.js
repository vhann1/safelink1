import { GEOFENCE_CONFIG } from '../../utils/constants';

/**
 * Geocoding service for address lookup and reverse geocoding
 * Uses Google Geocoding API when available, falls back to mock data
 */
class GeocodingService {
  constructor() {
    this.isApiAvailable = false;
    this.checkApiAvailability();
  }

  // Check if Google Geocoding API is available
  checkApiAvailability() {
    this.isApiAvailable = 
      window.google && 
      window.google.maps && 
      window.google.maps.Geocoder &&
      process.env.REACT_APP_GOOGLE_MAPS_API_KEY &&
      process.env.REACT_APP_GOOGLE_MAPS_API_KEY !== 'your_google_maps_api_key_here';
  }

  /**
   * Geocode an address to coordinates
   * @param {string} address - Address to geocode
   * @returns {Promise<Object>} Geocoding result
   */
  async geocodeAddress(address) {
    if (!address || address.trim().length === 0) {
      throw new Error('Address is required');
    }

    if (this.isApiAvailable) {
      return this.geocodeWithGoogle(address);
    } else {
      return this.geocodeWithMock(address);
    }
  }

  /**
   * Reverse geocode coordinates to address
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @returns {Promise<Object>} Reverse geocoding result
   */
  async reverseGeocode(lat, lng) {
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      throw new Error('Valid coordinates are required');
    }

    if (this.isApiAvailable) {
      return this.reverseGeocodeWithGoogle(lat, lng);
    } else {
      return this.reverseGeocodeWithMock(lat, lng);
    }
  }

  /**
   * Geocode using Google Geocoding API
   * @param {string} address - Address to geocode
   * @returns {Promise<Object>} Geocoding result
   */
  async geocodeWithGoogle(address) {
    return new Promise((resolve, reject) => {
      const geocoder = new window.google.maps.Geocoder();

      geocoder.geocode({ address }, (results, status) => {
        if (status === 'OK' && results[0]) {
          const location = results[0].geometry.location;
          const addressComponents = results[0].address_components;
          
          resolve({
            latitude: location.lat(),
            longitude: location.lng(),
            formattedAddress: results[0].formatted_address,
            addressComponents: this.parseAddressComponents(addressComponents),
            placeId: results[0].place_id,
            provider: 'google'
          });
        } else {
          reject(new Error(`Geocoding failed: ${status}`));
        }
      });
    });
  }

  /**
   * Reverse geocode using Google Geocoding API
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @returns {Promise<Object>} Reverse geocoding result
   */
  async reverseGeocodeWithGoogle(lat, lng) {
    return new Promise((resolve, reject) => {
      const geocoder = new window.google.maps.Geocoder();
      const location = new window.google.maps.LatLng(lat, lng);

      geocoder.geocode({ location }, (results, status) => {
        if (status === 'OK' && results[0]) {
          const addressComponents = results[0].address_components;
          
          resolve({
            latitude: lat,
            longitude: lng,
            formattedAddress: results[0].formatted_address,
            addressComponents: this.parseAddressComponents(addressComponents),
            placeId: results[0].place_id,
            provider: 'google'
          });
        } else {
          reject(new Error(`Reverse geocoding failed: ${status}`));
        }
      });
    });
  }

  /**
   * Mock geocoding for development
   * @param {string} address - Address to geocode
   * @returns {Promise<Object>} Mock geocoding result
   */
  async geocodeWithMock(address) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    // Mock coordinates for common locations
    const mockLocations = {
      'new york': { lat: 40.7128, lng: -74.0060 },
      'los angeles': { lat: 34.0522, lng: -118.2437 },
      'chicago': { lat: 41.8781, lng: -87.6298 },
      'london': { lat: 51.5074, lng: -0.1278 },
      'tokyo': { lat: 35.6762, lng: 139.6503 },
      'paris': { lat: 48.8566, lng: 2.3522 },
      'sydney': { lat: -33.8688, lng: 151.2093 }
    };

    const lowerAddress = address.toLowerCase();
    let coordinates;

    // Find matching mock location or generate random one
    for (const [key, value] of Object.entries(mockLocations)) {
      if (lowerAddress.includes(key)) {
        coordinates = value;
        break;
      }
    }

    if (!coordinates) {
      // Generate random coordinates near a default location
      coordinates = this.generateRandomCoordinates(40.7128, -74.0060, 5000);
    }

    return {
      latitude: coordinates.lat,
      longitude: coordinates.lng,
      formattedAddress: `${address} (Mock Data)`,
      addressComponents: {
        street: 'Mock Street',
        city: 'Mock City',
        state: 'Mock State',
        country: 'Mock Country',
        postalCode: '00000'
      },
      placeId: `mock_${Date.now()}`,
      provider: 'mock'
    };
  }

  /**
   * Mock reverse geocoding for development
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @returns {Promise<Object>} Mock reverse geocoding result
   */
  async reverseGeocodeWithMock(lat, lng) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    // Mock addresses for known coordinates
    const mockAddresses = {
      '40.7128,-74.0060': 'New York, NY, USA',
      '34.0522,-118.2437': 'Los Angeles, CA, USA',
      '41.8781,-87.6298': 'Chicago, IL, USA',
      '51.5074,-0.1278': 'London, UK',
      '35.6762,139.6503': 'Tokyo, Japan'
    };

    const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
    const formattedAddress = mockAddresses[key] || `Address near ${lat.toFixed(6)}, ${lng.toFixed(6)} (Mock Data)`;

    return {
      latitude: lat,
      longitude: lng,
      formattedAddress,
      addressComponents: {
        street: `${Math.round(lat * 1000)} Mock Street`,
        city: 'Mock City',
        state: 'Mock State',
        country: 'Mock Country',
        postalCode: '00000'
      },
      placeId: `mock_reverse_${Date.now()}`,
      provider: 'mock'
    };
  }

  /**
   * Parse Google Maps address components into a structured format
   * @param {Array} components - Google Maps address components
   * @returns {Object} Structured address components
   */
  parseAddressComponents(components) {
    const result = {};

    components.forEach(component => {
      const types = component.types;
      
      if (types.includes('street_number')) {
        result.streetNumber = component.long_name;
      } else if (types.includes('route')) {
        result.street = component.long_name;
      } else if (types.includes('locality')) {
        result.city = component.long_name;
      } else if (types.includes('administrative_area_level_1')) {
        result.state = component.long_name;
      } else if (types.includes('country')) {
        result.country = component.long_name;
      } else if (types.includes('postal_code')) {
        result.postalCode = component.long_name;
      }
    });

    // Combine street number and route
    if (result.streetNumber && result.street) {
      result.fullStreet = `${result.streetNumber} ${result.street}`;
    } else if (result.street) {
      result.fullStreet = result.street;
    }

    return result;
  }

  /**
   * Generate random coordinates within a radius
   * @param {number} centerLat - Center latitude
   * @param {number} centerLng - Center longitude
   * @param {number} radius - Radius in meters
   * @returns {Object} Random coordinates
   */
  generateRandomCoordinates(centerLat, centerLng, radius) {
    const earthRadius = 6371000; // meters
    
    // Convert radius from meters to radians
    const radiusInRadians = radius / earthRadius;
    
    // Generate random bearing and distance
    const bearing = Math.random() * 2 * Math.PI;
    const distance = Math.random() * radiusInRadians;
    
    const centerLatRad = centerLat * Math.PI / 180;
    const centerLngRad = centerLng * Math.PI / 180;
    
    const randomLat = Math.asin(
      Math.sin(centerLatRad) * Math.cos(distance) +
      Math.cos(centerLatRad) * Math.sin(distance) * Math.cos(bearing)
    );
    
    const randomLng = centerLngRad + Math.atan2(
      Math.sin(bearing) * Math.sin(distance) * Math.cos(centerLatRad),
      Math.cos(distance) - Math.sin(centerLatRad) * Math.sin(randomLat)
    );
    
    return {
      lat: randomLat * 180 / Math.PI,
      lng: randomLng * 180 / Math.PI
    };
  }

  /**
   * Calculate distance between two addresses
   * @param {string} address1 - First address
   * @param {string} address2 - Second address
   * @returns {Promise<number>} Distance in meters
   */
  async calculateDistanceBetweenAddresses(address1, address2) {
    try {
      const [result1, result2] = await Promise.all([
        this.geocodeAddress(address1),
        this.geocodeAddress(address2)
      ]);

      const { calculateDistance } = await import('../../utils/calculations');
      return calculateDistance(
        result1.latitude,
        result1.longitude,
        result2.latitude,
        result2.longitude
      );
    } catch (error) {
      throw new Error(`Failed to calculate distance: ${error.message}`);
    }
  }

  /**
   * Search for places by query
   * @param {string} query - Search query
   * @param {Object} options - Search options
   * @returns {Promise<Array>} Search results
   */
  async searchPlaces(query, options = {}) {
    if (!query || query.trim().length === 0) {
      throw new Error('Search query is required');
    }

    if (this.isApiAvailable && window.google.maps.places) {
      return this.searchPlacesWithGoogle(query, options);
    } else {
      return this.searchPlacesWithMock(query, options);
    }
  }

  /**
   * Search places using Google Places API
   * @param {string} query - Search query
   * @param {Object} options - Search options
   * @returns {Promise<Array>} Search results
   */
  async searchPlacesWithGoogle(query, options) {
    return new Promise((resolve, reject) => {
      const service = new window.google.maps.places.PlacesService(document.createElement('div'));
      
      const request = {
        query,
        ...options
      };

      service.textSearch(request, (results, status) => {
        if (status === 'OK') {
          const formattedResults = results.map(place => ({
            name: place.name,
            address: place.formatted_address,
            location: {
              latitude: place.geometry.location.lat(),
              longitude: place.geometry.location.lng()
            },
            placeId: place.place_id,
            types: place.types
          }));
          resolve(formattedResults);
        } else {
          reject(new Error(`Places search failed: ${status}`));
        }
      });
    });
  }

  /**
   * Mock places search for development
   * @param {string} query - Search query
   * @param {Object} options - Search options
   * @returns {Promise<Array>} Mock search results
   */
  async searchPlacesWithMock(query, options) {
    await new Promise(resolve => setTimeout(resolve, 800));

    const mockPlaces = [
      {
        name: `${query} School`,
        address: `123 ${query} Street, Mock City, MC 00000`,
        location: this.generateRandomCoordinates(40.7128, -74.0060, 2000),
        placeId: `mock_school_${Date.now()}`,
        types: ['school', 'establishment']
      },
      {
        name: `${query} Park`,
        address: `456 ${query} Avenue, Mock City, MC 00000`,
        location: this.generateRandomCoordinates(40.7128, -74.0060, 2000),
        placeId: `mock_park_${Date.now()}`,
        types: ['park', 'establishment']
      },
      {
        name: `${query} Mall`,
        address: `789 ${query} Boulevard, Mock City, MC 00000`,
        location: this.generateRandomCoordinates(40.7128, -74.0060, 2000),
        placeId: `mock_mall_${Date.now()}`,
        types: ['shopping_mall', 'establishment']
      }
    ];

    return mockPlaces;
  }
}

// Create and export singleton instance
export const geocodingService = new GeocodingService();

// Export individual functions for convenience
export const geocodeAddress = (address) => geocodingService.geocodeAddress(address);
export const reverseGeocode = (lat, lng) => geocodingService.reverseGeocode(lat, lng);
export const searchPlaces = (query, options) => geocodingService.searchPlaces(query, options);
export const calculateDistanceBetweenAddresses = (address1, address2) => 
  geocodingService.calculateDistanceBetweenAddresses(address1, address2);