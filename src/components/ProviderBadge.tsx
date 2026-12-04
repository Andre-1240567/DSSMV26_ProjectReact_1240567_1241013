import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { TmdbService } from '../api/tmdbService';
import { useAppTheme } from '../contexts/PreferencesContext';
import { WatchProvider } from '../types';

interface ProviderBadgeProps {
  provider: WatchProvider;
  /** Highlights providers the user subscribes to (US8 preferences). */
  subscribed?: boolean;
}

/**
 * Streaming platform logo + name (View Layer - US4 AC05).
 */
export function ProviderBadge({ provider, subscribed = false }: ProviderBadgeProps) {
  const theme = useAppTheme();
  const logoUrl = TmdbService.imageUrl(provider.logoPath, 'w92');

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: theme.surfaceVariant,
          borderColor: subscribed ? theme.success : theme.border,
        },
      ]}
      accessibilityLabel={`${provider.name}${subscribed ? ', subscrito' : ''}`}
    >
      {logoUrl ? (
        <Image source={{ uri: logoUrl }} style={styles.logo} />
      ) : (
        <View style={[styles.logo, { backgroundColor: theme.border }]} />
      )}
      <Text style={[styles.name, { color: theme.textPrimary }]} numberOfLines={2}>
        {provider.name}
      </Text>
      {subscribed ? <Text style={[styles.subscribed, { color: theme.success }]}>Subscrito</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 84,
    alignItems: 'center',
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 10,
    marginBottom: 6,
  },
  name: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  subscribed: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
});
