import React from 'react';
import {
  Snackbar,
  Alert,
  IconButton,
  Box,
  Typography
} from '@mui/material';
import {
  Close,
  Notifications,
  Warning,
  CheckCircle,
  Error
} from '@mui/icons-material';

const Notification = ({ 
  open, 
  onClose, 
  message, 
  type = 'info',
  title,
  duration = 6000,
  position = { vertical: 'top', horizontal: 'right' }
}) => {
  const getAlertIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle />;
      case 'warning':
        return <Warning />;
      case 'error':
        return <Error />;
      case 'info':
      default:
        return <Notifications />;
    }
  };

  const getAlertSeverity = () => {
    switch (type) {
      case 'success':
        return 'success';
      case 'warning':
        return 'warning';
      case 'error':
        return 'error';
      case 'info':
      default:
        return 'info';
    }
  };

  const handleClose = (event, reason) => {
    if (reason === 'clickaway') {
      return;
    }
    onClose();
  };

  const action = (
    <IconButton
      size="small"
      aria-label="close"
      color="inherit"
      onClick={handleClose}
    >
      <Close fontSize="small" />
    </IconButton>
  );

  return (
    <Snackbar
      open={open}
      autoHideDuration={duration}
      onClose={handleClose}
      anchorOrigin={position}
      sx={{
        '& .MuiSnackbar-root': {
          position: 'relative'
        }
      }}
    >
      <Alert
        onClose={handleClose}
        severity={getAlertSeverity()}
        variant="filled"
        icon={getAlertIcon()}
        action={action}
        sx={{
          width: '100%',
          minWidth: '300px',
          maxWidth: '500px',
          alignItems: 'flex-start',
          '& .MuiAlert-message': {
            flex: 1,
            padding: '4px 0'
          }
        }}
      >
        <Box>
          {title && (
            <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
              {title}
            </Typography>
          )}
          <Typography variant="body2">
            {message}
          </Typography>
        </Box>
      </Alert>
    </Snackbar>
  );
};

// Higher Order Component for managing notification state
export const useNotification = () => {
  const [notification, setNotification] = React.useState({
    open: false,
    message: '',
    type: 'info',
    title: '',
    duration: 6000,
    position: { vertical: 'top', horizontal: 'right' }
  });

  const showNotification = (options) => {
    setNotification({
      open: true,
      duration: 6000,
      position: { vertical: 'top', horizontal: 'right' },
      ...options
    });
  };

  const hideNotification = () => {
    setNotification(prev => ({ ...prev, open: false }));
  };

  const NotificationComponent = () => (
    <Notification
      open={notification.open}
      onClose={hideNotification}
      message={notification.message}
      type={notification.type}
      title={notification.title}
      duration={notification.duration}
      position={notification.position}
    />
  );

  return {
    showNotification,
    hideNotification,
    NotificationComponent
  };
};

// Pre-configured notification types for common use cases
export const notificationService = {
  success: (message, title = 'Success') => ({
    message,
    title,
    type: 'success',
    duration: 4000
  }),
  
  error: (message, title = 'Error') => ({
    message,
    title,
    type: 'error',
    duration: 8000
  }),
  
  warning: (message, title = 'Warning') => ({
    message,
    title,
    type: 'warning', 
    duration: 6000
  }),
  
  info: (message, title = 'Information') => ({
    message,
    title,
    type: 'info',
    duration: 5000
  }),
  
  // Specialized notifications for SafeLink
  geofenceAlert: (trackeeName, geofenceName, action) => ({
    title: 'Geofence Alert',
    message: `${trackeeName} has ${action} ${geofenceName}`,
    type: action === 'exited' ? 'warning' : 'info',
    duration: 8000
  }),
  
  locationUpdate: (trackeeName) => ({
    title: 'Location Updated',
    message: `Location received for ${trackeeName}`,
    type: 'info',
    duration: 3000
  }),
  
  batteryLow: (trackeeName, batteryLevel) => ({
    title: 'Low Battery',
    message: `${trackeeName}'s device battery is at ${batteryLevel}%`,
    type: 'warning',
    duration: 6000
  }),
  
  deviceOffline: (trackeeName) => ({
    title: 'Device Offline',
    message: `${trackeeName}'s device is not responding`,
    type: 'error',
    duration: 8000
  })
};

export default Notification;