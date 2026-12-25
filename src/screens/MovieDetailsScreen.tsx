import React, { useEffect, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FirestoreService } from '../api/firestoreService';
import { ShareService } from '../api/shareService';
import { isAbortError, TmdbService } from '../api/tmdbService';
import { AddToListModal } from '../components/AddToListModal';
import { ProviderBadge } from '../components/ProviderBadge';
import { RatingModal } from '../components/RatingModal';
import { Spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { useAppTheme, usePreferences } from '../contexts/PreferencesContext';
import { createRatingEntity } from '../models/SavedMovieModel';
import { TmdbMapper } from '../models/TmdbMapper';
import { buildYouTubeAppUrl, buildYouTubeWebUrl } from '../models/TrailerLinks';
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
 * Opens the trailer in the native YouTube app, falling back to the browser (US10 AC03).
 * canOpenURL may report false in Expo Go even with YouTube installed (Android 11+ package
 * visibility); the https fallback still reaches the app through Android App Links / iOS Universal Links.
 */
async function openYouTubeTrailer(videoKey: string): Promise<void> {
  const appUrl = buildYouTubeAppUrl(videoKey, Platform.OS);
  try {
    if (await Linking.canOpenURL(appUrl)) {
      await Linking.openURL(appUrl);
      return;
    }
  } catch {
    // App not installed or scheme not handled: use the web fallback below.
  }
  await Linking.openURL(buildYouTubeWebUrl(videoKey));
}

/**
 * Movie metadata + streaming providers for the configured region (US4 - View + Controller).
 */
export function MovieDetailsScreen({ route, navigation }: Props) {
  const { movieId } = route.params;
  const { user } = useAuth();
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

  /** undefined = not fetched yet, null = movie has no trailer. */
  const [trailerKey, setTrailerKey] = useState<string | null | undefined>(undefined);
  const [isOpeningTrailer, setIsOpeningTrailer] = useState(false);
  const [isAddToListVisible, setIsAddToListVisible] = useState(false);
  const [isRatingVisible, setIsRatingVisible] = useState(false);

  useEffect(() => {
    setTrailerKey(undefined);
  }, [movieId]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: movie
        ? () => (
            <Pressable
              onPress={() => void ShareService.shareMovie(movie)}
              hitSlop={10}
              accessibilityLabel={`Partilhar ${movie.title}`}
            >
              <Ionicons name="share-social-outline" size={22} color={theme.textPrimary} />
            </Pressable>
          )
        : undefined,
    });
  }, [navigation, movie, theme.textPrimary]);

  const handleWatchTrailer = async () => {
    if (isOpeningTrailer) return;
    setIsOpeningTrailer(true);
    try {
      let key = trailerKey;
      if (key === undefined) {
        key = await TmdbService.getOfficialTrailerKey(movieId);
        setTrailerKey(key);
      }
      if (!key) {
        Alert.alert('Trailer indisponível', 'Não existe nenhum trailer oficial disponível para este filme.');
        return;
      }
      await openYouTubeTrailer(key);
    } catch (err) {
      Alert.alert('Erro', errorMessage(err, 'Não foi possível abrir o trailer.'));
    } finally {
      setIsOpeningTrailer(false);
    }
  };

  const handleSubmitTmdbRating = async (score: number, comment: string) => {
    const rating = createRatingEntity(score, comment);
    await TmdbService.submitGuestRating(movieId, rating.score);

    let syncedLists = 0;
    if (user?.userId) {
      try {
        syncedLists = await FirestoreService.updateRatingAcrossLists(user.userId, movieId, rating);
      } catch {
        // TMDB submission already succeeded; Firestore list sync is best-effort
      }
    }

    Alert.alert(
      'Avaliação enviada',
      syncedLists > 0
        ? `A sua nota (${rating.score.toFixed(1)} ★) foi submetida no TMDB e sincronizada nas suas listas.`
        : `A sua nota (${rating.score.toFixed(1)} ★) foi submetida no TMDB.`
    );
  };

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

        <Pressable
          onPress={() => void handleWatchTrailer()}
          disabled={isOpeningTrailer || trailerKey === null}
          accessibilityRole="button"
          accessibilityLabel="Ver trailer no YouTube"
          style={({ pressed }) => [
            styles.trailerButton,
            {
              backgroundColor: theme.primary,
              opacity: trailerKey === null ? 0.5 : pressed || isOpeningTrailer ? 0.8 : 1,
            },
          ]}
        >
          {isOpeningTrailer ? (
            <ActivityIndicator color={theme.onPrimary} />
          ) : (
            <>
              <Ionicons name="logo-youtube" size={20} color={theme.onPrimary} />
              <Text style={[styles.trailerText, { color: theme.onPrimary }]}>
                {trailerKey === null ? 'Sem trailer disponível' : 'Ver Trailer'}
              </Text>
            </>
          )}
        </Pressable>

        <View style={styles.secondaryActionsRow}>
          <Pressable
            onPress={() => setIsAddToListVisible(true)}
            style={({ pressed }) => [
              styles.secondaryActionButton,
              {
                backgroundColor: theme.surfaceVariant,
                borderColor: theme.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="bookmark-outline" size={18} color={theme.textPrimary} />
            <Text style={[styles.secondaryActionText, { color: theme.textPrimary }]}>
              Adicionar à Lista
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setIsRatingVisible(true)}
            style={({ pressed }) => [
              styles.secondaryActionButton,
              {
                backgroundColor: theme.surfaceVariant,
                borderColor: theme.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="star-outline" size={18} color={theme.secondary} />
            <Text style={[styles.secondaryActionText, { color: theme.textPrimary }]}>
              Avaliar
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void ShareService.shareMovie(movie)}
            style={({ pressed }) => [
              styles.secondaryActionButton,
              {
                backgroundColor: theme.surfaceVariant,
                borderColor: theme.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="share-social-outline" size={18} color={theme.textPrimary} />
            <Text style={[styles.secondaryActionText, { color: theme.textPrimary }]}>
              Partilhar
            </Text>
          </Pressable>
        </View>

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

      <AddToListModal
        visible={isAddToListVisible}
        movie={movie}
        onClose={() => setIsAddToListVisible(false)}
        onSaved={(listName, rated) =>
          Alert.alert(
            'Guardado',
            rated
              ? `"${movie.title}" adicionado à lista "${listName}" com a sua avaliação.`
              : `"${movie.title}" adicionado à lista "${listName}".`
          )
        }
      />

      <RatingModal
        visible={isRatingVisible}
        movieTitle={movie.title}
        onClose={() => setIsRatingVisible(false)}
        onSubmit={handleSubmitTmdbRating}
      />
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
  trailerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 10,
    paddingVertical: 13,
    marginBottom: Spacing.sm,
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: Spacing.lg,
  },
  secondaryActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 11,
  },
  secondaryActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  trailerText: {
    fontSize: 15,
    fontWeight: '700',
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
