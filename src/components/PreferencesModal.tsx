import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { TmdbService } from '../api/tmdbService';
import { RegionOption, REGION_OPTIONS, STREAMING_PROVIDER_OPTIONS } from '../constants/preferences';
import { Spacing, ThemeColors } from '../constants/theme';
import { useAppTheme, usePreferences } from '../contexts/PreferencesContext';
import {
  SHAKE_SENSITIVITY_THRESHOLDS,
  ShakeSensitivity,
  UserPreferencesModel,
} from '../models/UserPreferencesModel';
import { searchRegions } from '../models/RegionOptions';
import { UserPreferences } from '../types';
import { FormInput } from './FormInput';
import { PrimaryButton } from './PrimaryButton';

interface PreferencesModalProps {
  visible: boolean;
  onClose: () => void;
}

/** Text fields are kept as strings while editing and parsed only on save. */
interface PreferencesDraft {
  cinemaRadiusKm: string;
  defaultRegion: string;
  minRating: string;
  minReleaseYear: string;
  streamingProviders: string[];
  shakeSensitivity: ShakeSensitivity;
  darkTheme: boolean;
}

const SENSITIVITY_LABELS: Record<ShakeSensitivity, string> = {
  HIGH: 'Alta',
  NORMAL: 'Normal',
  LOW: 'Baixa',
};

function toDraft(prefs: UserPreferences): PreferencesDraft {
  return {
    cinemaRadiusKm: String(prefs.cinemaRadiusKm),
    defaultRegion: prefs.defaultRegion,
    minRating: prefs.minRating.toFixed(1),
    minReleaseYear: String(prefs.minReleaseYear),
    streamingProviders: [...prefs.streamingProviders],
    shakeSensitivity: UserPreferencesModel.sensitivityFromThreshold(prefs.shakeThreshold),
    darkTheme: prefs.darkTheme,
  };
}

/** Empty or malformed numbers become NaN so the DomainValidator rejects them. */
function parseNumber(value: string): number {
  const normalized = value.trim().replace(',', '.');
  return normalized.length === 0 ? Number.NaN : Number(normalized);
}

function fromDraft(draft: PreferencesDraft): UserPreferences {
  return {
    cinemaRadiusKm: parseNumber(draft.cinemaRadiusKm),
    defaultRegion: draft.defaultRegion,
    minRating: parseNumber(draft.minRating),
    minReleaseYear: parseNumber(draft.minReleaseYear),
    streamingProviders: draft.streamingProviders,
    shakeThreshold: SHAKE_SENSITIVITY_THRESHOLDS[draft.shakeSensitivity],
    darkTheme: draft.darkTheme,
  };
}

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  theme: ThemeColors;
}

function Chip({ label, selected, onPress, theme }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? theme.primary : theme.surfaceVariant,
          borderColor: selected ? theme.primary : theme.border,
        },
      ]}
    >
      <Text style={[styles.chipText, { color: selected ? theme.onPrimary : theme.textPrimary }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** TMDB regions, fetched once per app session; the short built-in list is used offline. */
let cachedRegionOptions: RegionOption[] | null = null;

/**
 * Preferences editor (US8 - View). Delegates validation and persistence to PreferencesContext.
 */
export function PreferencesModal({ visible, onClose }: PreferencesModalProps) {
  const theme = useAppTheme();
  const { preferences, updatePreferences, resetPreferences } = usePreferences();

  const [draft, setDraft] = useState<PreferencesDraft>(() => toDraft(preferences));
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [regionOptions, setRegionOptions] = useState<ReadonlyArray<RegionOption>>(
    cachedRegionOptions ?? REGION_OPTIONS
  );
  const [regionQuery, setRegionQuery] = useState('');

  useEffect(() => {
    if (!visible || cachedRegionOptions) return;
    const controller = new AbortController();
    TmdbService.getWatchRegions(controller.signal)
      .then((options) => {
        if (options.length === 0) return;
        cachedRegionOptions = options;
        setRegionOptions(options);
      })
      .catch(() => undefined); // keep the built-in list
    return () => controller.abort();
  }, [visible]);

  // Start from the saved values each time the modal opens (discarding cancelled edits).
  useEffect(() => {
    if (visible) {
      setDraft(toDraft(preferences));
      setError(null);
      setRegionQuery('');
    }
  }, [visible, preferences]);

  const update = <K extends keyof PreferencesDraft>(field: K, value: PreferencesDraft[K]) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const toggleProvider = (id: string) => {
    setDraft((current) => ({
      ...current,
      streamingProviders: current.streamingProviders.includes(id)
        ? current.streamingProviders.filter((providerId) => providerId !== id)
        : [...current.streamingProviders, id],
    }));
  };

  const regionLabel = (code: string) => regionOptions.find((option) => option.code === code)?.label ?? code;

  // Empty search: the shortcut countries plus the selected one if it is not among them.
  const visibleRegions: RegionOption[] = regionQuery.trim()
    ? searchRegions(regionOptions, regionQuery)
    : [
        ...REGION_OPTIONS,
        ...(REGION_OPTIONS.some((option) => option.code === draft.defaultRegion)
          ? []
          : [{ code: draft.defaultRegion, label: regionLabel(draft.defaultRegion) }]),
      ];

  const handleClose = () => {
    if (isSaving) return;
    onClose();
  };

  const handleSave = async () => {
    setError(null);
    setIsSaving(true);
    try {
      await updatePreferences(fromDraft(draft));
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível guardar as preferências.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    setIsSaving(true);
    try {
      await resetPreferences();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível repor as preferências.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <View style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>Preferências</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Guardadas apenas neste dispositivo.
          </Text>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>Aparência</Text>
            <View style={[styles.switchRow, { borderColor: theme.border }]}>
              <Text style={[styles.switchLabel, { color: theme.textPrimary }]}>Tema escuro</Text>
              <Switch
                value={draft.darkTheme}
                onValueChange={(value) => update('darkTheme', value)}
                trackColor={{ true: theme.primary, false: theme.border }}
                thumbColor={theme.onPrimary}
              />
            </View>

            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>Região de streaming</Text>
            <FormInput
              label={`Selecionada: ${regionLabel(draft.defaultRegion)}`}
              placeholder="Pesquisar país (ex.: Japão)"
              value={regionQuery}
              onChangeText={setRegionQuery}
              autoCorrect={false}
              editable={!isSaving}
            />
            <View style={styles.chipRow}>
              {visibleRegions.map((region) => (
                <Chip
                  key={region.code}
                  label={`${region.label} (${region.code})`}
                  selected={draft.defaultRegion === region.code}
                  onPress={() => {
                    update('defaultRegion', region.code);
                    setRegionQuery('');
                  }}
                  theme={theme}
                />
              ))}
              {visibleRegions.length === 0 ? (
                <Text style={[styles.noMatches, { color: theme.textMuted }]}>Nenhum país encontrado.</Text>
              ) : null}
            </View>

            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              Plataformas subscritas
            </Text>
            <View style={styles.chipRow}>
              {STREAMING_PROVIDER_OPTIONS.map((provider) => (
                <Chip
                  key={provider.id}
                  label={provider.name}
                  selected={draft.streamingProviders.includes(provider.id)}
                  onPress={() => toggleProvider(provider.id)}
                  theme={theme}
                />
              ))}
            </View>

            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>Sugestões</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputCell}>
                <FormInput
                  label="Nota mínima (0–10)"
                  value={draft.minRating}
                  onChangeText={(value) => update('minRating', value)}
                  keyboardType="decimal-pad"
                  editable={!isSaving}
                />
              </View>
              <View style={styles.inputCell}>
                <FormInput
                  label="Ano mínimo (0 = todos)"
                  value={draft.minReleaseYear}
                  onChangeText={(value) => update('minReleaseYear', value)}
                  keyboardType="number-pad"
                  maxLength={4}
                  editable={!isSaving}
                />
              </View>
            </View>

            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              Sensibilidade ao agitar
            </Text>
            <View style={styles.chipRow}>
              {(Object.keys(SENSITIVITY_LABELS) as ShakeSensitivity[]).map((level) => (
                <Chip
                  key={level}
                  label={`${SENSITIVITY_LABELS[level]} (${SHAKE_SENSITIVITY_THRESHOLDS[level]}g)`}
                  selected={draft.shakeSensitivity === level}
                  onPress={() => update('shakeSensitivity', level)}
                  theme={theme}
                />
              ))}
            </View>

            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>Cinemas</Text>
            <FormInput
              label="Raio de pesquisa (1–100 km)"
              value={draft.cinemaRadiusKm}
              onChangeText={(value) => update('cinemaRadiusKm', value)}
              keyboardType="number-pad"
              maxLength={3}
              editable={!isSaving}
            />

            <Pressable onPress={handleReset} disabled={isSaving} style={styles.resetButton}>
              <Text style={[styles.resetText, { color: theme.textSecondary }]}>
                Repor valores por omissão
              </Text>
            </Pressable>
          </ScrollView>

          {error ? (
            <Text style={[styles.errorText, { color: theme.error }]} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              onPress={handleClose}
              disabled={isSaving}
              style={[styles.cancelButton, { borderColor: theme.border }]}
            >
              <Text style={[styles.cancelText, { color: theme.textSecondary }]}>Cancelar</Text>
            </Pressable>
            <View style={styles.confirmWrapper}>
              <PrimaryButton title="Guardar" onPress={handleSave} loading={isSaving} />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    marginBottom: Spacing.sm,
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingBottom: Spacing.sm,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  noMatches: {
    fontSize: 13,
    paddingVertical: 8,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputCell: {
    flex: 1,
  },
  resetButton: {
    alignSelf: 'center',
    paddingVertical: Spacing.sm,
    marginTop: Spacing.sm,
  },
  resetText: {
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  errorText: {
    fontSize: 13,
    marginTop: Spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: Spacing.sm,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
  },
  confirmWrapper: {
    flex: 1,
  },
});
