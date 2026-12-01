import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check current session on app load
  useEffect(() => {
    let isMounted = true;

    const checkAuthStatus = async () => {
      try {
        const response = await api.get('/auth/me');
        if (isMounted && response?.data?.success) {
          setUser(response.data.user);
        }
      } catch (err) {
        if (isMounted) {
          setUser(null);
          localStorage.removeItem('token');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    checkAuthStatus();

    return () => {
      isMounted = false;
    };
  }, []);

  // Register User
  const register = useCallback(async (userData) => {
    setError(null);
    try {
      const response = await api.post('/auth/register', userData);
      if (response?.data?.success) {
        setUser(response.data.user);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
        return response.data;
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Login User
  const login = useCallback(async (emailOrMobile, password) => {
    setError(null);
    try {
      const response = await api.post('/auth/login', { emailOrMobile, password });
      if (response?.data?.success) {
        setUser(response.data.user);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
        return response.data;
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Admin Login
  const adminLogin = useCallback(async (emailOrMobile, password) => {
    setError(null);
    try {
      const response = await api.post('/auth/admin/login', { emailOrMobile, password });
      if (response?.data?.success) {
        setUser(response.data.user);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
        return response.data;
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Admin login failed';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // ==========================================
  // EMAIL OTP AUTHENTICATION METHODS (NEW)
  // ==========================================

  // Customer Request Email OTP
  const requestEmailOtp = useCallback(async ({ email }) => {
    setError(null);
    try {
      const response = await api.post('/auth/email/request-otp', { email });
      return response.data;
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to request verification code';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Customer Verify Email OTP
  const verifyEmailOtp = useCallback(async ({ email, otp, name }) => {
    setError(null);
    try {
      const response = await api.post('/auth/email/verify-otp', { email, otp, name });
      if (response?.data?.success) {
        setUser(response.data.user);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
        return response.data;
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Verification code failed';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Admin Request Email OTP
  const requestAdminEmailOtp = useCallback(async ({ email }) => {
    setError(null);
    try {
      const response = await api.post('/auth/admin/request-email-otp', { email });
      return response.data;
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to request admin verification code';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Admin Verify Email OTP
  const verifyAdminEmailOtp = useCallback(async ({ email, otp }) => {
    setError(null);
    try {
      const response = await api.post('/auth/admin/verify-email-otp', { email, otp });
      if (response?.data?.success) {
        setUser(response.data.user);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
        return response.data;
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Admin verification failed';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Agent Password-Based Login
  const agentPasswordLogin = useCallback(async ({ identifier, password }) => {
    setError(null);
    try {
      const response = await api.post('/auth/agent/login', { identifier, password });
      if (response?.data?.success) {
        setUser(response.data.user);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
        return response.data;
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Delivery agent login failed';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Customer Google Sign-In
  const loginCustomerWithGoogle = useCallback(async ({ idToken, credential }) => {
    setError(null);
    try {
      const response = await api.post('/auth/google/customer', { idToken, credential });
      if (response?.data?.success) {
        setUser(response.data.user);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
        return response.data;
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Customer Google sign-in failed';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Admin Google Sign-In
  const loginAdminWithGoogle = useCallback(async ({ idToken, credential }) => {
    setError(null);
    try {
      const response = await api.post('/auth/google/admin', { idToken, credential });
      if (response?.data?.success) {
        setUser(response.data.user);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
        return response.data;
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Administrator Google sign-in failed';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // ==========================================
  // MOBILE OTP AUTHENTICATION METHODS
  // ==========================================

  // Customer Request OTP
  const requestOtp = useCallback(async ({ phone, channel = 'sms' }) => {
    setError(null);
    try {
      const response = await api.post('/auth/request-otp', { phone, channel });
      return response.data;
    } catch (err) {
      console.error('[AuthContext] Request Customer OTP Error:', err);
      const msg = err.response?.data?.message || (err.code === 'ERR_NETWORK' ? 'Cannot reach server. Please ensure backend is running.' : (err.message || 'Failed to request OTP'));
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Customer Verify OTP
  const verifyOtp = useCallback(async ({ phone, otp, name }) => {
    setError(null);
    try {
      const response = await api.post('/auth/verify-otp', { phone, otp, name });
      if (response?.data?.success) {
        setUser(response.data.user);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
        return response.data;
      }
    } catch (err) {
      console.error('[AuthContext] Verify Customer OTP Error:', err);
      const msg = err.response?.data?.message || err.message || 'OTP verification failed';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Admin Request OTP
  const requestAdminOtp = useCallback(async ({ phone, channel = 'sms' }) => {
    setError(null);
    try {
      const response = await api.post('/auth/admin/request-otp', { phone, channel });
      return response.data;
    } catch (err) {
      console.error('[AuthContext] Request Admin OTP Error:', err);
      const msg = err.response?.data?.message || (err.code === 'ERR_NETWORK' ? 'Cannot reach server. Please ensure backend is running.' : (err.message || 'Failed to request admin OTP'));
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Admin Verify OTP
  const verifyAdminOtp = useCallback(async ({ phone, otp }) => {
    setError(null);
    try {
      const response = await api.post('/auth/admin/verify-otp', { phone, otp });
      if (response?.data?.success) {
        setUser(response.data.user);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
        return response.data;
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Admin OTP verification failed';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Agent Request OTP
  const requestAgentOtp = useCallback(async ({ phone, channel = 'sms' }) => {
    setError(null);
    try {
      const response = await api.post('/auth/agent/request-otp', { phone, channel });
      return response.data;
    } catch (err) {
      console.error('[AuthContext] Request Agent OTP Error:', err);
      const msg = err.response?.data?.message || (err.code === 'ERR_NETWORK' ? 'Cannot reach server. Please ensure backend is running.' : (err.message || 'Failed to request agent OTP'));
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Agent Verify OTP
  const verifyAgentOtp = useCallback(async ({ phone, otp }) => {
    setError(null);
    try {
      const response = await api.post('/auth/agent/verify-otp', { phone, otp });
      if (response?.data?.success) {
        setUser(response.data.user);
        if (response.data.token) {
          localStorage.setItem('token', response.data.token);
        }
        return response.data;
      }
    } catch (err) {
      console.error('[AuthContext] Verify Agent OTP Error:', err);
      const msg = err.response?.data?.message || err.message || 'Agent OTP verification failed';
      setError(msg);
      throw new Error(msg);
    }
  }, []);

  // Logout
  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setUser(null);
      localStorage.removeItem('token');
    }
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    error,
    requestEmailOtp,
    verifyEmailOtp,
    requestAdminEmailOtp,
    verifyAdminEmailOtp,
    agentPasswordLogin,
    loginCustomerWithGoogle,
    loginAdminWithGoogle,
    requestOtp,
    verifyOtp,
    requestAdminOtp,
    verifyAdminOtp,
    requestAgentOtp,
    verifyAgentOtp,
    register,
    login,
    adminLogin,
    logout,
    setError,
  }), [
    user,
    loading,
    error,
    requestEmailOtp,
    verifyEmailOtp,
    requestAdminEmailOtp,
    verifyAdminEmailOtp,
    agentPasswordLogin,
    loginCustomerWithGoogle,
    loginAdminWithGoogle,
    requestOtp,
    verifyOtp,
    requestAdminOtp,
    verifyAdminOtp,
    requestAgentOtp,
    verifyAgentOtp,
    register,
    login,
    adminLogin,
    logout,
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
