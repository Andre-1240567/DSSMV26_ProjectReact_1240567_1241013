import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Spacing } from '../constants/theme';
import { InvalidDataError } from '../models/errors';
import { FormInput } from './FormInput';
import { PrimaryButton } from './PrimaryButton';
import { useAppTheme } from '../contexts/PreferencesContext';

interface CreateListModalProps {
  visible: boolean;
  onClose: () => void;
  onCreate: (name: string) => Promise<void>;
}

/**
 * Modal dialog for creating a new MovieList (View Layer - US2).
 */
export function CreateListModal({ visible, onClose, onCreate }: CreateListModalProps) {
  const theme = useAppTheme();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    if (isSubmitting) return;
    setName('');
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await onCreate(name);
      setName('');
      onClose();
    } catch (err) {
      if (err instanceof InvalidDataError || err instanceof Error) {
        setError(err.message);
      } else {
        setError('Não foi possível criar a lista.');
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
          <Text style={[styles.title, { color: theme.textPrimary }]}>Nova Lista de Filmes</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Organize os seus filmes favoritos em coleções personalizadas.
          </Text>

          <FormInput
            label="Nome da lista"
            placeholder="Ex.: Favoritos, Para Ver Mais Tarde..."
            value={name}
            onChangeText={setName}
            error={error}
            autoFocus
            editable={!isSubmitting}
            onSubmitEditing={handleSubmit}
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
              <PrimaryButton title="Criar Lista" onPress={handleSubmit} loading={isSubmitting} />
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
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  dialog: {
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
