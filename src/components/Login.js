import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Card, 
  CardContent, 
  TextField, 
  Button, 
  Typography, 
  Alert,
  Container,
  Paper
} from '@mui/material';
import { 
  AccountCircle, 
  Lock, 
  Email,
  Phone,
  Person 
} from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import '../styles/components/Login.css';

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: ''
  });
  const [loading, setLoading] = useState(false);
  
  const { login, register, error, clearError, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    clearError();
  }, [isLogin, clearError]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        await register(formData.email, formData.password, {
          name: formData.name,
          phone: formData.phone
        });
      }
    } catch (error) {
      // Error handled by context
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setFormData({
      email: '',
      password: '',
      name: '',
      phone: ''
    });
    clearError();
  };

  return (
    <Box className="login-container">
      <Container maxWidth="sm">
        <Paper elevation={8} className="login-paper">
          <Box className="login-header">
            <AccountCircle className="login-icon" />
            <Typography variant="h4" component="h1" className="login-title">
              SafeLink
            </Typography>
            <Typography variant="subtitle1" className="login-subtitle">
              {isLogin ? 'Sign in to your account' : 'Create your account'}
            </Typography>
          </Box>

          <CardContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              {!isLogin && (
                <TextField
                  fullWidth
                  label="Full Name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  margin="normal"
                  required={!isLogin}
                  InputProps={{
                    startAdornment: <Person sx={{ color: 'text.secondary', mr: 1 }} />
                  }}
                />
              )}

              <TextField
                fullWidth
                label="Email Address"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                margin="normal"
                required
                InputProps={{
                  startAdornment: <Email sx={{ color: 'text.secondary', mr: 1 }} />
                }}
              />

              {!isLogin && (
                <TextField
                  fullWidth
                  label="Phone Number"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  margin="normal"
                  InputProps={{
                    startAdornment: <Phone sx={{ color: 'text.secondary', mr: 1 }} />
                  }}
                />
              )}

              <TextField
                fullWidth
                label="Password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleInputChange}
                margin="normal"
                required
                InputProps={{
                  startAdornment: <Lock sx={{ color: 'text.secondary', mr: 1 }} />
                }}
              />

              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={loading}
                className="login-button"
                sx={{ mt: 3, mb: 2 }}
              >
                {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
              </Button>

              <Box textAlign="center">
                <Button
                  onClick={toggleMode}
                  color="primary"
                  className="toggle-button"
                >
                  {isLogin 
                    ? "Don't have an account? Sign up" 
                    : "Already have an account? Sign in"
                  }
                </Button>
              </Box>
            </form>
          </CardContent>
        </Paper>

        <Box className="login-footer">
          <Typography variant="body2" color="text.secondary" align="center">
            SafeLink Geofencing Alert System v1.0
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};

export default Login;