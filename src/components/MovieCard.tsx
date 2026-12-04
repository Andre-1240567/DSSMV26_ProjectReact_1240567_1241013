import React, { memo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TmdbService } from '../api/tmdbService';
import { Spacing } from '../constants/theme';
import { useAppTheme } from '../contexts/PreferencesContext';
import { TmdbMapper } from '../models/TmdbMapper';
import { Movie } from '../types';

interface MovieCardProps {
  movie: Movie;
  onPress: (movie: Movie) => void;
}

/**
 * TMDB search result row for FlatList (View Layer - US4 AC04).
 * Memoized so FlatList re-renders only the rows whose movie changed.
 */
function MovieCardComponent({ movie, onPress }: MovieCardProps) {
  const theme = useAppTheme();
  const posterUrl = TmdbService.imageUrl(movie.posterPath);
  const year = TmdbMapper.releaseYear(movie.releaseDate);

  return (
    <Pressable
      onPress={() => onPress(movie)}
      accessibilityRole="button"
      accessibilityLabel={`${movie.title}${year ? `, ${year}` : ''}`}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      {posterUrl ? (
        <Image source={{ uri: posterUrl }} style={[styles.poster, { backgroundColor: theme.surfaceVariant }]} />
      ) : (
        <View style={[styles.poster, styles.posterPlaceholder, { backgroundColor: theme.surfaceVariant }]}>
          <Ionicons name="film-outline" size={28} color={theme.textMuted} />
        </View>
      )}

      <View style={styles.info}>
        <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={2}>
          {movie.title}
        </Text>
        <View style={styles.metaRow}>
          <Text style={[styles.meta, { color: theme.textSecondary }]}>{year ?? 'Ano desconhecido'}</Text>
          {movie.voteCount > 0 ? (
            <View style={styles.rating}>
              <Ionicons name="star" size={13} color={theme.secondary} />
              <Text style={[styles.meta, { color: theme.textSecondary }]}>
                {movie.voteAverage.toFixed(1)}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.overview, { color: theme.textMuted }]} numberOfLines={3}>
          {movie.overview || 'Sinopse indisponível.'}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
    </Pressable>
  );
}

export const MovieCard = memo(MovieCardComponent);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    gap: 12,
  },
  poster: {
    width: 70,
    height: 105,
    borderRadius: 8,
  },
  posterPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  meta: {
    fontSize: 13,
    fontWeight: '500',
  },
  overview: {
    fontSize: 12,
    lineHeight: 16,
  },
});
