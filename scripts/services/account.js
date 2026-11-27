import { CUSTOMER_FIELDS, PROFILE_STORAGE_KEY } from '../constants.js';
import { readSavedData, saveData } from '../utils.js';

export function getProfile() {
  const profile = readSavedData(PROFILE_STORAGE_KEY, {});
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new Error('Saved profile is invalid. Clear the saved profile data and try again.');
  }
  return profile;
}

export function saveProfile(values) {
  const profile = Object.fromEntries(
    CUSTOMER_FIELDS.map(({ name }) => [name, String(values[name] || '').trim()]),
  );
  saveData(PROFILE_STORAGE_KEY, profile);
  return profile;
}
