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
import { Ionicons } from '@expo/vector-icons';
import { Spacing } from '../constants/theme';
import { useAppTheme } from '../contexts/PreferencesContext';
import { InvalidRatingError } from '../models/errors';
import { FormInput } from './FormInput';
import { PrimaryButton } from './PrimaryButton';

interface RatingModalProps {
  visible: boolean;
  movieTitle: string;
  initialScore?: number;
  initialComment?: string;
  onClose: () => void;
  onSubmit: (score: number, comment: string) => Promise<void>;
}

const SCORE_PRESETS = [1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0];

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

          <View style={styles.starsHeader}>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((starIndex) => {
                const iconName: keyof typeof Ionicons.glyphMap =
                  score >= starIndex
                    ? 'star'
                    : score >= starIndex - 0.5
                    ? 'star-half'
                    : 'star-outline';
                return (
                  <Pressable
                    key={starIndex}
                    onPress={() => setScore(starIndex)}
                    disabled={isSubmitting}
                    hitSlop={6}
                  >
                    <Ionicons name={iconName} size={30} color={theme.secondary} />
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.scoreBadge, { color: theme.secondary }]}>
              {score.toFixed(1)} ★
            </Text>
          </View>

          <View style={styles.presetsRow}>
            {SCORE_PRESETS.map((preset) => {
              const selected = preset === score;
              return (
                <Pressable
                  key={preset}
                  onPress={() => setScore(preset)}
                  disabled={isSubmitting}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: selected ? theme.primary : theme.surfaceVariant,
                      borderColor: selected ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: selected ? theme.onPrimary : theme.textSecondary },
                    ]}
                  >
                    {preset.toFixed(1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <FormInput
            label="Comentário (opcional)"
            placeholder="Escreva a sua opinião sobre o filme..."
            value={comment}
            onChangeText={setComment}
            multiline
            numberOfLines={3}
            error={error}
            editable={!isSubmitting}
            style={styles.commentInput}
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
  starsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  scoreBadge: {
    fontSize: 20,
    fontWeight: '800',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.md,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
  },
  commentInput: {
    minHeight: 74,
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
