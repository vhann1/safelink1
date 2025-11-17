import { useContext } from 'react';
import { AlertContext } from '../contexts/AlertContext'; // Make sure this is exported

export const useAlerts = () => {
  const context = useContext(AlertContext);
  
  if (!context) {
    throw new Error('useAlerts must be used within an AlertProvider');
  }
  
  return context;
};