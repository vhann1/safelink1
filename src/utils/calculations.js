/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} Distance in meters
 */
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371000; // Earth's radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

/**
 * Check if a point is within a circle (geofence)
 * @param {Object} point - { latitude, longitude }
 * @param {Object} circle - { latitude, longitude, radius }
 * @returns {boolean} True if point is inside circle
 */
export const isPointInCircle = (point, circle) => {
  const distance = calculateDistance(
    point.latitude,
    point.longitude,
    circle.latitude,
    circle.longitude
  );
  return distance <= circle.radius;
};

/**
 * Calculate bearing between two points
 * @param {number} lat1 - Start latitude
 * @param {number} lon1 - Start longitude
 * @param {number} lat2 - End latitude
 * @param {number} lon2 - End longitude
 * @returns {number} Bearing in degrees (0-360)
 */
export const calculateBearing = (lat1, lon1, lat2, lon2) => {
  const startLat = lat1 * Math.PI / 180;
  const startLng = lon1 * Math.PI / 180;
  const destLat = lat2 * Math.PI / 180;
  const destLng = lon2 * Math.PI / 180;

  const y = Math.sin(destLng - startLng) * Math.cos(destLat);
  const x = Math.cos(startLat) * Math.sin(destLat) -
    Math.sin(startLat) * Math.cos(destLat) * Math.cos(destLng - startLng);
  let bearing = Math.atan2(y, x);
  bearing = bearing * 180 / Math.PI;
  return (bearing + 360) % 360;
};

/**
 * Calculate speed in km/h from distance and time
 * @param {number} distance - Distance in meters
 * @param {number} time - Time in seconds
 * @returns {number} Speed in km/h
 */
export const calculateSpeed = (distance, time) => {
  if (time === 0) return 0;
  const speedMs = distance / time;
  return speedMs * 3.6; // Convert m/s to km/h
};

/**
 * Calculate estimated time of arrival
 * @param {number} distance - Remaining distance in meters
 * @param {number} speed - Current speed in km/h
 * @returns {number} ETA in minutes
 */
export const calculateETA = (distance, speed) => {
  if (speed === 0) return Infinity;
  const timeHours = distance / 1000 / speed; // Convert to km and hours
  return timeHours * 60; // Convert to minutes
};

/**
 * Convert meters to readable distance string
 * @param {number} meters - Distance in meters
 * @returns {string} Formatted distance string
 */
export const formatDistance = (meters) => {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  } else {
    return `${(meters / 1000).toFixed(1)}km`;
  }
};

/**
 * Convert seconds to readable time string
 * @param {number} seconds - Time in seconds
 * @returns {string} Formatted time string
 */
export const formatTime = (seconds) => {
  if (seconds < 60) {
    return `${Math.round(seconds)}s`;
  } else if (seconds < 3600) {
    return `${Math.round(seconds / 60)}m`;
  } else {
    return `${(seconds / 3600).toFixed(1)}h`;
  }
};

/**
 * Calculate battery life estimate based on usage patterns
 * @param {number} currentBattery - Current battery percentage
 * @param {number} usageRate - Battery usage per hour (percentage)
 * @returns {Object} Battery info { hoursRemaining, minutesRemaining }
 */
export const calculateBatteryLife = (currentBattery, usageRate) => {
  if (usageRate <= 0) return { hoursRemaining: Infinity, minutesRemaining: Infinity };
  
  const hoursRemaining = currentBattery / usageRate;
  const minutesRemaining = hoursRemaining * 60;
  
  return {
    hoursRemaining: Math.round(hoursRemaining * 10) / 10,
    minutesRemaining: Math.round(minutesRemaining)
  };
};

/**
 * Calculate confidence score for location accuracy
 * @param {number} accuracy - Location accuracy in meters
 * @param {number} maxAccuracy - Maximum acceptable accuracy
 * @returns {number} Confidence score (0-1)
 */
export const calculateLocationConfidence = (accuracy, maxAccuracy = 100) => {
  if (accuracy <= 0) return 1;
  const confidence = 1 - (accuracy / maxAccuracy);
  return Math.max(0, Math.min(1, confidence));
};

/**
 * Generate random coordinates within a radius
 * @param {number} lat - Center latitude
 * @param {number} lng - Center longitude
 * @param {number} radius - Radius in meters
 * @returns {Object} Random coordinates { latitude, longitude }
 */
export const generateRandomCoordinates = (lat, lng, radius) => {
  const earthRadius = 6371000; // meters
  
  // Convert radius from meters to radians
  const radiusInRadians = radius / earthRadius;
  
  // Generate random bearing and distance
  const bearing = Math.random() * 2 * Math.PI;
  const distance = Math.random() * radiusInRadians;
  
  const lat1 = lat * Math.PI / 180;
  const lng1 = lng * Math.PI / 180;
  
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(distance) +
    Math.cos(lat1) * Math.sin(distance) * Math.cos(bearing)
  );
  
  const lng2 = lng1 + Math.atan2(
    Math.sin(bearing) * Math.sin(distance) * Math.cos(lat1),
    Math.cos(distance) - Math.sin(lat1) * Math.sin(lat2)
  );
  
  return {
    latitude: (lat2 * 180 / Math.PI),
    longitude: (lng2 * 180 / Math.PI)
  };
};