import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing } from '../constants/theme';
import { useAppTheme } from '../contexts/PreferencesContext';
import { FormInput } from './FormInput';

const SCORE_PRESETS = [1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0];

interface StarRatingInputProps {
  score: number;
  comment: string;
  onChangeScore: (score: number) => void;
  onChangeComment: (comment: string) => void;
  disabled?: boolean;
  error?: string | null;
}

/**
 * Shared [1.0, 5.0] star rating & comment input reused across RatingModal, AddMovieModal and AddToListModal.
 */
export function StarRatingInput({
  score,
  comment,
  onChangeScore,
  onChangeComment,
  disabled = false,
  error = null,
}: StarRatingInputProps) {
  const theme = useAppTheme();

  return (
    <View>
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
                onPress={() => onChangeScore(starIndex)}
                disabled={disabled}
                hitSlop={6}
              >
                <Ionicons name={iconName} size={28} color={theme.secondary} />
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
              onPress={() => onChangeScore(preset)}
              disabled={disabled}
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
        onChangeText={onChangeComment}
        multiline
        numberOfLines={3}
        error={error}
        editable={!disabled}
        style={styles.commentInput}
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
    fontSize: 18,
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
    minHeight: 70,
    textAlignVertical: 'top',
  },
});
