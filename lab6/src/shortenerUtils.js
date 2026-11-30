const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const CODE_PATTERN = /^[A-Za-z0-9_-]{2,32}$/;

function isValidHttpUrl(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return false;
  }

  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidAlias(alias) {
  if (typeof alias !== 'string') {
    return false;
  }
  return CODE_PATTERN.test(alias.trim());
}

function generateShortCode(length = 7) {
  const bytes = crypto.randomBytes(length);
  let result = '';

  for (let i = 0; i < length; i += 1) {
    result += ALPHABET[bytes[i] % ALPHABET.length];
  }

  return result;
}

module.exports = {
  isValidHttpUrl,
  isValidAlias,
  generateShortCode,
};