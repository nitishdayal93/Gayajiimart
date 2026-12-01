import rateLimit from 'express-rate-limit';

// Standard response payload
const limitReachedResponse = {
  success: false,
  message: 'Too many requests. Please try again later.'
};

/**
 * Global Fallback Limiter
 * Applied to all routes by default in server.js
 */
export const generalLimiter = rateLimit({
  windowMs: process.env.RATE_LIMIT_WINDOW_MS ? parseInt(process.env.RATE_LIMIT_WINDOW_MS) : 15 * 60 * 1000, // 15 minutes default
  max: process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX) : 300, // Limit each IP to 300 requests per windowMs
  message: limitReachedResponse,
  standardHeaders: true, 
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test' || process.env.NODE_ENV !== 'production',
});

/**
 * Authentication Limiter
 * Strict limiter for login/register/reset endpoints
 */
export const authLimiter = rateLimit({
  windowMs: process.env.AUTH_RATE_LIMIT_WINDOW_MS ? parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS) : 15 * 60 * 1000, // 15 minutes
  max: process.env.AUTH_RATE_LIMIT_MAX ? parseInt(process.env.AUTH_RATE_LIMIT_MAX) : 10, // 10 requests per window
  message: limitReachedResponse,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test' || process.env.NODE_ENV !== 'production',
});

/**
 * Sensitive Account Actions Limiter
 * Strict limiter for profile/password updates
 */
export const sensitiveActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: limitReachedResponse,
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Search & Shop Limiter
 * Moderate limiter for public product listing endpoints
 */
export const searchLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 120, // 120 requests per minute
  message: limitReachedResponse,
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Checkout / Order Creation Limiter
 * Moderate limiter for placing orders
 */
export const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 20, // 20 requests per 10 mins
  message: limitReachedResponse,
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Payment APIs Limiter
 * Strict limiter for payment intents
 */
export const paymentLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 20,
  message: limitReachedResponse,
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Admin APIs Limiter
 * Protect admin dashboard interactions
 */
export const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, 
  message: limitReachedResponse,
  standardHeaders: true,
  legacyHeaders: false,
});
