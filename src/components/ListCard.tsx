import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing } from '../constants/theme';
import { MovieList } from '../types';
import { useAppTheme } from '../contexts/PreferencesContext';

interface ListCardProps {
  list: MovieList;
  onPress: (list: MovieList) => void;
  onDelete: (list: MovieList) => void;
}

function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Reusable MovieList Card component (View Layer - US2).
 */
export function ListCard({ list, onPress, onDelete }: ListCardProps) {
  const theme = useAppTheme();

  return (
    <Pressable
      onPress={() => onPress(list)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: theme.surfaceVariant }]}>
        <Ionicons name="albums-outline" size={22} color={theme.primary} />
      </View>

      <View style={styles.info}>
        <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
          {list.name}
        </Text>
        <Text style={[styles.meta, { color: theme.textSecondary }]}>
          Criada em {formatShortDate(list.createdAt)}
        </Text>
      </View>

      <Pressable
        onPress={() => onDelete(list)}
        hitSlop={10}
        style={styles.deleteButton}
        accessibilityLabel={`Eliminar lista ${list.name}`}
      >
        <Ionicons name="trash-outline" size={20} color={theme.error} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  info: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  meta: {
    fontSize: 12,
  },
  deleteButton: {
    padding: 6,
    marginLeft: 8,
  },
});
