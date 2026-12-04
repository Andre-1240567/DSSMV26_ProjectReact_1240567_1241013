import React, { useEffect, useState } from 'react';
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
import { useAppTheme } from '../contexts/PreferencesContext';
import { InvalidRatingError } from '../models/errors';
import { PrimaryButton } from './PrimaryButton';
import { StarRatingInput } from './StarRatingInput';

interface RatingModalProps {
  visible: boolean;
  movieTitle: string;
  initialScore?: number;
  initialComment?: string;
  onClose: () => void;
  onSubmit: (score: number, comment: string) => Promise<void>;
}

/**
 * Interactive Rating Modal ([1.0, 5.0] in 0.5 steps + optional comment) (View Layer - US3).
 */
export function RatingModal({
  visible,
  movieTitle,
  initialScore = 4.0,
  initialComment = '',
  onClose,
  onSubmit,
}: RatingModalProps) {
  const theme = useAppTheme();
  const [score, setScore] = useState(initialScore);
  const [comment, setComment] = useState(initialComment);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setScore(initialScore >= 1.0 && initialScore <= 5.0 ? initialScore : 4.0);
      setComment(initialComment);
      setError(null);
    }
  }, [visible, initialScore, initialComment]);

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const handleSave = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit(score, comment);
      onClose();
    } catch (err) {
      if (err instanceof InvalidRatingError || err instanceof Error) {
        setError(err.message);
      } else {
        setError('Não foi possível guardar a avaliação.');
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
          <Text style={[styles.title, { color: theme.textPrimary }]}>Avaliar Filme</Text>
          <Text style={[styles.movieTitle, { color: theme.textSecondary }]} numberOfLines={2}>
            {movieTitle}
          </Text>

          <StarRatingInput
            score={score}
            comment={comment}
            onChangeScore={setScore}
            onChangeComment={setComment}
            disabled={isSubmitting}
            error={error}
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
              <PrimaryButton title="Guardar" onPress={handleSave} loading={isSubmitting} />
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
  movieTitle: {
    fontSize: 14,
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
