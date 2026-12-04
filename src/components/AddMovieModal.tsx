import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Spacing } from '../constants/theme';
import { useAppTheme } from '../contexts/PreferencesContext';
import { InvalidDataError } from '../models/errors';
import { createSavedMovieEntity } from '../models/SavedMovieModel';
import { SavedMovie, WatchStatus } from '../types';
import { FormInput } from './FormInput';
import { PrimaryButton } from './PrimaryButton';
import { WatchStatusSelector } from './WatchStatusSelector';

interface AddMovieModalProps {
  visible: boolean;
  onClose: () => void;
  onAdd: (movie: SavedMovie) => Promise<void>;
}

/**
 * Modal dialog for manually adding a SavedMovie to a collection (View Layer - US3).
 */
export function AddMovieModal({ visible, onClose, onAdd }: AddMovieModalProps) {
  const theme = useAppTheme();
  const [title, setTitle] = useState('');
  const [releaseYearText, setReleaseYearText] = useState('');
  const [overview, setOverview] = useState('');
  const [status, setStatus] = useState<WatchStatus>(WatchStatus.PLAN_TO_WATCH);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setTitle('');
    setReleaseYearText('');
    setOverview('');
    setStatus(WatchStatus.PLAN_TO_WATCH);
    setError(null);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const parsedYear = Number.parseInt(releaseYearText.trim(), 10);
      const movieEntity = createSavedMovieEntity({
        title,
        releaseYear: Number.isFinite(parsedYear) ? parsedYear : 0,
        overview,
        status,
      });
      await onAdd(movieEntity);
      resetForm();
      onClose();
    } catch (err) {
      if (err instanceof InvalidDataError || err instanceof Error) {
        setError(err.message);
      } else {
        setError('Não foi possível adicionar o filme.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <View style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={[styles.title, { color: theme.textPrimary }]}>Adicionar Filme</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Registe manualmente um título nesta coleção.
            </Text>

            <FormInput
              label="Título"
              placeholder="Ex.: Interstellar"
              value={title}
              onChangeText={setTitle}
              error={error}
              autoFocus
              editable={!isSubmitting}
            />

            <FormInput
              label="Ano de lançamento (opcional)"
              placeholder="Ex.: 2014"
              value={releaseYearText}
              onChangeText={setReleaseYearText}
              keyboardType="number-pad"
              maxLength={4}
              editable={!isSubmitting}
            />

            <FormInput
              label="Sinopse / Notas (opcional)"
              placeholder="Breve descrição do filme..."
              value={overview}
              onChangeText={setOverview}
              multiline
              numberOfLines={3}
              editable={!isSubmitting}
              style={styles.overviewInput}
            />

            <WatchStatusSelector
              selected={status}
              onSelect={setStatus}
              disabled={isSubmitting}
            />

            <View style={styles.actions}>
              <Pressable
                onPress={handleClose}
                disabled={isSubmitting}
                style={[styles.cancelButton, { borderColor: theme.border }]}
              >
                <Text style={[styles.cancelText, { color: theme.textSecondary }]}>Cancelar</Text>
              </Pressable>

              <View style={styles.confirmWrapper}>
                <PrimaryButton title="Adicionar" onPress={handleSubmit} loading={isSubmitting} />
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  dialog: {
    maxHeight: '85%',
    borderRadius: 16,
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
    marginBottom: Spacing.md,
  },
  overviewInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: Spacing.xs,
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
