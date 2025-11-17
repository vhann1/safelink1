import { db } from './config';
import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  getDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  serverTimestamp 
} from 'firebase/firestore';

// Collections
const COLLECTIONS = {
  USERS: 'users',
  TRACKEES: 'trackees',
  GEOFENCES: 'geofences',
  ALERTS: 'alerts',
  LOCATIONS: 'locations'
};

// User Management
export const createUserProfile = async (userId, userData) => {
  try {
    await addDoc(collection(db, COLLECTIONS.USERS), {
      ...userData,
      userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error creating user profile:', error);
    throw error;
  }
};

export const getUserProfile = async (userId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.USERS), 
      where('userId', '==', userId)
    );
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      return { id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() };
    }
    return null;
  } catch (error) {
    console.error('Error getting user profile:', error);
    throw error;
  }
};

// ADD THIS MISSING FUNCTION
export const updateUserProfile = async (userId, updates) => {
  try {
    // First, get the user document ID since we query by userId field
    const q = query(
      collection(db, COLLECTIONS.USERS), 
      where('userId', '==', userId)
    );
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const userDoc = querySnapshot.docs[0];
      const userRef = doc(db, COLLECTIONS.USERS, userDoc.id);
      await updateDoc(userRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });
    } else {
      throw new Error('User profile not found');
    }
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
};

// Trackee Management
export const addTrackee = async (guardianId, trackeeData) => {
  try {
    const docRef = await addDoc(collection(db, COLLECTIONS.TRACKEES), {
      ...trackeeData,
      guardianId,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding trackee:', error);
    throw error;
  }
};

export const getTrackees = async (guardianId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.TRACKEES),
      where('guardianId', '==', guardianId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting trackees:', error);
    throw error;
  }
};

// Geofence Management
export const addGeofence = async (guardianId, geofenceData) => {
  try {
    const docRef = await addDoc(collection(db, COLLECTIONS.GEOFENCES), {
      ...geofenceData,
      guardianId,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding geofence:', error);
    throw error;
  }
};

export const getGeofences = async (guardianId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.GEOFENCES),
      where('guardianId', '==', guardianId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting geofences:', error);
    throw error;
  }
};

export const updateGeofence = async (geofenceId, updates) => {
  try {
    const geofenceRef = doc(db, COLLECTIONS.GEOFENCES, geofenceId);
    await updateDoc(geofenceRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error updating geofence:', error);
    throw error;
  }
};

export const deleteGeofence = async (geofenceId) => {
  try {
    await deleteDoc(doc(db, COLLECTIONS.GEOFENCES, geofenceId));
  } catch (error) {
    console.error('Error deleting geofence:', error);
    throw error;
  }
};

// Alert Management
export const addAlert = async (alertData) => {
  try {
    const docRef = await addDoc(collection(db, COLLECTIONS.ALERTS), {
      ...alertData,
      isRead: false,
      createdAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding alert:', error);
    throw error;
  }
};

export const getAlerts = async (guardianId) => {
  try {
    const q = query(
      collection(db, COLLECTIONS.ALERTS),
      where('guardianId', '==', guardianId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error getting alerts:', error);
    throw error;
  }
};

export const markAlertAsRead = async (alertId) => {
  try {
    const alertRef = doc(db, COLLECTIONS.ALERTS, alertId);
    await updateDoc(alertRef, {
      isRead: true,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error marking alert as read:', error);
    throw error;
  }
};

// Real-time listeners
export const subscribeToAlerts = (guardianId, callback) => {
  const q = query(
    collection(db, COLLECTIONS.ALERTS),
    where('guardianId', '==', guardianId),
    orderBy('createdAt', 'desc')
  );
  
  return onSnapshot(q, (querySnapshot) => {
    const alerts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    callback(alerts);
  });
};

export const subscribeToTrackeeLocations = (trackeeId, callback) => {
  const q = query(
    collection(db, COLLECTIONS.LOCATIONS),
    where('trackeeId', '==', trackeeId),
    orderBy('timestamp', 'desc'),
  );
  
  return onSnapshot(q, (querySnapshot) => {
    const locations = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    callback(locations);
  });
};