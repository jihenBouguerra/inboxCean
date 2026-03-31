import crypto from 'crypto';
import { config } from '../config';

interface EncryptedPayload {
  iv: string;
  authTag: string;
  ciphertext: string;
}

function getKey(): Buffer {
  return Buffer.from(config.TOKEN_ENCRYPTION_KEY, 'hex');
}

export function encrypt(plaintext: string): string {
  const key = getKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = cipher.update(plaintext, 'utf8', 'hex') + cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  const payload: EncryptedPayload = { iv: iv.toString('hex'), authTag, ciphertext };
  return JSON.stringify(payload);
}

export function decrypt(stored: string): string {
  const key = getKey();
  const { iv, authTag, ciphertext } = JSON.parse(stored) as EncryptedPayload;
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'hex'));
  decipher.setAuthTag(Buffer.from(authTag, 'hex'));
  return decipher.update(ciphertext, 'hex', 'utf8') + decipher.final('utf8');
}
