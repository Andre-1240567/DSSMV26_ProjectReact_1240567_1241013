import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FirestoreService } from '../api/firestoreService';
import { ShareService } from '../api/shareService';
import { TmdbService } from '../api/tmdbService';
import { AddMovieModal } from '../components/AddMovieModal';
import { RatingModal } from '../components/RatingModal';
import { SavedMovieCard } from '../components/SavedMovieCard';
import { SortOptionModal } from '../components/SortOptionModal';
import { Spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { useAppTheme } from '../contexts/PreferencesContext';
import { SavedMovieFilterSorter } from '../models/SavedMovieFilterSorter';
import {
  ALL_WATCH_STATUSES,
  createRatingEntity,
  WATCH_STATUS_LABELS,
} from '../models/SavedMovieModel';
import { RootStackParamList, SavedMovie, SavedMovieSortOption, WatchStatus } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ListDetails'>;

/**
 * List Details Screen managing SavedMovies, Ratings, and local Filter/Sort (US3 & US9).
 */
export function ListDetailsScreen({ route, navigation }: Props) {
  const { listId, listName } = route.params;
  const { user } = useAuth();
  const theme = useAppTheme();

  const [movies, setMovies] = useState<SavedMovie[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [ratingTarget, setRatingTarget] = useState<SavedMovie | null>(null);

  // US9 local filter & sort state (computed in memory via useMemo without extra network calls)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<WatchStatus | null>(null);
  const [sortOption, setSortOption] = useState<SavedMovieSortOption>(
    SavedMovieSortOption.DATE_ADDED_DESC
  );
  const [isSortModalVisible, setIsSortModalVisible] = useState(false);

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

  const visibleMovies = useMemo(
    () => SavedMovieFilterSorter.filterAndSort(movies, selectedStatus, searchQuery, sortOption),
    [movies, selectedStatus, searchQuery, sortOption]
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={() => void ShareService.shareMovieList(listName, visibleMovies)}
          hitSlop={10}
          accessibilityLabel={`Partilhar lista ${listName}`}
        >
          <Ionicons name="share-social-outline" size={22} color={theme.textPrimary} />
        </Pressable>
      ),
    });
  }, [navigation, listName, visibleMovies, theme.textPrimary]);

  const hasActiveFilters = selectedStatus !== null || searchQuery.trim().length > 0;

  const clearFilters = () => {
    setSelectedStatus(null);
    setSearchQuery('');
  };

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
    await FirestoreService.updateMovieRating(user.userId, listId, ratingTarget, rating);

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
              // Keep the TMDB rating while the movie is still rated in another list.
              if (movie.tmdbId > 0 && movie.rating) {
                const userId = user.userId;
                void FirestoreService.isMovieInAnyList(userId, movie.tmdbId)
                  .then((stillSaved) => (stillSaved ? undefined : TmdbService.deleteGuestRating(movie.tmdbId)))
                  .catch(() => undefined);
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

  const countText = hasActiveFilters
    ? `${visibleMovies.length} de ${movies.length} ${movies.length === 1 ? 'filme' : 'filmes'}`
    : `${movies.length} ${movies.length === 1 ? 'filme guardado' : 'filmes guardados'}`;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['bottom']}>
      {errorMessage ? (
        <View style={[styles.errorBanner, { borderColor: theme.error }]}>
          <Text style={[styles.errorText, { color: theme.error }]}>{errorMessage}</Text>
        </View>
      ) : null}

      {movies.length > 0 ? (
        <View style={[styles.controlsBox, { borderBottomColor: theme.border }]}>
          <View style={styles.searchRow}>
            <View
              style={[
                styles.searchBar,
                { backgroundColor: theme.surfaceVariant, borderColor: theme.border },
              ]}
            >
              <Ionicons name="search" size={16} color={theme.textMuted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Filtrar filmes na lista..."
                placeholderTextColor={theme.textMuted}
                autoCorrect={false}
                style={[styles.searchInput, { color: theme.textPrimary }]}
              />
              {searchQuery.length > 0 ? (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={16} color={theme.textMuted} />
                </Pressable>
              ) : null}
            </View>

            <Pressable
              onPress={() => setIsSortModalVisible(true)}
              style={[
                styles.sortButton,
                { backgroundColor: theme.surfaceVariant, borderColor: theme.border },
              ]}
              accessibilityLabel="Ordenar filmes"
            >
              <Ionicons name="swap-vertical" size={18} color={theme.primary} />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <Pressable
              onPress={() => setSelectedStatus(null)}
              style={[
                styles.chip,
                {
                  backgroundColor: selectedStatus === null ? theme.primary : theme.surfaceVariant,
                  borderColor: selectedStatus === null ? theme.primary : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: selectedStatus === null ? theme.onPrimary : theme.textSecondary },
                ]}
              >
                Todos
              </Text>
            </Pressable>

            {ALL_WATCH_STATUSES.map((status) => {
              const isSelected = selectedStatus === status;
              return (
                <Pressable
                  key={status}
                  onPress={() => setSelectedStatus(status)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isSelected ? theme.primary : theme.surfaceVariant,
                      borderColor: isSelected ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: isSelected ? theme.onPrimary : theme.textSecondary },
                    ]}
                  >
                    {WATCH_STATUS_LABELS[status]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.metaRow}>
            <Text style={[styles.countText, { color: theme.textSecondary }]}>{countText}</Text>
            {hasActiveFilters ? (
              <Pressable onPress={clearFilters} hitSlop={8}>
                <Text style={[styles.clearText, { color: theme.primary }]}>Limpar filtros</Text>
              </Pressable>
            ) : null}
          </View>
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
          data={visibleMovies}
          keyExtractor={(item) => item.internalId}
          contentContainerStyle={visibleMovies.length === 0 ? styles.emptyContent : styles.listContent}
          renderItem={({ item }) => (
            <SavedMovieCard
              movie={item}
              onPress={handleOpenDetails}
              onRate={setRatingTarget}
              onChangeStatus={handleChangeStatus}
              onShare={(savedMovie) => void ShareService.shareSavedMovie(savedMovie)}
              onDelete={handleDeleteMovie}
            />
          )}
          ListEmptyComponent={
            movies.length > 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="filter-outline" size={48} color={theme.textMuted} />
                <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                  Nenhum filme corresponde aos filtros
                </Text>
                <Pressable
                  onPress={clearFilters}
                  style={[styles.clearChipButton, { borderColor: theme.primary }]}
                >
                  <Text style={[styles.clearChipText, { color: theme.primary }]}>
                    Limpar filtros
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="videocam-outline" size={52} color={theme.textMuted} />
                <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                  Lista sem filmes
                </Text>
                <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                  Toque no botão + abaixo para adicionar manualmente ou adicione filmes a partir da Pesquisa.
                </Text>
              </View>
            )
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

      <SortOptionModal
        visible={isSortModalVisible}
        selected={sortOption}
        onSelect={setSortOption}
        onClose={() => setIsSortModalVisible(false)}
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
  controlsBox: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.sm,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 9,
  },
  sortButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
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
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
  clearChipButton: {
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  clearChipText: {
    fontSize: 13,
    fontWeight: '700',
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
