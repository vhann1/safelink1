import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/App.css';
import './styles/responsive.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

// Initialize Capacitor (if running in native context)
const initializeCapacitor = async () => {
  if (typeof window !== 'undefined' && window.Capacitor) {
    try {
      // Capacitor plugins will be available automatically
      console.log('Capacitor environment detected');
      
      // You can initialize any Capacitor-specific setup here
      if (window.Capacitor.isNativePlatform()) {
        console.log('Running in native app mode');
        
        // Set status bar style (if needed)
        // StatusBar.setStyle({ style: Style.Dark });
        
        // Configure other native settings
        document.body.classList.add('native-platform');
      }
    } catch (error) {
      console.warn('Capacitor initialization error:', error);
    }
  }
};

// Initialize the app
const initializeApp = async () => {
  await initializeCapacitor();
  
  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
};

// Start the app
initializeApp();

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();