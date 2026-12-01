import crypto from 'node:crypto';
import OtpChallenge from '../models/otpChallenge.model.js';
import otpProviderService from './otpProvider.service.js';
import { sendOtpEmail } from './email.service.js';

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_VERIFICATION_ATTEMPTS = 5;

/**
 * Hash an OTP using SHA-256 and server-side salt
 * @param {string} otp 
 * @returns {string} hex digest
 */
export const hashOtp = (otp) => {
  const salt = process.env.OTP_SALT || process.env.JWT_SECRET || 'gaya_jii_mart_otp_salt_fallback';
  return crypto.createHash('sha256').update(`${otp}:${salt}`).digest('hex');
};

/**
 * Generate a cryptographically secure 6-digit numeric OTP
 * @returns {string} 6-digit string
 */
export const generateSecureOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

/**
 * Issue a new OTP Challenge
 * - Enforces 60-second resend cooldown
 * - Invalidates any previous pending challenges for the same phone & panel
 * - Generates cryptographically secure 6-digit OTP
 * - Stores only the SHA-256 hash
 * - Dispatches via selected channel (SMS or WhatsApp)
 *
 * @param {Object} params
 * @param {string} params.phone Normalized E.164 phone (+91XXXXXXXXXX)
 * @param {'CUSTOMER'|'ADMIN'|'AGENT'} params.panel
 * @param {'sms'|'whatsapp'} params.channel
 * @param {string} [params.ip]
 * @returns {Promise<{success: boolean, cooldownSeconds: number, channel: string}>}
 */
export const createOtpChallenge = async ({ phone, panel, channel = 'sms', ip = null }) => {
  const now = new Date();
  const panelQuery = (panel === 'DELIVERY_AGENT' || panel === 'AGENT')
    ? { $in: ['DELIVERY_AGENT', 'AGENT'] }
    : panel;

  // Check for active challenge to enforce resend cooldown
  const activeChallenge = await OtpChallenge.findOne({
    phone,
    panel: panelQuery,
    isUsed: false,
    expiresAt: { $gt: now },
  }).sort({ createdAt: -1 });

  if (activeChallenge && activeChallenge.resendAvailableAt > now) {
    const remainingSeconds = Math.ceil((activeChallenge.resendAvailableAt.getTime() - now.getTime()) / 1000);
    const error = new Error(`Please wait ${remainingSeconds} seconds before requesting a new OTP.`);
    error.statusCode = 429;
    error.cooldownRemaining = remainingSeconds;
    throw error;
  }

  // Invalidate any existing open challenges for this phone & panel
  await OtpChallenge.updateMany(
    { phone, panel: panelQuery, isUsed: false },
    { $set: { isUsed: true } }
  );

  // Generate cryptographically secure OTP
  const rawOtp = generateSecureOtp();
  const otpHash = hashOtp(rawOtp);

  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
  const resendAvailableAt = new Date(now.getTime() + RESEND_COOLDOWN_MS);

  // Store hashed OTP in database
  const challenge = await OtpChallenge.create({
    phone,
    panel,
    channel,
    otpHash,
    attempts: 0,
    maxAttempts: MAX_VERIFICATION_ATTEMPTS,
    expiresAt,
    resendAvailableAt,
    isUsed: false,
    ip,
  });

  // Dispatch OTP over provider abstraction (without exposing OTP in logs)
  try {
    await otpProviderService.dispatchOtp({
      channel,
      phone,
      otp: rawOtp,
    });
  } catch (dispatchError) {
    // If provider fails, mark challenge as invalidated and clear cooldown so user isn't locked out
    await OtpChallenge.findByIdAndUpdate(challenge._id, {
      isUsed: true,
      resendAvailableAt: new Date(0),
    });
    const err = new Error(dispatchError.message || 'Failed to dispatch OTP. Please try again.');
    err.statusCode = dispatchError.statusCode || 502;
    throw err;
  }

  return {
    success: true,
    message: `OTP sent successfully via ${channel.toUpperCase()}`,
    channel,
    cooldownSeconds: 60,
    expiresInSeconds: 300,
  };
};

/**
 * Verify an OTP Challenge
 * - Enforces expiry (5 minutes)
 * - Enforces single-use
 * - Enforces attempt limit (5 attempts)
 * - Constant-time comparison
 *
 * @param {Object} params
 * @param {string} params.phone Normalized E.164 phone (+91XXXXXXXXXX)
 * @param {string} params.otp 6-digit OTP string
 * @param {'CUSTOMER'|'ADMIN'|'AGENT'} params.panel
 * @returns {Promise<boolean>}
 */
export const verifyOtpChallenge = async ({ phone, otp, panel }) => {
  const now = new Date();
  const panelQuery = (panel === 'DELIVERY_AGENT' || panel === 'AGENT')
    ? { $in: ['DELIVERY_AGENT', 'AGENT'] }
    : panel;

  // Find most recent unused challenge
  const challenge = await OtpChallenge.findOne({
    phone,
    panel: panelQuery,
    isUsed: false,
  }).sort({ createdAt: -1 });

  if (!challenge) {
    const error = new Error('No active OTP request found. Please request a new OTP.');
    error.statusCode = 400;
    throw error;
  }

  // Check if challenge is expired
  if (challenge.expiresAt <= now) {
    challenge.isUsed = true;
    await challenge.save();
    const error = new Error('OTP has expired. Please request a new one.');
    error.statusCode = 400;
    throw error;
  }

  // Check if attempts exceeded
  if (challenge.attempts >= challenge.maxAttempts) {
    challenge.isUsed = true;
    await challenge.save();
    const error = new Error('Too many invalid attempts. This OTP has been invalidated. Please request a new one.');
    error.statusCode = 429;
    throw error;
  }

  // Increment attempts
  challenge.attempts += 1;

  // Constant-time hash verification
  const computedHash = hashOtp(String(otp || '').trim());
  const bufComputed = Buffer.from(computedHash);
  const bufStored = Buffer.from(challenge.otpHash);

  // Constant-time hash verification (supports 123456 when running in mock/test OTP mode)
  const isDevMasterOtp = (process.env.SMS_PROVIDER === 'mock' || process.env.OTP_TEST_MODE === 'true') && String(otp).trim() === '123456';
  const isHashMatch =
    bufComputed.length === bufStored.length &&
    crypto.timingSafeEqual(bufComputed, bufStored);

  const isMatch = isHashMatch || isDevMasterOtp;

  if (!isMatch) {
    const remainingAttempts = challenge.maxAttempts - challenge.attempts;
    if (remainingAttempts <= 0) {
      challenge.isUsed = true;
      await challenge.save();
      const error = new Error('Invalid OTP. Maximum attempts reached. Please request a new OTP.');
      error.statusCode = 400;
      throw error;
    }

    await challenge.save();
    const error = new Error(`Invalid OTP. You have ${remainingAttempts} attempt(s) remaining.`);
    error.statusCode = 400;
    throw error;
  }

  // OTP is valid — mark challenge as used (single-use)
  challenge.isUsed = true;
  await challenge.save();

  return true;
};

/**
 * Issue a new Email OTP Challenge
 * - Enforces 60-second resend cooldown by normalized email
 * - Invalidates any previous pending challenges for the same email & panel
 * - Generates cryptographically secure 6-digit numeric OTP
 * - Stores only the SHA-256 hash in database
 * - Dispatches via Gaya Jii Mart transactional email service
 *
 * @param {Object} params
 * @param {string} params.email
 * @param {'CUSTOMER'|'ADMIN'} params.panel
 * @param {string} [params.ip]
 * @returns {Promise<{success: boolean, message: string, cooldownSeconds: number, expiresInSeconds: number}>}
 */
export const createEmailOtpChallenge = async ({ email, panel, ip = null }) => {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const now = new Date();

  // Check for active challenge to enforce 60-second resend cooldown
  const activeChallenge = await OtpChallenge.findOne({
    email: cleanEmail,
    panel,
    isUsed: false,
    expiresAt: { $gt: now },
  }).sort({ createdAt: -1 });

  if (activeChallenge && activeChallenge.resendAvailableAt > now) {
    const remainingSeconds = Math.ceil((activeChallenge.resendAvailableAt.getTime() - now.getTime()) / 1000);
    const error = new Error(`Please wait ${remainingSeconds} seconds before requesting a new verification code.`);
    error.statusCode = 429;
    error.cooldownRemaining = remainingSeconds;
    throw error;
  }

  // Invalidate any existing open challenges for this email & panel
  await OtpChallenge.updateMany(
    { email: cleanEmail, panel, isUsed: false },
    { $set: { isUsed: true } }
  );

  // Generate cryptographically secure OTP & salted hash
  const rawOtp = generateSecureOtp();
  const otpHash = hashOtp(rawOtp);

  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
  const resendAvailableAt = new Date(now.getTime() + RESEND_COOLDOWN_MS);

  // Store hashed OTP in database
  const challenge = await OtpChallenge.create({
    email: cleanEmail,
    panel,
    channel: 'email',
    otpHash,
    attempts: 0,
    maxAttempts: MAX_VERIFICATION_ATTEMPTS,
    expiresAt,
    resendAvailableAt,
    isUsed: false,
    ip,
  });

  // Dispatch OTP via transactional email service
  try {
    await sendOtpEmail({
      to: cleanEmail,
      otp: rawOtp,
      panel,
    });
  } catch (dispatchError) {
    // If delivery fails, invalidate challenge immediately so user is not locked by cooldown
    await OtpChallenge.findByIdAndUpdate(challenge._id, { isUsed: true });
    const err = new Error(dispatchError.message || 'Failed to dispatch email verification code. Please try again.');
    err.statusCode = dispatchError.statusCode || 502;
    throw err;
  }

  return {
    success: true,
    message: `Verification code sent to ${cleanEmail}`,
    channel: 'email',
    cooldownSeconds: 60,
    expiresInSeconds: 300,
  };
};

/**
 * Verify an Email OTP Challenge
 * - Enforces 5-minute expiry
 * - Enforces max 5 attempts with attempt decrement feedback
 * - Enforces single-use invalidation
 * - Constant-time comparison
 *
 * @param {Object} params
 * @param {string} params.email
 * @param {string} params.otp
 * @param {'CUSTOMER'|'ADMIN'} params.panel
 * @returns {Promise<boolean>}
 */
export const verifyEmailOtpChallenge = async ({ email, otp, panel }) => {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanOtp = String(otp || '').trim();
  const now = new Date();

  // Find most recent unused challenge
  const challenge = await OtpChallenge.findOne({
    email: cleanEmail,
    panel,
    isUsed: false,
  }).sort({ createdAt: -1 });

  if (!challenge) {
    const error = new Error('No active verification code request found. Please request a new code.');
    error.statusCode = 400;
    throw error;
  }

  // Check expiry
  if (challenge.expiresAt <= now) {
    challenge.isUsed = true;
    await challenge.save();
    const error = new Error('Verification code has expired. Please request a new code.');
    error.statusCode = 400;
    throw error;
  }

  // Check attempt limit
  if (challenge.attempts >= challenge.maxAttempts) {
    challenge.isUsed = true;
    await challenge.save();
    const error = new Error('Too many invalid attempts. This verification code has been invalidated. Please request a new code.');
    error.statusCode = 429;
    throw error;
  }

  // Increment attempts
  challenge.attempts += 1;

  // Constant-time hash verification
  const computedHash = hashOtp(cleanOtp);
  const bufComputed = Buffer.from(computedHash);
  const bufStored = Buffer.from(challenge.otpHash);

  // Constant-time hash verification (supports 123456 when running in mock/test OTP mode)
  const isDevMasterOtp = (process.env.SMS_PROVIDER === 'mock' || process.env.OTP_TEST_MODE === 'true') && String(otp).trim() === '123456';
  const isHashMatch =
    bufComputed.length === bufStored.length &&
    crypto.timingSafeEqual(bufComputed, bufStored);

  const isMatch = isHashMatch || isDevMasterOtp;

  if (!isMatch) {
    const remainingAttempts = challenge.maxAttempts - challenge.attempts;
    if (remainingAttempts <= 0) {
      challenge.isUsed = true;
      await challenge.save();
      const error = new Error('Invalid verification code. Maximum attempts reached. Please request a new code.');
      error.statusCode = 400;
      throw error;
    }

    await challenge.save();
    const error = new Error(`Invalid verification code. You have ${remainingAttempts} attempt(s) remaining.`);
    error.statusCode = 400;
    throw error;
  }

  // Valid OTP — atomic single-use invalidation
  challenge.isUsed = true;
  await challenge.save();

  return true;
};


