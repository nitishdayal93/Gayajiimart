/**
 * Phone Number Normalization & Validation Utility for Gaya Jii Mart
 * Strictly enforces Indian E.164 format (+91XXXXXXXXXX)
 * Valid Indian mobile numbers start with 6, 7, 8, or 9 and have exactly 10 digits.
 */

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

/**
 * Normalizes input phone to +91XXXXXXXXXX
 * @param {string} rawPhone 
 * @returns {string} E.164 formatted Indian phone number
 * @throws {Error} if phone number is not a valid Indian mobile number
 */
export const normalizeIndianPhone = (rawPhone) => {
  if (!rawPhone || typeof rawPhone !== 'string') {
    throw new Error('A valid Indian mobile number is required');
  }

  // Remove spaces, hyphens, parentheses, periods
  let cleaned = rawPhone.replace(/[\s\-().]/g, '').trim();

  // Strip leading +91 or 91 if present
  if (cleaned.startsWith('+91')) {
    cleaned = cleaned.slice(3);
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = cleaned.slice(1);
  }

  // Check if exactly 10 digits starting with 6, 7, 8, or 9
  if (!INDIAN_MOBILE_REGEX.test(cleaned)) {
    throw new Error('Invalid mobile number. Please enter a valid 10-digit Indian mobile number (+91)');
  }

  return `+91${cleaned}`;
};

/**
 * Validates whether the given phone string can be normalized to a valid Indian mobile number
 * @param {string} rawPhone 
 * @returns {boolean}
 */
export const isValidIndianPhone = (rawPhone) => {
  try {
    normalizeIndianPhone(rawPhone);
    return true;
  } catch {
    return false;
  }
};

/**
 * Returns database query variants to ensure 100% backward compatibility
 * with legacy 10-digit DB records (e.g. '9876543210') and new E.164 records ('+919876543210').
 * @param {string} normalizedPhone e.g. '+919876543210'
 * @returns {string[]} ['+919876543210', '9876543210']
 */
export const getPhoneLookupVariants = (normalizedPhone) => {
  const tenDigit = normalizedPhone.replace('+91', '');
  return [normalizedPhone, tenDigit];
};

