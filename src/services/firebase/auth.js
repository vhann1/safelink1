import { 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
  updateEmail,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider
} from 'firebase/auth';
import { auth } from './config';
import { createUserProfile, updateUserProfile, getUserProfile } from './firestore';

/**
 * Authentication service for Firebase Auth operations
 */
class AuthService {
  /**
   * Sign in with email and password
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise<Object>} User credential
   */
  async signIn(email, password) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      console.log('User signed in:', userCredential.user.uid);
      return userCredential;
    } catch (error) {
      console.error('Sign in error:', error);
      throw this.getAuthErrorMessage(error);
    }
  }

  /**
   * Register new user with email and password
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {Object} userData - Additional user data
   * @returns {Promise<Object>} User credential
   */
  async register(email, password, userData = {}) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Update profile with display name if provided
      if (userData.name) {
        await updateProfile(user, {
          displayName: userData.name
        });
      }

      // Create user profile in Firestore
      await createUserProfile(user.uid, {
        email: user.email,
        name: userData.name || user.displayName || '',
        phone: userData.phone || '',
        role: 'guardian',
        createdAt: new Date(),
        settings: {
          notifications: {
            push: true,
            email: false,
            sms: true
          },
          location: {
            updateInterval: 30,
            highAccuracy: true
          }
        }
      });

      console.log('User registered:', user.uid);
      return userCredential;
    } catch (error) {
      console.error('Registration error:', error);
      throw this.getAuthErrorMessage(error);
    }
  }

  /**
   * Sign out current user
   * @returns {Promise<void>}
   */
  async signOut() {
    try {
      await signOut(auth);
      console.log('User signed out');
    } catch (error) {
      console.error('Sign out error:', error);
      throw this.getAuthErrorMessage(error);
    }
  }

  /**
   * Get current user
   * @returns {Object|null} Current user object
   */
  getCurrentUser() {
    return auth.currentUser;
  }

  /**
   * Check if user is authenticated
   * @returns {boolean} True if user is authenticated
   */
  isAuthenticated() {
    return !!auth.currentUser;
  }

  /**
   * Get user ID
   * @returns {string|null} User ID
   */
  getUserId() {
    return auth.currentUser?.uid || null;
  }

  /**
   * Update user profile
   * @param {Object} updates - Profile updates
   * @returns {Promise<void>}
   */
  async updateProfile(updates) {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No user authenticated');
      }

      const profileUpdates = {};

      // Update Firebase Auth profile
      if (updates.name && updates.name !== user.displayName) {
        await updateProfile(user, {
          displayName: updates.name
        });
        profileUpdates.name = updates.name;
      }

      // Update Firestore profile
      if (Object.keys(profileUpdates).length > 0 || updates.phone || updates.settings) {
        await updateUserProfile(user.uid, {
          ...updates,
          updatedAt: new Date()
        });
      }

      console.log('Profile updated successfully');
    } catch (error) {
      console.error('Profile update error:', error);
      throw this.getAuthErrorMessage(error);
    }
  }

  /**
   * Change user email
   * @param {string} newEmail - New email address
   * @param {string} password - Current password for reauthentication
   * @returns {Promise<void>}
   */
  async changeEmail(newEmail, password) {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No user authenticated');
      }

      // Reauthenticate user
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);

      // Update email
      await updateEmail(user, newEmail);

      // Update email in Firestore
      await updateUserProfile(user.uid, {
        email: newEmail,
        updatedAt: new Date()
      });

      console.log('Email updated successfully');
    } catch (error) {
      console.error('Email change error:', error);
      throw this.getAuthErrorMessage(error);
    }
  }

  /**
   * Change user password
   * @param {string} newPassword - New password
   * @param {string} currentPassword - Current password for reauthentication
   * @returns {Promise<void>}
   */
  async changePassword(newPassword, currentPassword) {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No user authenticated');
      }

      // Reauthenticate user
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // Update password
      await updatePassword(user, newPassword);

      console.log('Password updated successfully');
    } catch (error) {
      console.error('Password change error:', error);
      throw this.getAuthErrorMessage(error);
    }
  }

  /**
   * Send password reset email
   * @param {string} email - User email
   * @returns {Promise<void>}
   */
  async sendPasswordResetEmail(email) {
    try {
      await sendPasswordResetEmail(auth, email);
      console.log('Password reset email sent');
    } catch (error) {
      console.error('Password reset error:', error);
      throw this.getAuthErrorMessage(error);
    }
  }

  /**
   * Delete user account
   * @param {string} password - Current password for reauthentication
   * @returns {Promise<void>}
   */
  async deleteAccount(password) {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No user authenticated');
      }

      // Reauthenticate user
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);

      // Delete user from Firestore (you'll need to implement this)
      // await deleteUserProfile(user.uid);

      // Delete user from Auth
      await user.delete();

      console.log('User account deleted');
    } catch (error) {
      console.error('Account deletion error:', error);
      throw this.getAuthErrorMessage(error);
    }
  }

  /**
   * Get user profile from Firestore
   * @returns {Promise<Object|null>} User profile
   */
  async getUserProfile() {
    try {
      const user = auth.currentUser;
      if (!user) {
        return null;
      }

      return await getUserProfile(user.uid);
    } catch (error) {
      console.error('Get user profile error:', error);
      throw error;
    }
  }

  /**
   * Get user token for API requests
   * @returns {Promise<string|null>} User token
   */
  async getUserToken() {
    try {
      const user = auth.currentUser;
      if (!user) {
        return null;
      }

      return await user.getIdToken();
    } catch (error) {
      console.error('Get user token error:', error);
      return null;
    }
  }

  /**
   * Convert Firebase auth error to user-friendly message
   * @param {Object} error - Firebase error
   * @returns {Error} User-friendly error
   */
  getAuthErrorMessage(error) {
    const errorCode = error.code;
    
    switch (errorCode) {
      case 'auth/invalid-email':
        return new Error('Invalid email address format.');
      case 'auth/user-disabled':
        return new Error('This account has been disabled.');
      case 'auth/user-not-found':
        return new Error('No account found with this email.');
      case 'auth/wrong-password':
        return new Error('Incorrect password.');
      case 'auth/email-already-in-use':
        return new Error('An account with this email already exists.');
      case 'auth/weak-password':
        return new Error('Password should be at least 6 characters long.');
      case 'auth/network-request-failed':
        return new Error('Network error. Please check your connection.');
      case 'auth/too-many-requests':
        return new Error('Too many attempts. Please try again later.');
      case 'auth/requires-recent-login':
        return new Error('Please sign in again to perform this action.');
      case 'auth/invalid-credential':
        return new Error('Invalid credentials provided.');
      default:
        return new Error('An unexpected error occurred. Please try again.');
    }
  }

  /**
   * Verify password strength
   * @param {string} password - Password to verify
   * @returns {Object} Verification result
   */
  verifyPasswordStrength(password) {
    const requirements = {
      minLength: password.length >= 8,
      hasUpperCase: /[A-Z]/.test(password),
      hasLowerCase: /[a-z]/.test(password),
      hasNumbers: /\d/.test(password),
      hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };

    const strength = Object.values(requirements).filter(Boolean).length;
    const isStrong = strength >= 4; // At least 4 out of 5 requirements

    return {
      requirements,
      strength,
      isStrong,
      score: (strength / 5) * 100
    };
  }

  /**
   * Validate email format
   * @param {string} email - Email to validate
   * @returns {boolean} True if email is valid
   */
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

// Create and export singleton instance
export const authService = new AuthService();

// Export individual functions for convenience
export const signIn = (email, password) => authService.signIn(email, password);
export const register = (email, password, userData) => authService.register(email, password, userData);
export const signOutUser = () => authService.signOut();
export const getCurrentUser = () => authService.getCurrentUser();
export const isAuthenticated = () => authService.isAuthenticated();
export const getUserId = () => authService.getUserId();
export const updateUserProfile = (updates) => authService.updateProfile(updates);
export const changeEmail = (newEmail, password) => authService.changeEmail(newEmail, password);
export const changePassword = (newPassword, currentPassword) => authService.changePassword(newPassword, currentPassword);
export const sendPasswordReset = (email) => authService.sendPasswordResetEmail(email);
export const getUserProfile = () => authService.getUserProfile();
export const getUserToken = () => authService.getUserToken();