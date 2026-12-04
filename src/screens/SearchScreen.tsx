import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { isAbortError, TmdbService } from '../api/tmdbService';
import { MovieCard } from '../components/MovieCard';
import { Spacing } from '../constants/theme';
import { useAppTheme } from '../contexts/PreferencesContext';
import { Movie, RootStackParamList } from '../types';

const DEBOUNCE_MS = 400;

type SearchStatus = 'idle' | 'loading' | 'success' | 'error';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Não foi possível pesquisar filmes.';
}

/** TMDB pages may repeat a movie; keep the first occurrence so FlatList keys stay unique. */
function appendUnique(current: Movie[], incoming: Movie[]): Movie[] {
  const seen = new Set(current.map((movie) => movie.id));
  return [...current, ...incoming.filter((movie) => !seen.has(movie.id))];
}

/**
 * TMDB movie search (US4 - View + Screen Controller).
 */
export function SearchScreen() {
  const theme = useAppTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [query, setQuery] = useState('');
  /** Debounced (or explicitly submitted) term that actually triggers a request. */
  const [activeQuery, setActiveQuery] = useState('');
  const [retryToken, setRetryToken] = useState(0);
  const [emptySubmit, setEmptySubmit] = useState(false);

  const [movies, setMovies] = useState<Movie[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Debounce typing (AC03).
  useEffect(() => {
    const timer = setTimeout(() => setActiveQuery(query.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  // First page for each new term; the previous in-flight request is cancelled.
  useEffect(() => {
    abortRef.current?.abort();

    if (activeQuery.length === 0) {
      setMovies([]);
      setTotalPages(0);
      setTotalResults(0);
      setStatus('idle');
      setError(null);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('loading');
    setError(null);
    setIsLoadingMore(false);

    TmdbService.searchMovies(activeQuery, 1, controller.signal)
      .then((result) => {
        setMovies(appendUnique([], result.movies));
        setPage(result.page);
        setTotalPages(result.totalPages);
        setTotalResults(result.totalResults);
        setStatus('success');
      })
      .catch((err) => {
        if (isAbortError(err)) return;
        setError(errorMessage(err));
        setStatus('error');
      });

    return () => controller.abort();
  }, [activeQuery, retryToken]);

  const loadMore = useCallback(() => {
    if (status !== 'success' || isLoadingMore || page >= totalPages) return;

    const controller = abortRef.current;
    setIsLoadingMore(true);
    TmdbService.searchMovies(activeQuery, page + 1, controller?.signal)
      .then((result) => {
        setMovies((current) => appendUnique(current, result.movies));
        setPage(result.page);
        setTotalPages(result.totalPages);
      })
      .catch((err) => {
        if (!isAbortError(err)) setError(errorMessage(err));
      })
      .finally(() => setIsLoadingMore(false));
  }, [activeQuery, isLoadingMore, page, status, totalPages]);

  const handleSubmit = () => {
    const trimmed = query.trim();
    setEmptySubmit(trimmed.length === 0);
    Keyboard.dismiss();
    if (trimmed === activeQuery && trimmed.length > 0) {
      setRetryToken((token) => token + 1);
    } else {
      setActiveQuery(trimmed);
    }
  };

  const handleClear = () => {
    setQuery('');
    setActiveQuery('');
    setEmptySubmit(false);
  };

  const openMovie = useCallback(
    (movie: Movie) => {
      navigation.navigate('MovieDetails', { movieId: movie.id, title: movie.title });
    },
    [navigation]
  );

  const renderEmpty = () => {
    if (status === 'loading') {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.stateText, { color: theme.textSecondary }]}>A pesquisar no TMDB...</Text>
        </View>
      );
    }

    if (status === 'error') {
      return (
        <View style={styles.centered}>
          <Ionicons name="cloud-offline-outline" size={48} color={theme.error} />
          <Text style={[styles.stateTitle, { color: theme.textPrimary }]}>Falha na pesquisa</Text>
          <Text style={[styles.stateText, { color: theme.textSecondary }]}>{error}</Text>
          <Pressable
            onPress={() => setRetryToken((token) => token + 1)}
            style={[styles.retryButton, { borderColor: theme.primary }]}
          >
            <Text style={[styles.retryText, { color: theme.primary }]}>Tentar novamente</Text>
          </Pressable>
        </View>
      );
    }

    if (status === 'success') {
      return (
        <View style={styles.centered}>
          <Ionicons name="search-outline" size={48} color={theme.textMuted} />
          <Text style={[styles.stateTitle, { color: theme.textPrimary }]}>Sem resultados</Text>
          <Text style={[styles.stateText, { color: theme.textSecondary }]}>
            Nenhum filme encontrado para "{activeQuery}".
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.centered}>
        <Ionicons name="film-outline" size={48} color={theme.textMuted} />
        <Text style={[styles.stateTitle, { color: theme.textPrimary }]}>
          {emptySubmit ? 'Introduza um título' : 'Descubra filmes'}
        </Text>
        <Text style={[styles.stateText, { color: theme.textSecondary }]}>
          {emptySubmit
            ? 'Escreva pelo menos uma palavra para pesquisar.'
            : 'Pesquise por título para ver detalhes e onde assistir.'}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.brand, { color: theme.primary }]}>CINETRACK</Text>
        <Text style={[styles.title, { color: theme.textPrimary }]}>Pesquisar Filmes</Text>

        <View style={[styles.searchBar, { backgroundColor: theme.surfaceVariant, borderColor: theme.border }]}>
          <Ionicons name="search" size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setEmptySubmit(false);
            }}
            onSubmitEditing={handleSubmit}
            placeholder="Título do filme..."
            placeholderTextColor={theme.textMuted}
            returnKeyType="search"
            autoCorrect={false}
            style={[styles.searchInput, { color: theme.textPrimary }]}
            accessibilityLabel="Pesquisar filmes por título"
          />
          {status === 'loading' && movies.length > 0 ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : null}
          {query.length > 0 ? (
            <Pressable onPress={handleClear} hitSlop={10} accessibilityLabel="Limpar pesquisa">
              <Ionicons name="close-circle" size={18} color={theme.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {status === 'success' && totalResults > 0 ? (
          <Text style={[styles.resultCount, { color: theme.textSecondary }]}>
            {totalResults} {totalResults === 1 ? 'resultado' : 'resultados'}
          </Text>
        ) : null}
      </View>

      <FlatList
        data={status === 'error' ? [] : movies}
        keyExtractor={(movie) => String(movie.id)}
        renderItem={({ item }) => <MovieCard movie={item} onPress={openMovie} />}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          isLoadingMore ? <ActivityIndicator style={styles.footer} color={theme.primary} /> : undefined
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.listContent}
        initialNumToRender={8}
        windowSize={7}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  brand: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 12,
  },
  resultCount: {
    fontSize: 12,
    marginTop: Spacing.sm,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    gap: 8,
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  stateText: {
    fontSize: 14,
    textAlign: 'center',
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
  footer: {
    paddingVertical: Spacing.md,
  },
});
