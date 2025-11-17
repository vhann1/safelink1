import { useState, useEffect } from 'react';

export const useLocation = () => {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getCurrentPosition = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const error = new Error('Geolocation is not supported');
        setError(error);
        reject(error);
        return;
      }

      setLoading(true);
      setError(null);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          };
          setCurrentLocation(location);
          setLoading(false);
          resolve(location);
        },
        (error) => {
          console.error('Error getting location:', error);
          setError(error);
          setLoading(false);
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    });
  };

  // Auto-get location on mount
  useEffect(() => {
    getCurrentPosition().catch(() => {
      // Silent fail - user can manually trigger later
    });
  }, []);

  return {
    currentLocation,
    loading,
    error,
    getCurrentPosition
  };
};