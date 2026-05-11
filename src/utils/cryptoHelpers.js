/**
 * Crypto Helpers — encrypt/decrypt IDs for URL obfuscation
 *
 * Uses Base64 encoding with a simple XOR cipher to hide raw MongoDB ObjectIds
 * in the browser URL bar. This is obfuscation, not cryptographic security.
 */

const SECRET_KEY = 'GhostVerse2026';

/**
 * Encrypt a raw ID string into a URL-safe obfuscated string.
 * @param {string} id - Raw MongoDB ObjectId (e.g. "507f1f77bcf86cd799439011")
 * @returns {string} URL-safe encrypted string
 */
export const encryptId = (id) => {
  if (!id) return '';
  try {
    const str = String(id);
    // XOR each char with the key
    let encrypted = '';
    for (let i = 0; i < str.length; i++) {
      encrypted += String.fromCharCode(
        str.charCodeAt(i) ^ SECRET_KEY.charCodeAt(i % SECRET_KEY.length)
      );
    }
    // Base64 encode, then make URL-safe
    return btoa(encrypted)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  } catch {
    console.error('encryptId failed, returning raw id');
    return id;
  }
};

/**
 * Decrypt a URL-safe obfuscated string back to the original ID.
 * @param {string} encryptedId - The encrypted string from the URL
 * @returns {string} Original MongoDB ObjectId
 */
export const decryptId = (encryptedId) => {
  if (!encryptedId) return '';
  try {
    // Restore standard Base64
    let base64 = encryptedId.replace(/-/g, '+').replace(/_/g, '/');
    // Add padding if needed
    while (base64.length % 4 !== 0) {
      base64 += '=';
    }
    const decoded = atob(base64);
    // XOR each char with the key to get original
    let decrypted = '';
    for (let i = 0; i < decoded.length; i++) {
      decrypted += String.fromCharCode(
        decoded.charCodeAt(i) ^ SECRET_KEY.charCodeAt(i % SECRET_KEY.length)
      );
    }
    return decrypted;
  } catch {
    console.error('decryptId failed, returning raw encryptedId');
    return encryptedId;
  }
};
