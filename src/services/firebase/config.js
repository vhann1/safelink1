import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { getAnalytics } from 'firebase/analytics';

// UPDATED: Your new Firebase project config
const firebaseConfig = {
  apiKey: "AIzaSyDHad4QlMTKtbluXewhITr-fu7ifVhlWlI",
  authDomain: "safelink-skibidi.firebaseapp.com",
  projectId: "safelink-skibidi",
  storageBucket: "safelink-skibidi.firebasestorage.app",
  messagingSenderId: "383388815844",
  appId: "1:383388815844:web:d400a3ba46e049a61bf7f1",
  measurementId: "G-0F72VGE2X2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const messaging = getMessaging(app);
export const analytics = getAnalytics(app);

// Enable offline persistence
enableIndexedDbPersistence(db)
  .catch((err) => {
    if (err.code === 'failed-precondition') {
      console.log('Multiple tabs open, persistence can only be enabled in one tab at a time.');
    } else if (err.code === 'unimplemented') {
      console.log('The current browser doesn\'t support persistence.');
    }
  });

// FCM Token management
export const getFCMToken = async () => {
  try {
    const currentToken = await getToken(messaging, { 
      vapidKey: 'BLabA7RhJ0d_h6BQJqo9E6Tq7QeRkM0VvX7QeRkM0VvX7QeRkM0VvX7QeRkM0VvX7Qe' 
    });
    if (currentToken) {
      return currentToken;
    } else {
      console.log('No registration token available. Request permission to generate one.');
      return null;
    }
  } catch (err) {
    console.log('An error occurred while retrieving token. ', err);
    return null;
  }
};

// Handle foreground messages
export const onMessageListener = () =>
  new Promise((resolve) => {
    onMessage(messaging, (payload) => {
      resolve(payload);
    });
  });

export default app;