// App Constants
export const APP_CONFIG = {
  NAME: 'SafeLink',
  VERSION: '1.0.0',
  DESCRIPTION: 'Geofencing Alert System for Personal Safety'
};

// Geofencing Constants
export const GEOFENCE_CONFIG = {
  DEFAULT_RADIUS: 100, // meters
  MIN_RADIUS: 50, // meters
  MAX_RADIUS: 5000, // meters
  LOCATION_ACCURACY_THRESHOLD: 50, // meters
  UPDATE_INTERVAL: 30000, // 30 seconds
  BACKGROUND_UPDATE_INTERVAL: 60000 // 1 minute
};

// Alert Types
export const ALERT_TYPES = {
  GEOFENCE_ENTER: 'geofence_enter',
  GEOFENCE_EXIT: 'geofence_exit',
  LOW_BATTERY: 'low_battery',
  NO_LOCATION: 'no_location',
  DEVICE_OFFLINE: 'device_offline'
};

// Alert Severity
export const ALERT_SEVERITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

// Notification Channels
export const NOTIFICATION_CHANNELS = {
  PUSH: 'push',
  SMS: 'sms',
  EMAIL: 'email'
};

// User Roles
export const USER_ROLES = {
  GUARDIAN: 'guardian',
  ADMIN: 'admin'
};

// Trackee Status
export const TRACKEE_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  PENDING: 'pending'
};

// Location Accuracy
export const LOCATION_ACCURACY = {
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low'
};

// Theme Colors
export const COLORS = {
  PRIMARY: '#2563eb',
  SECONDARY: '#64748b',
  SUCCESS: '#10b981',
  WARNING: '#f59e0b',
  ERROR: '#ef4444',
  INFO: '#3b82f6',
  DARK: '#1e293b',
  LIGHT: '#f8fafc'
};

// Breakpoints for responsive design
export const BREAKPOINTS = {
  XS: 0,
  SM: 600,
  MD: 900,
  LG: 1200,
  XL: 1536
};

// Local Storage Keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'safelink_auth_token',
  USER_DATA: 'safelink_user_data',
  SETTINGS: 'safelink_settings',
  FCM_TOKEN: 'safelink_fcm_token'
};

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  LOCATION_ERROR: 'Unable to access location services.',
  PERMISSION_DENIED: 'Permission denied. Please enable required permissions.',
  AUTH_ERROR: 'Authentication failed. Please try again.',
  UNKNOWN_ERROR: 'An unexpected error occurred.'
};

// Success Messages
export const SUCCESS_MESSAGES = {
  PROFILE_UPDATED: 'Profile updated successfully.',
  GEOFENCE_CREATED: 'Geofence created successfully.',
  TRACKEE_ADDED: 'Trackee added successfully.',
  SETTINGS_SAVED: 'Settings saved successfully.'
};