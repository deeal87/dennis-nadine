/**
 * Everything a device needs for sharing is derived from the password at login:
 * - the API key (proves to the server that this device knows the password)
 * - the AES key that encrypts the shared state (the server only sees ciphertext)
 */
import { deriveSyncKey, toHex } from './crypto';

export const API_KEY_SALT = 'dennis-nadine|api';
export const API_KEY_ITERATIONS = 100_000;
export const STATE_KEY_SALT = 'dennis-nadine|sync-v2';

export async function deriveApiKey(password: string, iterations = API_KEY_ITERATIONS): Promise<string> {
  const encoder = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', encoder.encode(password.trim()), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(API_KEY_SALT), iterations }, base, 256);
  return toHex(new Uint8Array(bits));
}

export function deriveStateKey(password: string): Promise<CryptoKey> {
  return deriveSyncKey(password, STATE_KEY_SALT);
}
