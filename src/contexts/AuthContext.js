import React, { createContext, useState, useContext, useEffect } from 'react';
import { 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  updateEmail,
  updatePassword
} from 'firebase/auth';
import { auth } from '../services/firebase/config';
import { 
  createUserProfile, 
  getUserProfile,
  updateUserProfile
} from '../services/firebase/firestore';

// Create Auth Context
const AuthContext = createContext();

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (user) {
          setUser(user);
          // Get additional user profile from Firestore
          try {
            const profile = await getUserProfile(user.uid);
            setUserProfile(profile);
          } catch (profileError) {
            console.warn('Could not load user profile:', profileError);
            // Continue without profile data
            setUserProfile(null);
          }
        } else {
          setUser(null);
          setUserProfile(null);
        }
      } catch (error) {
        console.error('Auth state change error:', error);
        setError('Failed to load user session');
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  // Login function
  const login = async (email, password) => {
    try {
      setError('');
      setLoading(true);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return userCredential;
    } catch (error) {
      const errorMessage = getAuthErrorMessage(error.code);
      setError(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Register function
  const register = async (email, password, userData) => {
    try {
      setError('');
      setLoading(true);
      
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update Firebase Auth profile
      if (userData.name) {
        await updateProfile(userCredential.user, {
          displayName: userData.name
        });
      }

      // Create user profile in Firestore
      const profileData = {
        email: userCredential.user.email,
        name: userData.name,
        phone: userData.phone || '',
        role: 'guardian',
        createdAt: new Date().toISOString(),
        settings: {
          notifications: true,
          smsAlerts: false,
          language: 'en'
        }
      };

      await createUserProfile(userCredential.user.uid, profileData);
      setUserProfile(profileData);

      return userCredential;
    } catch (error) {
      const errorMessage = getAuthErrorMessage(error.code);
      setError(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      setError('');
      await signOut(auth);
      setUser(null);
      setUserProfile(null);
      setSuccess('Logged out successfully');
    } catch (error) {
      const errorMessage = getAuthErrorMessage(error.code);
      setError(errorMessage);
      throw error;
    }
  };

  // In the updateUserProfile function in AuthContext.js, replace this part:
const updateUserProfile = async (updates) => {
  try {
    setError('');
    setLoading(true);

    // Update Firebase Auth if display name changed
    if (updates.name && user) {
      await updateProfile(user, {
        displayName: updates.name
      });
    }

    // Update email if changed
    if (updates.email && user && updates.email !== user.email) {
      await updateEmail(user, updates.email);
    }

    // Update in Firestore using the new function
    if (user) {
      await updateUserProfile(user.uid, updates);
      
      // Update local state
      setUserProfile(prev => ({ ...prev, ...updates }));
      if (updates.name) {
        setUser(prev => ({ ...prev, displayName: updates.name }));
      }
      if (updates.email) {
        setUser(prev => ({ ...prev, email: updates.email }));
      }
    }

    setSuccess('Profile updated successfully');
  } catch (error) {
    const errorMessage = getAuthErrorMessage(error.code);
    setError(errorMessage);
    throw error;
  } finally {
    setLoading(false);
  }
};

  // Update password
  const updateUserPassword = async (newPassword) => {
    try {
      setError('');
      if (user) {
        await updatePassword(user, newPassword);
        setSuccess('Password updated successfully');
      }
    } catch (error) {
      const errorMessage = getAuthErrorMessage(error.code);
      setError(errorMessage);
      throw error;
    }
  };

  // Reset password
  const resetPassword = async (email) => {
    try {
      setError('');
      await sendPasswordResetEmail(auth, email);
      setSuccess('Password reset email sent successfully');
    } catch (error) {
      const errorMessage = getAuthErrorMessage(error.code);
      setError(errorMessage);
      throw error;
    }
  };

  // Reload user data
  const reloadUser = async () => {
    try {
      if (user) {
        await user.reload();
        setUser({ ...user });
        
        // Reload profile from Firestore
        const profile = await getUserProfile(user.uid);
        setUserProfile(profile);
      }
    } catch (error) {
      console.error('Error reloading user:', error);
      setError('Failed to reload user data');
    }
  };

  // Clear messages
  const clearError = () => setError('');
  const clearSuccess = () => setSuccess('');

  // Get authentication error messages
  const getAuthErrorMessage = (errorCode) => {
    switch (errorCode) {
      case 'auth/invalid-email':
        return 'Invalid email address.';
      case 'auth/user-disabled':
        return 'This account has been disabled.';
      case 'auth/user-not-found':
        return 'No account found with this email.';
      case 'auth/wrong-password':
        return 'Incorrect password.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists.';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your connection.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please try again later.';
      case 'auth/requires-recent-login':
        return 'Please log in again to perform this action.';
      case 'auth/invalid-credential':
        return 'Invalid login credentials.';
      default:
        return 'An unexpected error occurred. Please try again.';
    }
  };

  // Context value
  const value = {
    // State
    user,
    userProfile,
    loading,
    error,
    success,
    
    // Authentication status
    isAuthenticated: !!user,
    isEmailVerified: user?.emailVerified || false,
    isGuardian: userProfile?.role === 'guardian',
    isTrackee: userProfile?.role === 'trackee',
    
    // Actions
    login,
    register,
    logout,
    updateUserProfile,
    updateUserPassword,
    resetPassword,
    reloadUser,
    clearError,
    clearSuccess
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Export the context for direct use if needed
export { AuthContext };