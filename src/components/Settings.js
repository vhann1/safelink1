import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Switch,
  FormControlLabel,
  TextField,
  Grid,
  Divider,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Paper,
  Tab,
  Tabs,
  MenuItem,
  Select,
  FormControl,
  InputLabel
} from '@mui/material';
import {
  Notifications,
  Security,
  LocationOn,
  Language,
  Backup,
  Person
} from '@mui/icons-material';

const TabPanel = ({ children, value, index, ...other }) => {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`settings-tabpanel-${index}`}
      aria-labelledby={`settings-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
};

const Settings = () => {
  const [tabValue, setTabValue] = useState(0);
  const [saveStatus, setSaveStatus] = useState('');
  
  // Mock settings data - replace with actual data from your backend
  const [settings, setSettings] = useState({
    notifications: {
      pushEnabled: true,
      emailEnabled: false,
      smsEnabled: true,
      soundEnabled: true,
      vibrationEnabled: true
    },
    location: {
      highAccuracy: true,
      backgroundTracking: true,
      updateInterval: 30,
      batteryOptimization: true
    },
    privacy: {
      dataRetention: 30,
      autoDelete: true,
      shareAnalytics: false
    },
    account: {
      language: 'en',
      timezone: 'UTC-5',
      dateFormat: 'MM/DD/YYYY'
    }
  });

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleSettingChange = (category, key, value) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }));
  };

  const handleSaveSettings = () => {
    // Here you would typically save to your backend
    console.log('Saving settings:', settings);
    setSaveStatus('success');
    setTimeout(() => setSaveStatus(''), 3000);
  };

  const handleResetSettings = () => {
    if (window.confirm('Are you sure you want to reset all settings to default?')) {
      // Reset to default settings
      setSettings({
        notifications: {
          pushEnabled: true,
          emailEnabled: false,
          smsEnabled: true,
          soundEnabled: true,
          vibrationEnabled: true
        },
        location: {
          highAccuracy: true,
          backgroundTracking: true,
          updateInterval: 30,
          batteryOptimization: true
        },
        privacy: {
          dataRetention: 30,
          autoDelete: true,
          shareAnalytics: false
        },
        account: {
          language: 'en',
          timezone: 'UTC-5',
          dateFormat: 'MM/DD/YYYY'
        }
      });
      setSaveStatus('reset');
      setTimeout(() => setSaveStatus(''), 3000);
    }
  };

  return (
    <Box className="settings">
      {/* Header */}
      <Card elevation={2} sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h5" gutterBottom>
                Settings
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Manage your SafeLink application preferences and configuration
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="outlined"
                onClick={handleResetSettings}
              >
                Reset to Default
              </Button>
              <Button
                variant="contained"
                onClick={handleSaveSettings}
              >
                Save Changes
              </Button>
            </Box>
          </Box>

          {saveStatus && (
            <Alert 
              severity={saveStatus === 'success' ? 'success' : 'info'} 
              sx={{ mt: 2 }}
            >
              {saveStatus === 'success' 
                ? 'Settings saved successfully!' 
                : 'Settings reset to default!'
              }
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card elevation={2}>
        {/* Tabs */}
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab icon={<Notifications />} label="Notifications" />
          <Tab icon={<LocationOn />} label="Location" />
          <Tab icon={<Security />} label="Privacy" />
          <Tab icon={<Person />} label="Account" />
          <Tab icon={<Language />} label="General" />
          <Tab icon={<Backup />} label="Backup" />
        </Tabs>

        {/* Notifications Tab */}
        <TabPanel value={tabValue} index={0}>
          <Typography variant="h6" gutterBottom>
            Notification Settings
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Configure how you receive alerts and notifications
          </Typography>

          <List>
            <ListItem>
              <ListItemText
                primary="Push Notifications"
                secondary="Receive instant alerts on your device"
              />
              <ListItemSecondaryAction>
                <Switch
                  checked={settings.notifications.pushEnabled}
                  onChange={(e) => handleSettingChange('notifications', 'pushEnabled', e.target.checked)}
                />
              </ListItemSecondaryAction>
            </ListItem>
            
            <ListItem>
              <ListItemText
                primary="Email Notifications"
                secondary="Receive alerts via email"
              />
              <ListItemSecondaryAction>
                <Switch
                  checked={settings.notifications.emailEnabled}
                  onChange={(e) => handleSettingChange('notifications', 'emailEnabled', e.target.checked)}
                />
              </ListItemSecondaryAction>
            </ListItem>
            
            <ListItem>
              <ListItemText
                primary="SMS Notifications"
                secondary="Receive alerts via text message"
              />
              <ListItemSecondaryAction>
                <Switch
                  checked={settings.notifications.smsEnabled}
                  onChange={(e) => handleSettingChange('notifications', 'smsEnabled', e.target.checked)}
                />
              </ListItemSecondaryAction>
            </ListItem>
            
            <ListItem>
              <ListItemText
                primary="Sound Alerts"
                secondary="Play sound for notifications"
              />
              <ListItemSecondaryAction>
                <Switch
                  checked={settings.notifications.soundEnabled}
                  onChange={(e) => handleSettingChange('notifications', 'soundEnabled', e.target.checked)}
                />
              </ListItemSecondaryAction>
            </ListItem>
            
            <ListItem>
              <ListItemText
                primary="Vibration"
                secondary="Vibrate device for alerts"
              />
              <ListItemSecondaryAction>
                <Switch
                  checked={settings.notifications.vibrationEnabled}
                  onChange={(e) => handleSettingChange('notifications', 'vibrationEnabled', e.target.checked)}
                />
              </ListItemSecondaryAction>
            </ListItem>
          </List>
        </TabPanel>

        {/* Location Tab */}
        <TabPanel value={tabValue} index={1}>
          <Typography variant="h6" gutterBottom>
            Location Settings
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Configure location tracking and accuracy settings
          </Typography>

          <Grid container spacing={3}>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.location.highAccuracy}
                    onChange={(e) => handleSettingChange('location', 'highAccuracy', e.target.checked)}
                  />
                }
                label="High Accuracy Mode"
              />
              <Typography variant="caption" color="text.secondary" display="block">
                Uses more battery but provides better location accuracy
              </Typography>
            </Grid>

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.location.backgroundTracking}
                    onChange={(e) => handleSettingChange('location', 'backgroundTracking', e.target.checked)}
                  />
                }
                label="Background Tracking"
              />
              <Typography variant="caption" color="text.secondary" display="block">
                Continue tracking when app is in background
              </Typography>
            </Grid>

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.location.batteryOptimization}
                    onChange={(e) => handleSettingChange('location', 'batteryOptimization', e.target.checked)}
                  />
                }
                label="Battery Optimization"
              />
              <Typography variant="caption" color="text.secondary" display="block">
                Reduce battery usage by optimizing location updates
              </Typography>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Update Interval (seconds)"
                type="number"
                value={settings.location.updateInterval}
                onChange={(e) => handleSettingChange('location', 'updateInterval', parseInt(e.target.value))}
                inputProps={{ min: 10, max: 300 }}
                helperText="How often to update location"
              />
            </Grid>
          </Grid>
        </TabPanel>

        {/* Privacy Tab */}
        <TabPanel value={tabValue} index={2}>
          <Typography variant="h6" gutterBottom>
            Privacy & Data Settings
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Manage your data privacy and retention settings
          </Typography>

          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Data Retention Period"
                value={settings.privacy.dataRetention}
                onChange={(e) => handleSettingChange('privacy', 'dataRetention', parseInt(e.target.value))}
              >
                <MenuItem value={7}>7 days</MenuItem>
                <MenuItem value={30}>30 days</MenuItem>
                <MenuItem value={90}>90 days</MenuItem>
                <MenuItem value={365}>1 year</MenuItem>
                <MenuItem value={-1}>Forever</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.privacy.autoDelete}
                    onChange={(e) => handleSettingChange('privacy', 'autoDelete', e.target.checked)}
                  />
                }
                label="Auto-delete Old Data"
              />
              <Typography variant="caption" color="text.secondary" display="block">
                Automatically delete data older than retention period
              </Typography>
            </Grid>

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.privacy.shareAnalytics}
                    onChange={(e) => handleSettingChange('privacy', 'shareAnalytics', e.target.checked)}
                  />
                }
                label="Share Anonymous Analytics"
              />
              <Typography variant="caption" color="text.secondary" display="block">
                Help improve SafeLink by sharing anonymous usage data
              </Typography>
            </Grid>
          </Grid>

          <Paper elevation={1} sx={{ p: 2, mt: 3, backgroundColor: 'warning.light' }}>
            <Typography variant="body2">
              <strong>Privacy Note:</strong> Your location data is encrypted and stored securely. 
              We never share your personal information with third parties.
            </Typography>
          </Paper>
        </TabPanel>

        {/* Additional tabs would go here... */}
        <TabPanel value={tabValue} index={3}>
          <Typography variant="h6" gutterBottom>
            Account Settings
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Account settings content would go here...
          </Typography>
        </TabPanel>

        <TabPanel value={tabValue} index={4}>
          <Typography variant="h6" gutterBottom>
            General Settings
          </Typography>
          <Typography variant="body2" color="text.secondary">
            General settings content would go here...
          </Typography>
        </TabPanel>

        <TabPanel value={tabValue} index={5}>
          <Typography variant="h6" gutterBottom>
            Backup & Export
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Backup and export settings content would go here...
          </Typography>
        </TabPanel>
      </Card>
    </Box>
  );
};

export default Settings;