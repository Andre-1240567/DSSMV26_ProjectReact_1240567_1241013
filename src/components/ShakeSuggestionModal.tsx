import React from 'react';
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ShareService } from '../api/shareService';
import { TmdbService } from '../api/tmdbService';
import { Spacing } from '../constants/theme';
import { useAppTheme } from '../contexts/PreferencesContext';
import { SuggestionStatus } from '../hooks/useShakeToSuggest';
import { TmdbMapper } from '../models/TmdbMapper';
import { Movie } from '../types';
import { PrimaryButton } from './PrimaryButton';

interface ShakeSuggestionModalProps {
  visible: boolean;
  status: SuggestionStatus;
  movie: Movie | null;
  error: string | null;
  onClose: () => void;
  onAnother: () => void;
  onOpenDetails: (movie: Movie) => void;
}

/**
 * Random movie suggestion shown after a shake (US6 - View).
 */
export function ShakeSuggestionModal({
  visible,
  status,
  movie,
  error,
  onClose,
  onAnother,
  onOpenDetails,
}: ShakeSuggestionModalProps) {
  const theme = useAppTheme();
  const posterUrl = TmdbService.imageUrl(movie?.posterPath);
  const year = movie ? TmdbMapper.releaseYear(movie.releaseDate) : null;

  const renderContent = () => {
    if (status === 'loading') {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.message, { color: theme.textSecondary }]}>A escolher um filme...</Text>
        </View>
      );
    }

    if (status === 'error' || status === 'empty' || !movie) {
      return (
        <View style={styles.centered}>
          <Ionicons
            name={status === 'error' ? 'cloud-offline-outline' : 'sad-outline'}
            size={44}
            color={status === 'error' ? theme.error : theme.textMuted}
          />
          <Text style={[styles.message, { color: theme.textSecondary }]}>
            {status === 'error'
              ? error
              : 'Não há mais filmes que correspondam às suas preferências. Experimente baixar a nota ou o ano mínimo.'}
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.movieRow}>
        {posterUrl ? (
          <Image source={{ uri: posterUrl }} style={[styles.poster, { backgroundColor: theme.surfaceVariant }]} />
        ) : (
          <View style={[styles.poster, styles.posterPlaceholder, { backgroundColor: theme.surfaceVariant }]}>
            <Ionicons name="film-outline" size={32} color={theme.textMuted} />
          </View>
        )}
        <View style={styles.movieInfo}>
          <Text style={[styles.movieTitle, { color: theme.textPrimary }]} numberOfLines={3}>
            {movie.title}
          </Text>
          <View style={styles.metaRow}>
            {year ? <Text style={[styles.meta, { color: theme.textSecondary }]}>{year}</Text> : null}
            <Ionicons name="star" size={13} color={theme.secondary} />
            <Text style={[styles.meta, { color: theme.textSecondary }]}>{movie.voteAverage.toFixed(1)}</Text>
          </View>
          <Text style={[styles.overview, { color: theme.textMuted }]} numberOfLines={6}>
            {movie.overview || 'Sinopse indisponível.'}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.header}>
            <Ionicons name="shuffle" size={20} color={theme.primary} />
            <Text style={[styles.title, { color: theme.textPrimary }]}>Sugestão para hoje</Text>
            {status === 'ready' && movie ? (
              <Pressable
                onPress={() => void ShareService.shareMovie(movie)}
                hitSlop={10}
                accessibilityLabel={`Partilhar ${movie.title}`}
              >
                <Ionicons name="share-social-outline" size={20} color={theme.textSecondary} />
              </Pressable>
            ) : null}
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Fechar sugestão">
              <Ionicons name="close" size={22} color={theme.textSecondary} />
            </Pressable>
          </View>

          {renderContent()}

          <View style={styles.actions}>
            <Pressable
              onPress={onAnother}
              disabled={status === 'loading'}
              style={[styles.secondaryButton, { borderColor: theme.border }]}
            >
              <Text style={[styles.secondaryText, { color: theme.textSecondary }]}>Outra sugestão</Text>
            </Pressable>
            {status === 'ready' && movie ? (
              <View style={styles.primaryWrapper}>
                <PrimaryButton title="Ver detalhes" onPress={() => onOpenDetails(movie)} />
              </View>
            ) : null}
          </View>
        </View>
      </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.md,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
  },
  centered: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    gap: 10,
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
  },
  movieRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  poster: {
    width: 100,
    height: 150,
    borderRadius: 8,
  },
  posterPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  movieInfo: {
    flex: 1,
  },
  movieTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  meta: {
    fontSize: 13,
    fontWeight: '500',
    marginRight: 6,
  },
  overview: {
    fontSize: 12,
    lineHeight: 17,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: Spacing.lg,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '600',
  },
  primaryWrapper: {
    flex: 1,
  },
});
