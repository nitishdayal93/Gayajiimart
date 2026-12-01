import { OAuth2Client } from 'google-auth-library';

let oauthClient = null;
function getOAuthClient(clientId) {
  if (!oauthClient || oauthClient._clientId !== clientId) {
    oauthClient = new OAuth2Client(clientId);
    oauthClient._clientId = clientId;
  }
  return oauthClient;
}

/**
 * Optional test verifier hook for automated test suites
 */
export let testTokenVerifier = null;
export function setTestTokenVerifier(fn) {
  testTokenVerifier = fn;
}

/**
 * Authoritative Backend Verification of Google ID Token
 * Validates:
 * 1. Token presence & format
 * 2. Signature & integrity (via Google's public cert keys)
 * 3. Issuer (accounts.google.com or https://accounts.google.com)
 * 4. Audience (matches backend GOOGLE_CLIENT_ID)
 * 5. Expiration (exp > now)
 * 6. Verified Email (email_verified === true)
 * 7. Immutable Subject Identifier (sub)
 *
 * @param {string} idToken - The JWT credential returned by Google Identity Services
 * @returns {Promise<{ sub: string, email: string, name: string, picture: string, emailVerified: boolean }>}
 */
export async function verifyGoogleToken(idToken) {
  if (!idToken || typeof idToken !== 'string' || !idToken.trim()) {
    const err = new Error('Google ID token is required.');
    err.status = 400;
    throw err;
  }

  // Test suite hook (allows running comprehensive tests without live network call)
  if (process.env.NODE_ENV === 'test' && testTokenVerifier) {
    return await testTokenVerifier(idToken.trim());
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || !clientId.trim()) {
    const err = new Error('Google OAuth is not configured on the server. Please set GOOGLE_CLIENT_ID in your environment.');
    err.status = 503;
    throw err;
  }

  const client = getOAuthClient(clientId);

  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken: idToken.trim(),
      audience: clientId,
    });
  } catch (verifyErr) {
    const err = new Error(`Google token verification failed: ${verifyErr.message}`);
    err.status = 401;
    throw err;
  }

  const payload = ticket.getPayload();
  if (!payload) {
    const err = new Error('Invalid Google token: empty payload.');
    err.status = 401;
    throw err;
  }

  // Validate Issuer
  const validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
  if (!validIssuers.includes(payload.iss)) {
    const err = new Error(`Invalid Google token issuer: ${payload.iss}`);
    err.status = 401;
    throw err;
  }

  // Validate Audience
  if (payload.aud !== clientId) {
    const err = new Error(`Google token audience mismatch. Expected ${clientId}, got ${payload.aud}`);
    err.status = 401;
    throw err;
  }

  // Validate Expiration
  const nowInSec = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < nowInSec) {
    const err = new Error('Google ID token has expired. Please sign in again.');
    err.status = 401;
    throw err;
  }

  // Validate Email Verified
  if (!payload.email_verified) {
    const err = new Error('Your Google email address is not verified. A verified email is required for login.');
    err.status = 400;
    throw err;
  }

  if (!payload.sub || !payload.email) {
    const err = new Error('Google token is missing immutable identity fields (sub or email).');
    err.status = 400;
    throw err;
  }

  return {
    sub: payload.sub,
    email: payload.email.trim().toLowerCase(),
    name: payload.name ? payload.name.trim() : 'Google User',
    picture: payload.picture || '',
    emailVerified: true,
  };
}

