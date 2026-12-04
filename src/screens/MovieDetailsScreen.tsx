import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { isAbortError, TmdbService } from '../api/tmdbService';
import { ProviderBadge } from '../components/ProviderBadge';
import { Spacing } from '../constants/theme';
import { useAppTheme, usePreferences } from '../contexts/PreferencesContext';
import { TmdbMapper } from '../models/TmdbMapper';
import { Movie, RootStackParamList, WatchProvider } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'MovieDetails'>;

const ACCESS_TYPE_LABELS: Record<WatchProvider['accessType'], string> = {
  flatrate: 'Incluído na subscrição',
  rent: 'Alugar',
  buy: 'Comprar',
};

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

function formatRuntime(minutes?: number): string | null {
  if (!minutes) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours}h ${rest.toString().padStart(2, '0')}min` : `${rest}min`;
}

/**
 * Movie metadata + streaming providers for the configured region (US4 - View + Controller).
 */
export function MovieDetailsScreen({ route }: Props) {
  const { movieId } = route.params;
  const theme = useAppTheme();
  const { preferences } = usePreferences();
  const region = preferences.defaultRegion;

  const [movie, setMovie] = useState<Movie | null>(null);
  const [isLoadingMovie, setIsLoadingMovie] = useState(true);
  const [movieError, setMovieError] = useState<string | null>(null);

  const [providers, setProviders] = useState<WatchProvider[]>([]);
  const [isLoadingProviders, setIsLoadingProviders] = useState(true);
  const [providersError, setProvidersError] = useState<string | null>(null);

  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoadingMovie(true);
    setMovieError(null);

    TmdbService.getMovieDetails(movieId, controller.signal)
      .then(setMovie)
      .catch((err) => {
        if (!isAbortError(err)) setMovieError(errorMessage(err, 'Não foi possível carregar o filme.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingMovie(false);
      });

    return () => controller.abort();
  }, [movieId, retryToken]);

  // Reloads when the region preference changes (AC05).
  useEffect(() => {
    const controller = new AbortController();
    setIsLoadingProviders(true);
    setProvidersError(null);

    TmdbService.getWatchProviders(movieId, region, controller.signal)
      .then(setProviders)
      .catch((err) => {
        if (!isAbortError(err)) {
          setProviders([]);
          setProvidersError(errorMessage(err, 'Não foi possível obter as plataformas.'));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingProviders(false);
      });

    return () => controller.abort();
  }, [movieId, region, retryToken]);

  if (isLoadingMovie && !movie) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!movie) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <Ionicons name="alert-circle-outline" size={48} color={theme.error} />
        <Text style={[styles.stateText, { color: theme.textSecondary }]}>
          {movieError ?? 'Filme indisponível.'}
        </Text>
        <Pressable
          onPress={() => setRetryToken((token) => token + 1)}
          style={[styles.retryButton, { borderColor: theme.primary }]}
        >
          <Text style={[styles.retryText, { color: theme.primary }]}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }

  const backdropUrl = TmdbService.imageUrl(movie.backdropPath, 'w780');
  const posterUrl = TmdbService.imageUrl(movie.posterPath);
  const year = TmdbMapper.releaseYear(movie.releaseDate);
  const runtime = formatRuntime(movie.runtime);
  const metaParts = [year ? String(year) : null, runtime].filter(Boolean).join('  ·  ');
  const groupedProviders = (Object.keys(ACCESS_TYPE_LABELS) as WatchProvider['accessType'][])
    .map((accessType) => ({
      accessType,
      items: providers.filter((provider) => provider.accessType === accessType),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.scrollContent}
    >
      {backdropUrl ? (
        <Image source={{ uri: backdropUrl }} style={styles.backdrop} />
      ) : (
        <View style={[styles.backdrop, { backgroundColor: theme.surfaceVariant }]} />
      )}

      <View style={styles.headerRow}>
        {posterUrl ? (
          <Image source={{ uri: posterUrl }} style={[styles.poster, { borderColor: theme.background }]} />
        ) : (
          <View
            style={[
              styles.poster,
              styles.posterPlaceholder,
              { backgroundColor: theme.surfaceVariant, borderColor: theme.background },
            ]}
          >
            <Ionicons name="film-outline" size={36} color={theme.textMuted} />
          </View>
        )}

        <View style={styles.headerInfo}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>{movie.title}</Text>
          {movie.originalTitle && movie.originalTitle !== movie.title ? (
            <Text style={[styles.originalTitle, { color: theme.textMuted }]}>{movie.originalTitle}</Text>
          ) : null}
          {metaParts ? (
            <Text style={[styles.meta, { color: theme.textSecondary }]}>{metaParts}</Text>
          ) : null}
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={16} color={theme.secondary} />
            <Text style={[styles.ratingValue, { color: theme.textPrimary }]}>
              {movie.voteCount > 0 ? movie.voteAverage.toFixed(1) : '—'}
            </Text>
            <Text style={[styles.ratingCount, { color: theme.textMuted }]}>
              ({movie.voteCount} votos TMDB)
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        {movie.genres && movie.genres.length > 0 ? (
          <View style={styles.genres}>
            {movie.genres.map((genre) => (
              <View key={genre} style={[styles.genreChip, { backgroundColor: theme.surfaceVariant }]}>
                <Text style={[styles.genreText, { color: theme.textSecondary }]}>{genre}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Sinopse</Text>
        <Text style={[styles.overview, { color: theme.textSecondary }]}>
          {movie.overview || 'Sinopse indisponível.'}
        </Text>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Onde assistir</Text>
          <Text style={[styles.regionTag, { color: theme.textMuted, borderColor: theme.border }]}>
            {region}
          </Text>
        </View>

        {isLoadingProviders ? (
          <ActivityIndicator color={theme.primary} style={styles.providersLoading} />
        ) : providersError ? (
          <Text style={[styles.stateText, styles.leftText, { color: theme.error }]}>{providersError}</Text>
        ) : groupedProviders.length === 0 ? (
          <Text style={[styles.stateText, styles.leftText, { color: theme.textSecondary }]}>
            Este filme não está disponível em streaming, aluguer ou compra na região {region}.
          </Text>
        ) : (
          groupedProviders.map((group) => (
            <View key={group.accessType} style={styles.providerGroup}>
              <Text style={[styles.groupLabel, { color: theme.textSecondary }]}>
                {ACCESS_TYPE_LABELS[group.accessType]}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.providerRow}>
                {group.items.map((provider) => (
                  <ProviderBadge
                    key={`${group.accessType}-${provider.providerId}`}
                    provider={provider}
                    subscribed={preferences.streamingProviders.includes(String(provider.providerId))}
                  />
                ))}
              </ScrollView>
            </View>
          ))
        )}

        <Text style={[styles.attribution, { color: theme.textMuted }]}>
          Dados de filmes: TMDB. Disponibilidade em streaming: JustWatch.
        </Text>
      </View>
    </ScrollView>
  );
}

const POSTER_WIDTH = 110;

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    gap: 8,
  },
  scrollContent: {
    paddingBottom: Spacing.xl,
  },
  backdrop: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  headerRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    marginTop: -POSTER_WIDTH * 0.5,
    gap: Spacing.md,
  },
  poster: {
    width: POSTER_WIDTH,
    height: POSTER_WIDTH * 1.5,
    borderRadius: 10,
    borderWidth: 3,
  },
  posterPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  originalTitle: {
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: 2,
  },
  meta: {
    fontSize: 13,
    marginTop: 6,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  ratingValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  ratingCount: {
    fontSize: 12,
  },
  body: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  genres: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.md,
  },
  genreChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  genreText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  regionTag: {
    fontSize: 12,
    fontWeight: '700',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginBottom: Spacing.sm,
  },
  overview: {
    fontSize: 14,
    lineHeight: 21,
  },
  providersLoading: {
    alignSelf: 'flex-start',
    marginVertical: Spacing.sm,
  },
  providerGroup: {
    marginBottom: Spacing.md,
  },
  groupLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: Spacing.sm,
  },
  providerRow: {
    gap: 8,
  },
  stateText: {
    fontSize: 14,
    textAlign: 'center',
  },
  leftText: {
    textAlign: 'left',
  },
  retryButton: {
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  retryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  attribution: {
    fontSize: 11,
    marginTop: Spacing.lg,
  },
});
