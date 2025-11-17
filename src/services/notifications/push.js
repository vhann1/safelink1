import { messaging, getFCMToken, onMessageListener } from '../firebase/config';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

export class PushNotificationService {
  constructor() {
    this.isInitialized = false;
    this.token = null;
    this.messageCallbacks = new Set();
  }

  // Initialize push notifications
  async initialize() {
    if (this.isInitialized) return;

    try {
      // Get FCM token
      this.token = await getFCMToken();
      
      // Set up foreground message handler
      this.setupForegroundHandler();
      
      this.isInitialized = true;
      console.log('Push notifications initialized');
    } catch (error) {
      console.error('Error initializing push notifications:', error);
      throw error;
    }
  }

  // Set up foreground message handler
  setupForegroundHandler() {
    onMessageListener().then(payload => {
      this.handleMessage(payload);
    }).catch(error => {
      console.error('Error setting up message listener:', error);
    });
  }

  // Handle incoming message
  handleMessage(payload) {
    console.log('Received message:', payload);
    
    // Show local notification
    this.showLocalNotification(payload);
    
    // Notify callbacks
    this.messageCallbacks.forEach(callback => {
      callback(payload);
    });
  }

  // Show local notification
  async showLocalNotification(payload) {
    try {
      const { title, body } = this.extractNotificationData(payload);
      
      if (Capacitor.isNativePlatform()) {
        await LocalNotifications.schedule({
          notifications: [
            {
              title: title || 'SafeLink',
              body: body || 'New alert',
              id: Math.floor(Math.random() * 10000),
              schedule: { at: new Date(Date.now() + 1000) },
              sound: 'beep.wav',
              extra: payload.data || {}
            }
          ]
        });
      } else {
        // Browser notifications
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(title || 'SafeLink', {
            body: body || 'New alert',
            icon: '/icons/icon-192x192.png',
            data: payload.data || {}
          });
        }
      }
    } catch (error) {
      console.error('Error showing local notification:', error);
    }
  }

  // Extract notification data from payload
  extractNotificationData(payload) {
    if (payload.notification) {
      return {
        title: payload.notification.title,
        body: payload.notification.body
      };
    }
    
    if (payload.data) {
      return {
        title: payload.data.title || 'SafeLink',
        body: payload.data.body || 'New alert'
      };
    }
    
    return {
      title: 'SafeLink',
      body: 'New alert'
    };
  }

  // Get FCM token
  getToken() {
    return this.token;
  }

  // Register message callback
  onMessage(callback) {
    this.messageCallbacks.add(callback);
    
    // Return unsubscribe function
    return () => {
      this.messageCallbacks.delete(callback);
    };
  }

  // Check if supported
  isSupported() {
    return 'Notification' in window || Capacitor.isNativePlatform();
  }

  // Request permission
  async requestPermission() {
    try {
      if (Capacitor.isNativePlatform()) {
        // For native, permissions are handled by Capacitor
        return 'granted';
      } else {
        const permission = await Notification.requestPermission();
        return permission;
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return 'denied';
    }
  }

  // Cleanup
  destroy() {
    this.messageCallbacks.clear();
    this.isInitialized = false;
    this.token = null;
  }
}

// Singleton instance
export const pushNotificationService = new PushNotificationService();