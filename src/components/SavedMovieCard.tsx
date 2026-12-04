import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TmdbService } from '../api/tmdbService';
import { Spacing } from '../constants/theme';
import { useAppTheme } from '../contexts/PreferencesContext';
import { WATCH_STATUS_LABELS } from '../models/SavedMovieModel';
import { SavedMovie, WatchStatus } from '../types';

interface SavedMovieCardProps {
  movie: SavedMovie;
  onPress: (movie: SavedMovie) => void;
  onRate: (movie: SavedMovie) => void;
  onChangeStatus: (movie: SavedMovie) => void;
  onShare: (movie: SavedMovie) => void;
  onDelete: (movie: SavedMovie) => void;
}

const STATUS_BADGE_ICONS: Record<WatchStatus, keyof typeof Ionicons.glyphMap> = {
  [WatchStatus.PLAN_TO_WATCH]: 'bookmark-outline',
  [WatchStatus.WATCHING]: 'play-circle-outline',
  [WatchStatus.WATCHED]: 'checkmark-circle-outline',
  [WatchStatus.FAVORITE]: 'heart',
};

/**
 * SavedMovie Card component inside ListDetailsScreen (View Layer - US3).
 */
export function SavedMovieCard({
  movie,
  onPress,
  onRate,
  onChangeStatus,
  onShare,
  onDelete,
}: SavedMovieCardProps) {
  const theme = useAppTheme();
  const posterUrl = TmdbService.imageUrl(movie.posterPath, 'w185');

  return (
    <Pressable
      onPress={() => onPress(movie)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      {posterUrl ? (
        <Image source={{ uri: posterUrl }} style={styles.poster} />
      ) : (
        <View style={[styles.poster, styles.placeholder, { backgroundColor: theme.surfaceVariant }]}>
          <Ionicons name="film-outline" size={26} color={theme.textMuted} />
        </View>
      )}

      <View style={styles.body}>
        <View style={styles.topRow}>
          <View style={styles.titleBlock}>
            <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={2}>
              {movie.title}
            </Text>
            {movie.releaseYear > 0 ? (
              <Text style={[styles.year, { color: theme.textSecondary }]}>
                {movie.releaseYear}
              </Text>
            ) : null}
          </View>

          <Pressable
            onPress={() => onDelete(movie)}
            hitSlop={10}
            accessibilityLabel={`Remover ${movie.title}`}
            style={styles.deleteBtn}
          >
            <Ionicons name="trash-outline" size={18} color={theme.error} />
          </Pressable>
        </View>

        <View style={styles.badgesRow}>
          <Pressable
            onPress={() => onChangeStatus(movie)}
            style={[
              styles.statusBadge,
              {
                backgroundColor: theme.surfaceVariant,
                borderColor:
                  movie.status === WatchStatus.FAVORITE
                    ? theme.primary
                    : movie.status === WatchStatus.WATCHED
                    ? theme.success
                    : theme.border,
              },
            ]}
          >
            <Ionicons
              name={STATUS_BADGE_ICONS[movie.status]}
              size={13}
              color={
                movie.status === WatchStatus.FAVORITE
                  ? theme.primary
                  : movie.status === WatchStatus.WATCHED
                  ? theme.success
                  : theme.textSecondary
              }
            />
            <Text style={[styles.statusText, { color: theme.textPrimary }]}>
              {WATCH_STATUS_LABELS[movie.status]}
            </Text>
          </Pressable>

          {movie.rating ? (
            <View style={[styles.ratingPill, { backgroundColor: theme.surfaceVariant }]}>
              <Ionicons name="star" size={13} color={theme.secondary} />
              <Text style={[styles.ratingText, { color: theme.textPrimary }]}>
                {movie.rating.score.toFixed(1)}
              </Text>
            </View>
          ) : null}
        </View>

        {movie.rating?.comment ? (
          <Text style={[styles.comment, { color: theme.textSecondary }]} numberOfLines={2}>
            “{movie.rating.comment}”
          </Text>
        ) : null}

        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => onRate(movie)}
            style={[styles.rateButton, { borderColor: theme.primary }]}
          >
            <Ionicons name="star-outline" size={14} color={theme.primary} />
            <Text style={[styles.rateButtonText, { color: theme.primary }]}>
              {movie.rating ? 'Editar Avaliação' : 'Avaliar'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onShare(movie)}
            style={[styles.shareButton, { borderColor: theme.border, backgroundColor: theme.surfaceVariant }]}
            accessibilityLabel={`Partilhar ${movie.title}`}
          >
            <Ionicons name="share-social-outline" size={14} color={theme.textPrimary} />
            <Text style={[styles.shareButtonText, { color: theme.textPrimary }]}>
              Partilhar
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    gap: 12,
  },
  poster: {
    width: 74,
    height: 110,
    borderRadius: 8,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  year: {
    fontSize: 12,
    marginTop: 2,
  },
  deleteBtn: {
    padding: 4,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
  },
  comment: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  rateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  rateButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  shareButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
