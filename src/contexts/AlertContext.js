import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { 
  addAlert, 
  getAlerts, 
  markAlertAsRead, 
  subscribeToAlerts 
} from '../services/firebase/firestore';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { ALERT_TYPES, ALERT_SEVERITY } from '../utils/constants';

const AlertContext = createContext();

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
};

export const AlertProvider = ({ children }) => {
  const [alerts, setAlerts] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();

  // Load initial alerts
  useEffect(() => {
    if (user) {
      loadAlerts();
    } else {
      setAlerts([]);
      setUnreadCount(0);
    }
  }, [user]);

  // Subscribe to real-time alerts
  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToAlerts(user.uid, (alertsData) => {
      setAlerts(alertsData);
      const unread = alertsData.filter(alert => !alert.isRead).length;
      setUnreadCount(unread);
    });

    return unsubscribe;
  }, [user]);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      setError('');
      const alertsData = await getAlerts(user.uid);
      setAlerts(alertsData);
      const unread = alertsData.filter(alert => !alert.isRead).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Error loading alerts:', error);
      setError('Failed to load alerts');
    } finally {
      setLoading(false);
    }
  };

  const createAlert = async (alertData) => {
    try {
      setError('');
      const alertId = await addAlert({
        ...alertData,
        guardianId: user.uid,
        isRead: false
      });

      // Show local notification
      await showLocalNotification(alertData);

      return alertId;
    } catch (error) {
      console.error('Error creating alert:', error);
      setError('Failed to create alert');
      throw error;
    }
  };

  const markAsRead = async (alertId) => {
    try {
      setError('');
      await markAlertAsRead(alertId);
      
      // Update local state
      setAlerts(prev => 
        prev.map(alert => 
          alert.id === alertId ? { ...alert, isRead: true } : alert
        )
      );
      
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking alert as read:', error);
      setError('Failed to mark alert as read');
      throw error;
    }
  };

  const markAllAsRead = async () => {
    try {
      setError('');
      const unreadAlerts = alerts.filter(alert => !alert.isRead);
      
      await Promise.all(
        unreadAlerts.map(alert => markAlertAsRead(alert.id))
      );

      // Update local state
      setAlerts(prev => 
        prev.map(alert => ({ ...alert, isRead: true }))
      );
      
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all alerts as read:', error);
      setError('Failed to mark all alerts as read');
      throw error;
    }
  };

  const showLocalNotification = async (alertData) => {
    try {
      if (Capacitor.isNativePlatform()) {
        // Request permission for local notifications
        const permission = await LocalNotifications.requestPermissions();
        
        if (permission.display === 'granted') {
          await LocalNotifications.schedule({
            notifications: [
              {
                title: getAlertTitle(alertData.type),
                body: alertData.message,
                id: Math.floor(Math.random() * 10000),
                schedule: { at: new Date(Date.now() + 1000) },
                sound: 'beep.wav',
                attachments: null,
                actionTypeId: '',
                extra: {
                  alertId: alertData.id,
                  type: alertData.type
                }
              }
            ]
          });
        }
      } else {
        // Browser notifications
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(getAlertTitle(alertData.type), {
            body: alertData.message,
            icon: '/icons/icon-192x192.png'
          });
        }
      }
    } catch (error) {
      console.error('Error showing local notification:', error);
    }
  };

  const getAlertTitle = (alertType) => {
    switch (alertType) {
      case ALERT_TYPES.GEOFENCE_ENTER:
        return 'Safe Zone Entered';
      case ALERT_TYPES.GEOFENCE_EXIT:
        return 'Safe Zone Left!';
      case ALERT_TYPES.LOW_BATTERY:
        return 'Low Battery Alert';
      case ALERT_TYPES.NO_LOCATION:
        return 'Location Unavailable';
      case ALERT_TYPES.DEVICE_OFFLINE:
        return 'Device Offline';
      default:
        return 'SafeLink Alert';
    }
  };

  const getAlertSeverity = (alertType) => {
    switch (alertType) {
      case ALERT_TYPES.GEOFENCE_EXIT:
        return ALERT_SEVERITY.HIGH;
      case ALERT_TYPES.DEVICE_OFFLINE:
        return ALERT_SEVERITY.MEDIUM;
      case ALERT_TYPES.LOW_BATTERY:
        return ALERT_SEVERITY.MEDIUM;
      case ALERT_TYPES.GEOFENCE_ENTER:
        return ALERT_SEVERITY.LOW;
      case ALERT_TYPES.NO_LOCATION:
        return ALERT_SEVERITY.MEDIUM;
      default:
        return ALERT_SEVERITY.MEDIUM;
    }
  };

  const clearError = () => setError('');

  const value = {
    alerts,
    unreadCount,
    loading,
    error,
    createAlert,
    markAsRead,
    markAllAsRead,
    loadAlerts,
    clearError,
    getAlertSeverity
  };

  return (
    <AlertContext.Provider value={value}>
      {children}
    </AlertContext.Provider>
  );
};

export { AlertContext };