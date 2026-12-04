import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Spacing } from '../constants/theme';
import { useAppTheme } from '../contexts/PreferencesContext';
import { ALL_WATCH_STATUSES, WATCH_STATUS_LABELS } from '../models/SavedMovieModel';
import { WatchStatus } from '../types';

interface WatchStatusSelectorProps {
  selected: WatchStatus;
  onSelect: (status: WatchStatus) => void;
  disabled?: boolean;
}

/**
 * Shared WatchStatus chip selector reused across AddMovieModal and AddToListModal (View Layer - US3).
 */
export function WatchStatusSelector({
  selected,
  onSelect,
  disabled = false,
}: WatchStatusSelectorProps) {
  const theme = useAppTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>Estado de visualização</Text>
      <View style={styles.row}>
        {ALL_WATCH_STATUSES.map((status) => {
          const isSelected = status === selected;
          return (
            <Pressable
              key={status}
              onPress={() => onSelect(status)}
              disabled={disabled}
              style={[
                styles.chip,
                {
                  backgroundColor: isSelected ? theme.primary : theme.surfaceVariant,
                  borderColor: isSelected ? theme.primary : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: isSelected ? theme.onPrimary : theme.textSecondary },
                ]}
              >
                {WATCH_STATUS_LABELS[status]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
