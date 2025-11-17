import { 
  getToken, 
  onMessage, 
  deleteToken,
  isSupported 
} from 'firebase/messaging';
import { messaging } from './config';
import { doc, setDoc, getDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from './config';

/**
 * Firebase Cloud Messaging service for push notifications
 */
class MessagingService {
  constructor() {
    this.isSupported = false;
    this.currentToken = null;
    this.messageCallbacks = new Set();
    this.init();
  }

  /**
   * Initialize messaging service
   */
  async init() {
    try {
      this.isSupported = await isSupported();
      
      if (!this.isSupported) {
        console.warn('Firebase Messaging is not supported in this environment');
        return;
      }

      console.log('Firebase Messaging initialized');
    } catch (error) {
      console.error('Messaging initialization error:', error);
      this.isSupported = false;
    }
  }

  /**
   * Request notification permission
   * @returns {Promise<boolean>} True if permission granted
   */
  async requestPermission() {
    try {
      if (!this.isSupported) {
        console.warn('Messaging not supported');
        return false;
      }

      const permission = await Notification.requestPermission();
      
      if (permission === 'granted') {
        console.log('Notification permission granted');
        return true;
      } else {
        console.warn('Notification permission denied');
        return false;
      }
    } catch (error) {
      console.error('Permission request error:', error);
      return false;
    }
  }

  /**
   * Get FCM token for current device
   * @returns {Promise<string|null>} FCM token
   */
  async getToken() {
    try {
      if (!this.isSupported) {
        console.warn('Messaging not supported');
        return null;
      }

      // Check if we already have permission
      if (Notification.permission !== 'granted') {
        const granted = await this.requestPermission();
        if (!granted) {
          return null;
        }
      }

      // Get FCM token
      this.currentToken = await getToken(messaging, {
        vapidKey: process.env.REACT_APP_FCM_VAPID_KEY || 'BLabA7RhJ0d_h6BQJqo9E6Tq7QeRkM0VvX7QeRkM0VvX7QeRkM0VvX7QeRkM0VvX7Qe'
      });

      if (this.currentToken) {
        console.log('FCM token obtained:', this.currentToken);
        await this.saveTokenToFirestore(this.currentToken);
        return this.currentToken;
      } else {
        console.log('No registration token available');
        return null;
      }
    } catch (error) {
      console.error('Get token error:', error);
      return null;
    }
  }

  /**
   * Save FCM token to Firestore
   * @param {string} token - FCM token
   */
  async saveTokenToFirestore(token) {
    try {
      const user = auth.currentUser;
      if (!user) {
        console.warn('No user logged in, cannot save token');
        return;
      }

      const userTokensRef = doc(db, 'userTokens', user.uid);
      
      await setDoc(userTokensRef, {
        tokens: arrayUnion(token),
        updatedAt: new Date()
      }, { merge: true });

      console.log('FCM token saved to Firestore');
    } catch (error) {
      console.error('Save token to Firestore error:', error);
    }
  }

  /**
   * Remove FCM token from Firestore
   * @param {string} token - FCM token to remove
   */
  async removeTokenFromFirestore(token) {
    try {
      const user = auth.currentUser;
      if (!user) return;

      const userTokensRef = doc(db, 'userTokens', user.uid);
      
      await updateDoc(userTokensRef, {
        tokens: arrayRemove(token),
        updatedAt: new Date()
      });

      console.log('FCM token removed from Firestore');
    } catch (error) {
      console.error('Remove token from Firestore error:', error);
    }
  }

  /**
   * Delete FCM token
   * @returns {Promise<boolean>} True if token deleted
   */
  async deleteToken() {
    try {
      if (!this.isSupported || !this.currentToken) {
        return false;
      }

      await deleteToken(messaging);
      await this.removeTokenFromFirestore(this.currentToken);
      
      this.currentToken = null;
      console.log('FCM token deleted');
      return true;
    } catch (error) {
      console.error('Delete token error:', error);
      return false;
    }
  }

  /**
   * Set up foreground message handler
   * @returns {Function} Unsubscribe function
   */
  onForegroundMessage() {
    if (!this.isSupported) {
      console.warn('Messaging not supported');
      return () => {};
    }

    return onMessage(messaging, (payload) => {
      console.log('Foreground message received:', payload);
      
      // Notify all registered callbacks
      this.messageCallbacks.forEach(callback => {
        callback(payload);
      });

      // Show notification if not handled by callbacks
      if (this.messageCallbacks.size === 0) {
        this.showNotification(payload);
      }
    });
  }

  /**
   * Show browser notification
   * @param {Object} payload - FCM message payload
   */
  showNotification(payload) {
    if (!('Notification' in window)) {
      console.warn('Browser notifications not supported');
      return;
    }

    if (Notification.permission !== 'granted') {
      console.warn('Notification permission not granted');
      return;
    }

    const notificationTitle = payload.notification?.title || 'SafeLink';
    const notificationOptions = {
      body: payload.notification?.body || 'New alert',
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-72x72.png',
      tag: payload.messageId || Date.now().toString(),
      data: payload.data || {},
      requireInteraction: true,
      actions: [
        {
          action: 'view',
          title: 'View Details'
        },
        {
          action: 'dismiss',
          title: 'Dismiss'
        }
      ]
    };

    const notification = new Notification(notificationTitle, notificationOptions);

    // Handle notification click
    notification.onclick = () => {
      window.focus();
      notification.close();
      
      // Handle custom actions based on payload data
      if (payload.data?.screen) {
        // Navigate to specific screen
        window.location.href = `/#/${payload.data.screen}`;
      }
    };

    // Handle notification action buttons
    notification.addEventListener('notificationclick', (event) => {
      event.notification.close();
      
      switch (event.action) {
        case 'view':
          // Navigate to alerts screen
          window.location.href = '/#/alerts';
          break;
        case 'dismiss':
          // Just dismiss the notification
          break;
        default:
          // Default behavior
          window.focus();
      }
    });

    // Auto-close after 10 seconds
    setTimeout(() => {
      notification.close();
    }, 10000);
  }

  /**
   * Register callback for incoming messages
   * @param {Function} callback - Callback function
   * @returns {Function} Unsubscribe function
   */
  onMessage(callback) {
    this.messageCallbacks.add(callback);
    
    return () => {
      this.messageCallbacks.delete(callback);
    };
  }

  /**
   * Send test notification (for development)
   * @param {string} title - Notification title
   * @param {string} body - Notification body
   * @param {Object} data - Additional data
   */
  async sendTestNotification(title = 'Test Notification', body = 'This is a test notification', data = {}) {
    try {
      // This would typically be done from your backend
      // For frontend testing, we'll just show a local notification
      if ('Notification' in window && Notification.permission === 'granted') {
        this.showNotification({
          notification: { title, body },
          data
        });
      } else {
        console.warn('Cannot show test notification - permission not granted');
      }
    } catch (error) {
      console.error('Send test notification error:', error);
    }
  }

  /**
   * Check if notifications are supported and enabled
   * @returns {Promise<Object>} Support status
   */
  async checkNotificationSupport() {
    const supportInfo = {
      supported: this.isSupported,
      permission: Notification.permission,
      serviceWorker: 'serviceWorker' in navigator,
      isTokenAvailable: !!this.currentToken
    };

    return supportInfo;
  }

  /**
   * Get current notification settings
   * @returns {Object} Notification settings
   */
  getNotificationSettings() {
    return {
      permission: Notification.permission,
      token: this.currentToken,
      supported: this.isSupported
    };
  }

  /**
   * Setup complete messaging with all handlers
   * @returns {Promise<Object>} Setup result
   */
  async setupMessaging() {
    try {
      if (!this.isSupported) {
        return { success: false, error: 'Messaging not supported' };
      }

      // Request permission
      const permissionGranted = await this.requestPermission();
      if (!permissionGranted) {
        return { success: false, error: 'Permission denied' };
      }

      // Get token
      const token = await this.getToken();
      if (!token) {
        return { success: false, error: 'Failed to get token' };
      }

      // Set up foreground message handler
      this.onForegroundMessage();

      return { 
        success: true, 
        token,
        permission: Notification.permission
      };
    } catch (error) {
      console.error('Messaging setup error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Clean up messaging resources
   */
  async cleanup() {
    try {
      this.messageCallbacks.clear();
      
      if (this.currentToken) {
        await this.deleteToken();
      }
    } catch (error) {
      console.error('Messaging cleanup error:', error);
    }
  }
}

// Import auth for user context
import { auth } from './config';

// Create and export singleton instance
export const messagingService = new MessagingService();

// Export individual functions for convenience
export const requestNotificationPermission = () => messagingService.requestPermission();
export const getFCMToken = () => messagingService.getToken();
export const deleteFCMToken = () => messagingService.deleteToken();
export const onMessageReceived = (callback) => messagingService.onMessage(callback);
export const setupMessaging = () => messagingService.setupMessaging();
export const checkNotificationSupport = () => messagingService.checkNotificationSupport();
export const sendTestNotification = (title, body, data) => messagingService.sendTestNotification(title, body, data);