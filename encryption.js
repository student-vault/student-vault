const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // recommended for GCM

function getKey() {
  const keyB64 = process.env.CREDENTIAL_ENCRYPTION_KEY;
  if (!keyB64) {
    throw new Error('CREDENTIAL_ENCRYPTION_KEY is not set. See .env.example.');
  }
  const key = Buffer.from(keyB64, 'base64');
  if (key.length !== 32) {
    throw new Error('CREDENTIAL_ENCRYPTION_KEY must decode to exactly 32 bytes.');
  }
  return key;
}

/**
 * Encrypts a plaintext string for storage at rest.
 * Returns the three components that must all be persisted together.
 */
function encryptCredential(plainText) {
  const key = getKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const ciphertext = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    credentialCiphertext: ciphertext.toString('base64'),
    credentialIv: iv.toString('base64'),
    credentialAuthTag: authTag.toString('base64'),
  };
}

/**
 * Decrypts a stored credential. Callers MUST authorize and audit-log this action
 * before calling — this function performs no access control of its own.
 */
function decryptCredential({ credentialCiphertext, credentialIv, credentialAuthTag }) {
  if (!credentialCiphertext || !credentialIv || !credentialAuthTag) return null;

  const key = getKey();
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(credentialIv, 'base64')
  );
  decipher.setAuthTag(Buffer.from(credentialAuthTag, 'base64'));

  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(credentialCiphertext, 'base64')),
    decipher.final(),
  ]);

  return plaintext.toString('utf8');
}

module.exports = { encryptCredential, decryptCredential };
