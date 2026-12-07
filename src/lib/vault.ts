/**
 * The vault keeps all user data encrypted at rest.
 * - A random 256-bit device key lives in the iOS Keychain / Android Keystore (expo-secure-store).
 * - The app state is serialised, AES-GCM encrypted with that key, and stored in AsyncStorage.
 * On web there is no secure enclave: the key falls back to localStorage (documented limitation).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { decryptString, encryptString, fromBase64, randomBytes, toBase64 } from './crypto';

const KEY_NAME = 'muhasaba.deviceKey.v1';
let cachedKey: Uint8Array | null = null;

async function readKey(): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(KEY_NAME) ?? null;
  return SecureStore.getItemAsync(KEY_NAME, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY });
}
async function writeKey(v: string) {
  if (Platform.OS === 'web') { globalThis.localStorage?.setItem(KEY_NAME, v); return; }
  await SecureStore.setItemAsync(KEY_NAME, v, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY });
}

export async function getDeviceKey(): Promise<Uint8Array> {
  if (cachedKey) return cachedKey;
  const existing = await readKey();
  if (existing) { cachedKey = fromBase64(existing); return cachedKey; }
  const k = randomBytes(32);
  await writeKey(toBase64(k));
  cachedKey = k;
  return k;
}

/** zustand `StateStorage`-compatible adapter that encrypts every write. */
export const encryptedStorage = {
  getItem: async (name: string): Promise<string | null> => {
    const raw = await AsyncStorage.getItem(name);
    if (!raw) return null;
    try { return decryptString(await getDeviceKey(), raw, name); }
    catch (e) { console.warn('[vault] could not decrypt stored data', e); return null; }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await AsyncStorage.setItem(name, encryptString(await getDeviceKey(), value, name));
  },
  removeItem: async (name: string): Promise<void> => { await AsyncStorage.removeItem(name); },
};

/** Removes every trace of local data, including the device key. */
export async function wipeDevice(): Promise<void> {
  await AsyncStorage.clear();
  cachedKey = null;
  if (Platform.OS === 'web') globalThis.localStorage?.removeItem(KEY_NAME);
  else await SecureStore.deleteItemAsync(KEY_NAME);
}

/* Small secret values (e.g. the recovery phrase) go straight into SecureStore. */
export async function setSecret(name: string, value: string | null) {
  if (Platform.OS === 'web') {
    if (value === null) globalThis.localStorage?.removeItem(name); else globalThis.localStorage?.setItem(name, value);
    return;
  }
  if (value === null) await SecureStore.deleteItemAsync(name); else await SecureStore.setItemAsync(name, value);
}
export async function getSecret(name: string): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(name) ?? null;
  return SecureStore.getItemAsync(name);
}
