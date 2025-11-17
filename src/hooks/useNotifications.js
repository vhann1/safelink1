import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { LocalNotifications } from '@capacitor/local-notifications';
import { getFCMToken, onMessageListener } from '../services/firebase/config';

export const useNotifications = () => {
  const [fcmToken, setFcmToken] = useState('');
  const [permissionStatus, setPermissionStatus] = useState('prompt');
  const [error, setError] = useState('');

  // Initialize push notifications
  const initializePushNotifications = async () => {
    try {
      if (!Capacitor.isNativePlatform()) {
        // Web implementation
        const token = await getFCMToken();
        if (token) {
          setFcmToken(token);
        }
        return;
      }

      // Native implementation
      let permission = await PushNotifications.checkPermissions();
      
      if (permission.receive !== 'granted') {
        permission = await PushNotifications.requestPermissions();
      }
      
      setPermissionStatus(permission.receive);

      if (permission.receive === 'granted') {
        // Register with Apple/Google to receive push
        await PushNotifications.register();

        // Get FCM token for Firebase
        const token = await getFCMToken();
        if (token) {
          setFcmToken(token);
        }
      }

      // Listen for push notifications
      PushNotifications.addListener('pushNotificationReceived', (notification) => {
        console.log('Push notification received:', notification);
      });

      PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
        console.log('Push notification action performed:', notification);
      });

    } catch (error) {
      console.error('Error initializing push notifications:', error);
      setError('Failed to initialize push notifications');
    }
  };

  // Initialize local notifications
  const initializeLocalNotifications = async () => {
    try {
      if (!Capacitor.isNativePlatform()) return;

      const permission = await LocalNotifications.requestPermissions();
      setPermissionStatus(permission.display);
    } catch (error) {
      console.error('Error initializing local notifications:', error);
    }
  };

  // Show local notification
  const showLocalNotification = async (title, body, extra = {}) => {
    try {
      if (Capacitor.isNativePlatform()) {
        await LocalNotifications.schedule({
          notifications: [
            {
              title,
              body,
              id: Math.floor(Math.random() * 10000),
              schedule: { at: new Date(Date.now() + 1000) },
              sound: 'beep.wav',
              extra
            }
          ]
        });
      } else {
        // Browser notifications
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(title, {
            body,
            icon: '/icons/icon-192x192.png'
          });
        }
      }
    } catch (error) {
      console.error('Error showing local notification:', error);
    }
  };

  // Request notification permissions
  const requestPermissions = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        const permission = await PushNotifications.requestPermissions();
        setPermissionStatus(permission.receive);
        return permission.receive === 'granted';
      } else {
        // Browser implementation
        const permission = await Notification.requestPermission();
        setPermissionStatus(permission);
        return permission === 'granted';
      }
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return false;
    }
  };

  const clearError = () => setError('');

  useEffect(() => {
    initializePushNotifications();
    initializeLocalNotifications();
  }, []);

  // Listen for foreground messages (web)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      onMessageListener().then(payload => {
        console.log('Foreground message received:', payload);
        if (payload.notification) {
          showLocalNotification(
            payload.notification.title,
            payload.notification.body,
            payload.data
          );
        }
      });
    }
  }, []);

  return {
    fcmToken,
    permissionStatus,
    error,
    initializePushNotifications,
    showLocalNotification,
    requestPermissions,
    clearError,
    hasPermission: permissionStatus === 'granted'
  };
};