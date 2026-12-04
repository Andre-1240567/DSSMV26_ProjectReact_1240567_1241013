import AsyncStorage from '@react-native-async-storage/async-storage';
import { Config } from '../constants/config';
import { DomainValidator } from '../models/DomainValidator';
import { UserPreferencesModel } from '../models/UserPreferencesModel';
import { UserPreferences } from '../types';

const STORAGE_KEY = Config.storageKeys.preferences;

/**
 * Local persistence of UserPreferences via AsyncStorage (US8 AC02).
 */
export const PreferencesStorage = {
  /**
   * Loads stored preferences, falling back to defaults when nothing is stored,
   * the JSON is corrupted or the stored values no longer pass validation.
   */
  async loadPreferences(): Promise<UserPreferences> {
    try {
      const json = await AsyncStorage.getItem(STORAGE_KEY);
      if (json === null) {
        return UserPreferencesModel.defaults();
      }
      const merged = UserPreferencesModel.mergeWithDefaults(JSON.parse(json));
      return DomainValidator.validatePreferences(merged);
    } catch (err) {
      console.warn('[PreferencesStorage] A usar preferências por omissão:', err);
      return UserPreferencesModel.defaults();
    }
  },

  /** Persists already-validated preferences. Rethrows so the UI can report the failure. */
  async savePreferences(prefs: UserPreferences): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (err) {
      console.warn('[PreferencesStorage] Falha ao gravar preferências:', err);
      throw new Error('Não foi possível guardar as preferências no dispositivo.');
    }
  },

  async clearPreferences(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn('[PreferencesStorage] Falha ao limpar preferências:', err);
      throw new Error('Não foi possível repor as preferências.');
    }
  },
};
