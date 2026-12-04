import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing } from '../constants/theme';
import { useAppTheme } from '../contexts/PreferencesContext';
import { ALL_SORT_OPTIONS, SORT_OPTION_LABELS } from '../models/SavedMovieFilterSorter';
import { SavedMovieSortOption } from '../types';

interface SortOptionModalProps {
  visible: boolean;
  selected: SavedMovieSortOption;
  onSelect: (option: SavedMovieSortOption) => void;
  onClose: () => void;
}

/**
 * Modal for picking a SavedMovieSortOption (View Layer - US9).
 */
export function SortOptionModal({
  visible,
  selected,
  onSelect,
  onClose,
}: SortOptionModalProps) {
  const theme = useAppTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.border }]}
          onPress={(e) => e.stopPropagation()}
        >
          <Text style={[styles.title, { color: theme.textPrimary }]}>Ordenar Filmes</Text>

          {ALL_SORT_OPTIONS.map((option) => {
            const isSelected = option === selected;
            return (
              <Pressable
                key={option}
                onPress={() => {
                  onSelect(option);
                  onClose();
                }}
                style={[
                  styles.optionRow,
                  {
                    backgroundColor: isSelected ? theme.surfaceVariant : 'transparent',
                    borderColor: isSelected ? theme.primary : theme.border,
                  },
                ]}
              >
                <Ionicons
                  name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={isSelected ? theme.primary : theme.textMuted}
                />
                <Text style={[styles.optionLabel, { color: theme.textPrimary }]}>
                  {SORT_OPTION_LABELS[option]}
                </Text>
              </Pressable>
            );
          })}

          <View style={styles.footer}>
            <Pressable
              onPress={onClose}
              style={[styles.closeButton, { borderColor: theme.border }]}
            >
              <Text style={[styles.closeText, { color: theme.textSecondary }]}>Fechar</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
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
    fontSize: 19,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    marginTop: Spacing.xs,
  },
  closeButton: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  closeText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
