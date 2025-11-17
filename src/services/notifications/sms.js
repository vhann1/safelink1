import { ALERT_TYPES, ALERT_SEVERITY } from '../../utils/constants';

/**
 * SMS Notification Service for sending text message alerts
 * Supports multiple SMS gateways with fallback options
 */
class SmsService {
  constructor() {
    this.isEnabled = false;
    this.provider = null;
    this.config = {
      enabled: false,
      provider: 'twilio', // twilio, vonage, aws-sns, custom
      fromNumber: '',
      maxRetries: 3,
      retryDelay: 5000,
      rateLimit: 10 // messages per minute
    };
    
    this.rateLimitCount = 0;
    this.rateLimitReset = Date.now();
    this.messageQueue = [];
    this.isProcessingQueue = false;
    
    this.init();
  }

  /**
   * Initialize SMS service
   */
  async init() {
    try {
      // Load configuration from environment or settings
      this.config = {
        ...this.config,
        enabled: process.env.REACT_APP_ENABLE_SMS_ALERTS === 'true',
        provider: process.env.REACT_APP_SMS_PROVIDER || 'twilio',
        fromNumber: process.env.REACT_APP_SMS_FROM_NUMBER || '',
        accountSid: process.env.REACT_APP_TWILIO_ACCOUNT_SID,
        authToken: process.env.REACT_APP_TWILIO_AUTH_TOKEN,
        apiKey: process.env.REACT_APP_VONAGE_API_KEY,
        apiSecret: process.env.REACT_APP_VONAGE_API_SECRET
      };

      this.isEnabled = this.config.enabled && this.validateConfiguration();

      if (this.isEnabled) {
        console.log('SMS service initialized with provider:', this.config.provider);
      } else {
        console.warn('SMS service disabled - check configuration');
      }

      // Start processing queue
      this.startQueueProcessor();

    } catch (error) {
      console.error('SMS service initialization error:', error);
      this.isEnabled = false;
    }
  }

  /**
   * Validate SMS configuration
   * @returns {boolean} True if configuration is valid
   */
  validateConfiguration() {
    const { provider, fromNumber } = this.config;

    if (!fromNumber) {
      console.error('SMS from number is required');
      return false;
    }

    switch (provider) {
      case 'twilio':
        if (!this.config.accountSid || !this.config.authToken) {
          console.error('Twilio requires account SID and auth token');
          return false;
        }
        break;
      
      case 'vonage':
        if (!this.config.apiKey || !this.config.apiSecret) {
          console.error('Vonage requires API key and secret');
          return false;
        }
        break;
      
      case 'aws-sns':
        if (!process.env.REACT_APP_AWS_ACCESS_KEY || !process.env.REACT_APP_AWS_SECRET_KEY) {
          console.error('AWS SNS requires access key and secret key');
          return false;
        }
        break;
      
      case 'custom':
        if (!process.env.REACT_APP_SMS_API_URL) {
          console.error('Custom SMS provider requires API URL');
          return false;
        }
        break;
      
      default:
        console.error('Unknown SMS provider:', provider);
        return false;
    }

    return true;
  }

  /**
   * Send SMS notification
   * @param {string} to - Phone number to send to
   * @param {string} message - Message content
   * @param {Object} options - Additional options
   * @returns {Promise<Object>} Send result
   */
  async sendSms(to, message, options = {}) {
    try {
      if (!this.isEnabled) {
        throw new Error('SMS service is disabled');
      }

      if (!this.isValidPhoneNumber(to)) {
        throw new Error('Invalid phone number format');
      }

      if (!message || message.trim().length === 0) {
        throw new Error('Message content is required');
      }

      // Check rate limiting
      if (this.isRateLimited()) {
        console.warn('Rate limit exceeded, queuing message');
        return this.queueMessage(to, message, options);
      }

      const formattedMessage = this.formatMessage(message, options);
      const result = await this.sendWithProvider(to, formattedMessage, options);

      this.rateLimitCount++;
      console.log('SMS sent successfully:', result);

      return {
        success: true,
        messageId: result.messageId || result.sid || Date.now().toString(),
        provider: this.config.provider,
        to,
        timestamp: new Date()
      };

    } catch (error) {
      console.error('Send SMS error:', error);
      
      // Retry if applicable
      if (options.retryCount < (options.maxRetries || this.config.maxRetries)) {
        console.log(`Retrying SMS (${(options.retryCount || 0) + 1}/${this.config.maxRetries})`);
        return this.retrySend(to, message, options);
      }

      return {
        success: false,
        error: error.message,
        to,
        timestamp: new Date()
      };
    }
  }

  /**
   * Send SMS using configured provider
   * @param {string} to - Phone number
   * @param {string} message - Formatted message
   * @param {Object} options - Send options
   * @returns {Promise<Object>} Provider response
   */
  async sendWithProvider(to, message, options) {
    switch (this.config.provider) {
      case 'twilio':
        return await this.sendWithTwilio(to, message, options);
      
      case 'vonage':
        return await this.sendWithVonage(to, message, options);
      
      case 'aws-sns':
        return await this.sendWithAwsSns(to, message, options);
      
      case 'custom':
        return await this.sendWithCustomProvider(to, message, options);
      
      default:
        throw new Error(`Unsupported SMS provider: ${this.config.provider}`);
    }
  }

  /**
   * Send SMS using Twilio
   * @param {string} to - Phone number
   * @param {string} message - Message content
   * @param {Object} options - Send options
   * @returns {Promise<Object>} Twilio response
   */
  async sendWithTwilio(to, message, options) {
    try {
      // In a real implementation, you'd make an API call to Twilio
      // This is a mock implementation for development
      
      /* Real implementation would be:
      const twilio = require('twilio');
      const client = twilio(this.config.accountSid, this.config.authToken);
      
      const result = await client.messages.create({
        body: message,
        from: this.config.fromNumber,
        to: to
      });

      return result;
      */

      // Mock implementation for development
      await this.simulateApiCall();
      
      return {
        sid: `SM${Date.now()}${Math.random().toString(36).substr(2, 9)}`,
        status: 'sent',
        to,
        dateCreated: new Date()
      };

    } catch (error) {
      throw new Error(`Twilio error: ${error.message}`);
    }
  }

  /**
   * Send SMS using Vonage (formerly Nexmo)
   * @param {string} to - Phone number
   * @param {string} message - Message content
   * @param {Object} options - Send options
   * @returns {Promise<Object>} Vonage response
   */
  async sendWithVonage(to, message, options) {
    try {
      // Mock implementation for development
      await this.simulateApiCall();
      
      return {
        'message-id': `${Date.now()}-${Math.random().toString(36).substr(2, 8)}`,
        status: '0',
        'remaining-balance': '100.00',
        'message-price': '0.05',
        to
      };

    } catch (error) {
      throw new Error(`Vonage error: ${error.message}`);
    }
  }

  /**
   * Send SMS using AWS SNS
   * @param {string} to - Phone number
   * @param {string} message - Message content
   * @param {Object} options - Send options
   * @returns {Promise<Object>} AWS SNS response
   */
  async sendWithAwsSns(to, message, options) {
    try {
      // Mock implementation for development
      await this.simulateApiCall();
      
      return {
        MessageId: `${Date.now()}-${Math.random().toString(36).substr(2, 8)}`,
        ResponseMetadata: { RequestId: `req-${Date.now()}` },
        to
      };

    } catch (error) {
      throw new Error(`AWS SNS error: ${error.message}`);
    }
  }

  /**
   * Send SMS using custom provider
   * @param {string} to - Phone number
   * @param {string} message - Message content
   * @param {Object} options - Send options
   * @returns {Promise<Object>} Custom provider response
   */
  async sendWithCustomProvider(to, message, options) {
    try {
      const apiUrl = process.env.REACT_APP_SMS_API_URL;
      const apiKey = process.env.REACT_APP_SMS_API_KEY;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          to,
          message,
          from: this.config.fromNumber,
          ...options
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();

    } catch (error) {
      throw new Error(`Custom provider error: ${error.message}`);
    }
  }

  /**
   * Format message for SMS
   * @param {string} message - Original message
   * @param {Object} options - Formatting options
   * @returns {string} Formatted message
   */
  formatMessage(message, options) {
    const { alertType, severity, trackeeName, geofenceName } = options;
    
    let formattedMessage = message;

    // Add emojis based on alert type and severity
    if (options.includeEmojis !== false) {
      const emoji = this.getAlertEmoji(alertType, severity);
      if (emoji) {
        formattedMessage = `${emoji} ${formattedMessage}`;
      }
    }

    // Truncate if too long (SMS character limit)
    const maxLength = options.maxLength || 160;
    if (formattedMessage.length > maxLength) {
      formattedMessage = formattedMessage.substring(0, maxLength - 3) + '...';
    }

    // Add timestamp if requested
    if (options.includeTimestamp) {
      const timestamp = new Date().toLocaleTimeString();
      formattedMessage += ` [${timestamp}]`;
    }

    return formattedMessage;
  }

  /**
   * Get emoji for alert type and severity
   * @param {string} alertType - Type of alert
   * @param {string} severity - Alert severity
   * @returns {string} Emoji character
   */
  getAlertEmoji(alertType, severity) {
    switch (alertType) {
      case ALERT_TYPES.GEOFENCE_EXIT:
        return '🚨'; // Red siren
      
      case ALERT_TYPES.GEOFENCE_ENTER:
        return '✅'; // Green check
      
      case ALERT_TYPES.LOW_BATTERY:
        return '🔋'; // Battery
      
      case ALERT_TYPES.DEVICE_OFFLINE:
        return '📴'; // Mobile off
      
      default:
        switch (severity) {
          case ALERT_SEVERITY.CRITICAL:
            return '🚨';
          case ALERT_SEVERITY.HIGH:
            return '⚠️';
          case ALERT_SEVERITY.MEDIUM:
            return 'ℹ️';
          default:
            return '📱';
        }
    }
  }

  /**
   * Send geofence alert SMS
   * @param {string} phoneNumber - Guardian phone number
   * @param {string} trackeeName - Trackee name
   * @param {string} geofenceName - Geofence name
   * @param {string} action - 'entered' or 'exited'
   * @param {Object} location - Location data
   * @returns {Promise<Object>} Send result
   */
  async sendGeofenceAlert(phoneNumber, trackeeName, geofenceName, action, location = null) {
    const actionText = action === 'entered' ? 'entered' : 'left';
    let message = `${trackeeName} has ${actionText} ${geofenceName}`;

    if (location) {
      const mapsUrl = this.generateMapsUrl(location.latitude, location.longitude);
      message += ` - Location: ${mapsUrl}`;
    }

    return await this.sendSms(phoneNumber, message, {
      alertType: action === 'entered' ? ALERT_TYPES.GEOFENCE_ENTER : ALERT_TYPES.GEOFENCE_EXIT,
      severity: action === 'exited' ? ALERT_SEVERITY.HIGH : ALERT_SEVERITY.LOW,
      trackeeName,
      geofenceName,
      includeEmojis: true,
      includeTimestamp: true
    });
  }

  /**
   * Send low battery alert SMS
   * @param {string} phoneNumber - Guardian phone number
   * @param {string} trackeeName - Trackee name
   * @param {number} batteryLevel - Battery percentage
   * @returns {Promise<Object>} Send result
   */
  async sendLowBatteryAlert(phoneNumber, trackeeName, batteryLevel) {
    const message = `${trackeeName}'s device battery is low (${batteryLevel}%). Please charge soon.`;

    return await this.sendSms(phoneNumber, message, {
      alertType: ALERT_TYPES.LOW_BATTERY,
      severity: ALERT_SEVERITY.MEDIUM,
      trackeeName,
      batteryLevel,
      includeEmojis: true
    });
  }

  /**
   * Send device offline alert SMS
   * @param {string} phoneNumber - Guardian phone number
   * @param {string} trackeeName - Trackee name
   * @returns {Promise<Object>} Send result
   */
  async sendDeviceOfflineAlert(phoneNumber, trackeeName) {
    const message = `${trackeeName}'s device is offline. No location updates received.`;

    return await this.sendSms(phoneNumber, message, {
      alertType: ALERT_TYPES.DEVICE_OFFLINE,
      severity: ALERT_SEVERITY.HIGH,
      trackeeName,
      includeEmojis: true,
      includeTimestamp: true
    });
  }

  /**
   * Generate Google Maps URL from coordinates
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @returns {string} Google Maps URL
   */
  generateMapsUrl(lat, lng) {
    return `https://maps.google.com/?q=${lat},${lng}`;
  }

  /**
   * Validate phone number format
   * @param {string} phoneNumber - Phone number to validate
   * @returns {boolean} True if valid
   */
  isValidPhoneNumber(phoneNumber) {
    if (!phoneNumber) return false;

    // Basic international phone number validation
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    const cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');
    
    return phoneRegex.test(cleaned) && cleaned.length >= 10;
  }

  /**
   * Format phone number to E.164 format
   * @param {string} phoneNumber - Phone number to format
   * @returns {string} Formatted phone number
   */
  formatPhoneNumber(phoneNumber) {
    if (!phoneNumber) return '';

    // Remove all non-digit characters except leading +
    let cleaned = phoneNumber.replace(/[^\d+]/g, '');

    // Ensure it starts with +
    if (!cleaned.startsWith('+')) {
      // Assume US number for demo - in real app, you'd use a proper library
      cleaned = '+1' + cleaned.replace(/^1/, '');
    }

    return cleaned;
  }

  /**
   * Check if rate limited
   * @returns {boolean} True if rate limited
   */
  isRateLimited() {
    const now = Date.now();
    
    // Reset counter if minute has passed
    if (now - this.rateLimitReset > 60000) {
      this.rateLimitCount = 0;
      this.rateLimitReset = now;
    }

    return this.rateLimitCount >= this.config.rateLimit;
  }

  /**
   * Queue message for later sending
   * @param {string} to - Phone number
   * @param {string} message - Message content
   * @param {Object} options - Send options
   * @returns {Promise<Object>} Queue result
   */
  async queueMessage(to, message, options) {
    const queuedMessage = {
      to,
      message,
      options: {
        ...options,
        queuedAt: Date.now(),
        retryCount: options.retryCount || 0
      },
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };

    this.messageQueue.push(queuedMessage);
    
    // Start processing if not already running
    if (!this.isProcessingQueue) {
      this.processQueue();
    }

    return {
      success: true,
      queued: true,
      messageId: queuedMessage.id,
      position: this.messageQueue.length
    };
  }

  /**
   * Process message queue
   */
  async processQueue() {
    if (this.isProcessingQueue || this.messageQueue.length === 0) {
      return;
    }

    this.isProcessingQueue = true;

    try {
      while (this.messageQueue.length > 0 && !this.isRateLimited()) {
        const message = this.messageQueue[0]; // Peek at first message
        
        try {
          const result = await this.sendSms(message.to, message.message, message.options);
          
          if (result.success) {
            // Remove from queue on success
            this.messageQueue.shift();
          } else {
            // Move to end for retry or remove if max retries
            if (message.options.retryCount >= this.config.maxRetries) {
              this.messageQueue.shift();
              console.error('Max retries exceeded for message:', message.id);
            } else {
              const failedMessage = this.messageQueue.shift();
              failedMessage.options.retryCount = (failedMessage.options.retryCount || 0) + 1;
              this.messageQueue.push(failedMessage);
            }
          }
        } catch (error) {
          console.error('Queue processing error:', error);
          // Move failed message to end
          const failedMessage = this.messageQueue.shift();
          this.messageQueue.push(failedMessage);
        }

        // Small delay between sends
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    } finally {
      this.isProcessingQueue = false;
      
      // Schedule next processing if queue not empty
      if (this.messageQueue.length > 0) {
        setTimeout(() => this.processQueue(), 5000);
      }
    }
  }

  /**
   * Start queue processor
   */
  startQueueProcessor() {
    setInterval(() => {
      if (this.messageQueue.length > 0 && !this.isProcessingQueue) {
        this.processQueue();
      }
    }, 10000); // Check queue every 10 seconds
  }

  /**
   * Retry sending SMS
   * @param {string} to - Phone number
   * @param {string} message - Message content
   * @param {Object} options - Send options
   * @returns {Promise<Object>} Retry result
   */
  async retrySend(to, message, options) {
    const retryCount = (options.retryCount || 0) + 1;
    const retryDelay = options.retryDelay || this.config.retryDelay;

    await new Promise(resolve => setTimeout(resolve, retryDelay));

    return await this.sendSms(to, message, {
      ...options,
      retryCount
    });
  }

  /**
   * Simulate API call delay
   * @returns {Promise<void>}
   */
  async simulateApiCall() {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
    
    // Simulate occasional failures for testing
    if (Math.random() < 0.1) { // 10% failure rate in development
      throw new Error('Simulated API failure');
    }
  }

  /**
   * Get SMS service status
   * @returns {Object} Service status
   */
  getStatus() {
    return {
      enabled: this.isEnabled,
      provider: this.config.provider,
      rateLimit: {
        current: this.rateLimitCount,
        limit: this.config.rateLimit,
        resetIn: Math.max(0, 60000 - (Date.now() - this.rateLimitReset))
      },
      queue: {
        length: this.messageQueue.length,
        processing: this.isProcessingQueue
      },
      configuration: {
        fromNumber: this.config.fromNumber,
        maxRetries: this.config.maxRetries
      }
    };
  }

  /**
   * Enable/disable SMS service
   * @param {boolean} enabled - Whether to enable service
   */
  setEnabled(enabled) {
    this.isEnabled = enabled && this.validateConfiguration();
    
    if (this.isEnabled) {
      console.log('SMS service enabled');
    } else {
      console.log('SMS service disabled');
    }
  }

  /**
   * Update SMS configuration
   * @param {Object} newConfig - New configuration
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    this.isEnabled = this.validateConfiguration();
  }

  /**
   * Clear message queue
   */
  clearQueue() {
    this.messageQueue = [];
    console.log('SMS message queue cleared');
  }

  /**
   * Get queued messages
   * @returns {Array} Queued messages
   */
  getQueuedMessages() {
    return [...this.messageQueue];
  }
}

// Create and export singleton instance
export const smsService = new SmsService();

// Export individual functions for convenience
export const sendSms = (to, message, options) => smsService.sendSms(to, message, options);
export const sendGeofenceAlertSms = (phoneNumber, trackeeName, geofenceName, action, location) => 
  smsService.sendGeofenceAlert(phoneNumber, trackeeName, geofenceName, action, location);
export const sendLowBatteryAlertSms = (phoneNumber, trackeeName, batteryLevel) => 
  smsService.sendLowBatteryAlert(phoneNumber, trackeeName, batteryLevel);
export const sendDeviceOfflineAlertSms = (phoneNumber, trackeeName) => 
  smsService.sendDeviceOfflineAlert(phoneNumber, trackeeName);
export const getSmsStatus = () => smsService.getStatus();
export const setSmsEnabled = (enabled) => smsService.setEnabled(enabled);
export const updateSmsConfig = (config) => smsService.updateConfig(config);
export const isValidPhone = (phoneNumber) => smsService.isValidPhoneNumber(phoneNumber);
export const formatPhone = (phoneNumber) => smsService.formatPhoneNumber(phoneNumber);