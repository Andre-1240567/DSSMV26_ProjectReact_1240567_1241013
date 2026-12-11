import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Spacing } from '../constants/theme';
import { useAppTheme } from '../contexts/PreferencesContext';
import { formatDistance } from '../models/FoursquareMapper';
import { Cinema } from '../types';

interface CinemaCardProps {
  cinema: Cinema;
  selected: boolean;
  onPress: (cinema: Cinema) => void;
  onDirections: (cinema: Cinema) => void;
}

/**
 * Nearby cinema row for the CinemasScreen list (View Layer - US5).
 */
function CinemaCardComponent({ cinema, selected, onPress, onDirections }: CinemaCardProps) {
  const theme = useAppTheme();

  return (
    <Pressable
      onPress={() => onPress(cinema)}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: selected ? theme.primary : theme.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: theme.surfaceVariant }]}>
        <Ionicons name="videocam-outline" size={22} color={theme.primary} />
      </View>

      <View style={styles.info}>
        <Text style={[styles.name, { color: theme.textPrimary }]} numberOfLines={1}>
          {cinema.name}
        </Text>
        <Text style={[styles.address, { color: theme.textSecondary }]} numberOfLines={2}>
          {cinema.address}
        </Text>
        {cinema.distanceMeters !== undefined ? (
          <Text style={[styles.distance, { color: theme.textMuted }]}>
            a {formatDistance(cinema.distanceMeters)}
          </Text>
        ) : null}
      </View>

      <Pressable
        onPress={() => onDirections(cinema)}
        hitSlop={8}
        style={[styles.directionsButton, { borderColor: theme.primary }]}
        accessibilityLabel={`Direções para ${cinema.name}`}
      >
        <Ionicons name="navigate-outline" size={16} color={theme.primary} />
        <Text style={[styles.directionsText, { color: theme.primary }]}>Direções</Text>
      </Pressable>
    </Pressable>
  );
}

export const CinemaCard = memo(CinemaCardComponent);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  address: {
    fontSize: 12,
    lineHeight: 16,
  },
  distance: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  directionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  directionsText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
