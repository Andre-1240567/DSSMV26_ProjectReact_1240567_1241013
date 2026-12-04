import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FirestoreService } from '../api/firestoreService';
import { TmdbService } from '../api/tmdbService';
import { AddMovieModal } from '../components/AddMovieModal';
import { RatingModal } from '../components/RatingModal';
import { SavedMovieCard } from '../components/SavedMovieCard';
import { Spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { useAppTheme } from '../contexts/PreferencesContext';
import {
  ALL_WATCH_STATUSES,
  createRatingEntity,
  WATCH_STATUS_LABELS,
} from '../models/SavedMovieModel';
import { RootStackParamList, SavedMovie, WatchStatus } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ListDetails'>;

/**
 * List Details Screen managing SavedMovies, Ratings and Status updates (US3 - View + Controller).
 */
export function ListDetailsScreen({ route, navigation }: Props) {
  const { listId } = route.params;
  const { user } = useAuth();
  const theme = useAppTheme();

  const [movies, setMovies] = useState<SavedMovie[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [ratingTarget, setRatingTarget] = useState<SavedMovie | null>(null);

  useEffect(() => {
    if (!user?.userId) {
      setMovies([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const unsubscribe = FirestoreService.subscribeToListMovies(
      user.userId,
      listId,
      (fetchedMovies) => {
        setMovies(fetchedMovies);
        setIsLoading(false);
      },
      (errMsg) => {
        setErrorMessage(errMsg);
        setIsLoading(false);
      }
    );

    return unsubscribe;
  }, [user?.userId, listId]);

  const handleAddMovie = async (movie: SavedMovie) => {
    if (!user?.userId) {
      throw new Error('Sessão inválida. Inicie sessão novamente.');
    }
    await FirestoreService.addMovieToList(user.userId, listId, movie);
  };

  const handleSubmitRating = async (score: number, comment: string) => {
    if (!user?.userId || !ratingTarget) {
      throw new Error('Sessão ou filme inválido.');
    }

    const rating = createRatingEntity(score, comment, ratingTarget.rating?.ratingId);
    await FirestoreService.updateMovieRating(user.userId, listId, ratingTarget.internalId, rating);

    if (ratingTarget.tmdbId > 0) {
      try {
        await TmdbService.submitGuestRating(ratingTarget.tmdbId, rating.score);
      } catch {
        // Local Firestore persistence already succeeded; TMDB guest sync failure is non-fatal
      }
    }
  };

  const handleChangeStatus = (movie: SavedMovie) => {
    if (!user?.userId) return;

    const buttons = ALL_WATCH_STATUSES.map((status: WatchStatus) => ({
      text: WATCH_STATUS_LABELS[status],
      onPress: () => {
        void FirestoreService.updateMovieStatus(user.userId, listId, movie.internalId, status);
      },
    }));

    Alert.alert('Alterar Estado', movie.title, [
      ...buttons,
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  const handleDeleteMovie = (movie: SavedMovie) => {
    if (!user?.userId) return;

    Alert.alert(
      'Remover Filme',
      `Tem a certeza de que deseja remover "${movie.title}" desta lista?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              await FirestoreService.removeMovieFromList(user.userId, listId, movie.internalId);
              if (movie.tmdbId > 0 && movie.rating) {
                void TmdbService.deleteGuestRating(movie.tmdbId).catch(() => undefined);
              }
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Erro ao remover filme.';
              Alert.alert('Erro', msg);
            }
          },
        },
      ]
    );
  };

  const handleOpenDetails = (movie: SavedMovie) => {
    if (movie.tmdbId > 0) {
      navigation.navigate('MovieDetails', {
        movieId: movie.tmdbId,
        title: movie.title,
      });
    } else {
      Alert.alert(movie.title, movie.overview || 'Filme adicionado manualmente (sem ID TMDB).');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['bottom']}>
      {errorMessage ? (
        <View style={[styles.errorBanner, { borderColor: theme.error }]}>
          <Text style={[styles.errorText, { color: theme.error }]}>{errorMessage}</Text>
        </View>
      ) : null}

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            A carregar filmes...
          </Text>
        </View>
      ) : (
        <FlatList
          data={movies}
          keyExtractor={(item) => item.internalId}
          contentContainerStyle={movies.length === 0 ? styles.emptyContent : styles.listContent}
          ListHeaderComponent={
            movies.length > 0 ? (
              <Text style={[styles.countHeader, { color: theme.textSecondary }]}>
                {movies.length} {movies.length === 1 ? 'filme guardado' : 'filmes guardados'}
              </Text>
            ) : undefined
          }
          renderItem={({ item }) => (
            <SavedMovieCard
              movie={item}
              onPress={handleOpenDetails}
              onRate={setRatingTarget}
              onChangeStatus={handleChangeStatus}
              onDelete={handleDeleteMovie}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="videocam-outline" size={52} color={theme.textMuted} />
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                Lista sem filmes
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                Toque no botão + abaixo para adicionar manualmente ou adicione filmes a partir da Pesquisa.
              </Text>
            </View>
          }
        />
      )}

      <Pressable
        onPress={() => setIsAddModalVisible(true)}
        style={({ pressed }) => [
          styles.fab,
          { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 },
        ]}
        accessibilityLabel="Adicionar filme à lista"
      >
        <Ionicons name="add" size={28} color={theme.onPrimary} />
      </Pressable>

      <AddMovieModal
        visible={isAddModalVisible}
        onClose={() => setIsAddModalVisible(false)}
        onAdd={handleAddMovie}
      />

      <RatingModal
        visible={ratingTarget !== null}
        movieTitle={ratingTarget?.title ?? ''}
        initialScore={ratingTarget?.rating?.score}
        initialComment={ratingTarget?.rating?.comment}
        onClose={() => setRatingTarget(null)}
        onSubmit={handleSubmitRating}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  errorBanner: {
    margin: Spacing.lg,
    marginBottom: 0,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: 'rgba(207, 102, 121, 0.12)',
  },
  errorText: {
    fontSize: 13,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: 96,
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  countHeader: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
  fab: {
    position: 'absolute',
    right: Spacing.lg,
    bottom: Spacing.lg,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
});
