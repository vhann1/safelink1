import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  addGeofence, 
  getGeofences, 
  updateGeofence, 
  deleteGeofence 
} from '../services/firebase/firestore';

export const useGeofences = () => {
  const [geofences, setGeofences] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();

  // Load geofences
  useEffect(() => {
    const loadGeofences = async () => {
      if (!user) {
        setGeofences([]);
        return;
      }

      try {
        setLoading(true);
        setError('');
        const geofencesData = await getGeofences(user.uid);
        setGeofences(geofencesData);
      } catch (error) {
        console.error('Error loading geofences:', error);
        setError('Failed to load geofences');
      } finally {
        setLoading(false);
      }
    };

    loadGeofences();
  }, [user]);

  const createGeofence = async (geofenceData) => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    try {
      setLoading(true);
      setError('');
      const geofenceId = await addGeofence(user.uid, geofenceData);
      
      // Reload geofences to include the new one
      const updatedGeofences = await getGeofences(user.uid);
      setGeofences(updatedGeofences);
      
      return geofenceId;
    } catch (error) {
      console.error('Error creating geofence:', error);
      setError('Failed to create geofence');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const updateGeofenceAction = async (geofenceId, updates) => {
    try {
      setError('');
      await updateGeofence(geofenceId, updates);
      
      // Update local state
      setGeofences(prev => 
        prev.map(geofence => 
          geofence.id === geofenceId 
            ? { ...geofence, ...updates }
            : geofence
        )
      );
    } catch (error) {
      console.error('Error updating geofence:', error);
      setError('Failed to update geofence');
      throw error;
    }
  };

  const deleteGeofenceAction = async (geofenceId) => {
    try {
      setError('');
      await deleteGeofence(geofenceId);
      
      // Update local state
      setGeofences(prev => prev.filter(geofence => geofence.id !== geofenceId));
    } catch (error) {
      console.error('Error deleting geofence:', error);
      setError('Failed to delete geofence');
      throw error;
    }
  };

  const toggleGeofence = async (geofenceId, isActive) => {
    return updateGeofenceAction(geofenceId, { isActive });
  };

  const clearError = () => setError('');

  return {
    geofences,
    loading,
    error,
    createGeofence,
    updateGeofence: updateGeofenceAction,
    deleteGeofence: deleteGeofenceAction,
    toggleGeofence,
    clearError
  };
};