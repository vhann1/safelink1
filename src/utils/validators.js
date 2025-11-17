import { GEOFENCE_CONFIG } from './constants';

/**
 * Validate geofence data
 * @param {Object} geofence - Geofence data to validate
 * @returns {Object} Validation result { isValid: boolean, errors: array }
 */
export const validateGeofence = (geofence) => {
  const errors = [];

  if (!geofence.name || geofence.name.trim().length === 0) {
    errors.push('Geofence name is required');
  }

  if (geofence.name && geofence.name.length > 50) {
    errors.push('Geofence name must be less than 50 characters');
  }

  if (typeof geofence.latitude !== 'number' || isNaN(geofence.latitude)) {
    errors.push('Valid latitude is required');
  } else if (geofence.latitude < -90 || geofence.latitude > 90) {
    errors.push('Latitude must be between -90 and 90');
  }

  if (typeof geofence.longitude !== 'number' || isNaN(geofence.longitude)) {
    errors.push('Valid longitude is required');
  } else if (geofence.longitude < -180 || geofence.longitude > 180) {
    errors.push('Longitude must be between -180 and 180');
  }

  if (typeof geofence.radius !== 'number' || isNaN(geofence.radius)) {
    errors.push('Valid radius is required');
  } else if (geofence.radius < GEOFENCE_CONFIG.MIN_RADIUS) {
    errors.push(`Radius must be at least ${GEOFENCE_CONFIG.MIN_RADIUS} meters`);
  } else if (geofence.radius > GEOFENCE_CONFIG.MAX_RADIUS) {
    errors.push(`Radius must be less than ${GEOFENCE_CONFIG.MAX_RADIUS} meters`);
  }

  if (!['enter', 'exit', 'both'].includes(geofence.alertType)) {
    errors.push('Valid alert type is required');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate trackee data
 * @param {Object} trackee - Trackee data to validate
 * @returns {Object} Validation result { isValid: boolean, errors: array }
 */
export const validateTrackee = (trackee) => {
  const errors = [];

  if (!trackee.name || trackee.name.trim().length === 0) {
    errors.push('Trackee name is required');
  }

  if (trackee.name && trackee.name.length > 100) {
    errors.push('Trackee name must be less than 100 characters');
  }

  if (!['child', 'elderly', 'special_needs', 'other'].includes(trackee.type)) {
    errors.push('Valid trackee type is required');
  }

  if (!trackee.deviceId || trackee.deviceId.trim().length === 0) {
    errors.push('Device ID is required');
  }

  if (trackee.deviceId && trackee.deviceId.length > 50) {
    errors.push('Device ID must be less than 50 characters');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate user registration data
 * @param {Object} userData - User data to validate
 * @returns {Object} Validation result { isValid: boolean, errors: array }
 */
export const validateUserRegistration = (userData) => {
  const errors = [];

  if (!userData.name || userData.name.trim().length === 0) {
    errors.push('Full name is required');
  }

  if (userData.name && userData.name.length > 100) {
    errors.push('Full name must be less than 100 characters');
  }

  if (!userData.email || userData.email.trim().length === 0) {
    errors.push('Email address is required');
  } else if (!isValidEmail(userData.email)) {
    errors.push('Valid email address is required');
  }

  if (!userData.password) {
    errors.push('Password is required');
  } else if (userData.password.length < 6) {
    errors.push('Password must be at least 6 characters long');
  }

  if (userData.phone && !isValidPhone(userData.phone)) {
    errors.push('Valid phone number is required');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate location coordinates
 * @param {number} latitude - Latitude to validate
 * @param {number} longitude - Longitude to validate
 * @returns {Object} Validation result { isValid: boolean, errors: array }
 */
export const validateCoordinates = (latitude, longitude) => {
  const errors = [];

  if (typeof latitude !== 'number' || isNaN(latitude)) {
    errors.push('Valid latitude is required');
  } else if (latitude < -90 || latitude > 90) {
    errors.push('Latitude must be between -90 and 90');
  }

  if (typeof longitude !== 'number' || isNaN(longitude)) {
    errors.push('Valid longitude is required');
  } else if (longitude < -180 || longitude > 180) {
    errors.push('Longitude must be between -180 and 180');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate settings data
 * @param {Object} settings - Settings data to validate
 * @returns {Object} Validation result { isValid: boolean, errors: array }
 */
export const validateSettings = (settings) => {
  const errors = [];

  // Validate location settings
  if (settings.location) {
    if (typeof settings.location.updateInterval !== 'number' || 
        settings.location.updateInterval < 10 || 
        settings.location.updateInterval > 300) {
      errors.push('Update interval must be between 10 and 300 seconds');
    }
  }

  // Validate privacy settings
  if (settings.privacy) {
    const validRetentionPeriods = [7, 30, 90, 365, -1];
    if (!validRetentionPeriods.includes(settings.privacy.dataRetention)) {
      errors.push('Invalid data retention period');
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {Object} Validation result { isValid: boolean, score: number, feedback: array }
 */
export const validatePasswordStrength = (password) => {
  const feedback = [];
  let score = 0;

  if (!password) {
    return { isValid: false, score: 0, feedback: ['Password is required'] };
  }

  // Length check
  if (password.length >= 8) {
    score += 25;
  } else {
    feedback.push('Password should be at least 8 characters long');
  }

  // Upper case check
  if (/[A-Z]/.test(password)) {
    score += 25;
  } else {
    feedback.push('Include at least one uppercase letter');
  }

  // Lower case check
  if (/[a-z]/.test(password)) {
    score += 25;
  } else {
    feedback.push('Include at least one lowercase letter');
  }

  // Number check
  if (/\d/.test(password)) {
    score += 25;
  } else {
    feedback.push('Include at least one number');
  }

  // Special character check (bonus)
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    score += 10;
  }

  return {
    isValid: score >= 75,
    score: Math.min(score, 100),
    feedback: feedback.length === 0 ? ['Strong password'] : feedback
  };
};

// Helper functions (import from helpers if needed, but defined here for completeness)
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const isValidPhone = (phone) => {
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
  return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
};

/**
 * Sanitize user input
 * @param {string} input - Input to sanitize
 * @returns {string} Sanitized input
 */
export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  
  return input
    .trim()
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

/**
 * Validate file upload
 * @param {File} file - File to validate
 * @param {Object} options - Validation options
 * @returns {Object} Validation result { isValid: boolean, errors: array }
 */
export const validateFile = (file, options = {}) => {
  const {
    maxSize = 5 * 1024 * 1024, // 5MB default
    allowedTypes = ['image/jpeg', 'image/png', 'image/gif'],
    allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif']
  } = options;

  const errors = [];

  if (!file) {
    errors.push('File is required');
    return { isValid: false, errors };
  }

  // Check file size
  if (file.size > maxSize) {
    errors.push(`File size must be less than ${maxSize / 1024 / 1024}MB`);
  }

  // Check file type
  if (!allowedTypes.includes(file.type)) {
    errors.push(`File type must be one of: ${allowedTypes.join(', ')}`);
  }

  // Check file extension
  const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
  if (!allowedExtensions.includes(fileExtension)) {
    errors.push(`File extension must be one of: ${allowedExtensions.join(', ')}`);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};