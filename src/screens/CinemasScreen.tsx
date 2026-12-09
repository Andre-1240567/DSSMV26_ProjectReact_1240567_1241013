import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MapView from 'react-native-maps';
import { FoursquareService } from '../api/foursquareService';
import { CinemaCard } from '../components/CinemaCard';
import { CinemaMap } from '../components/CinemaMap';
import { Spacing } from '../constants/theme';
import { useAppTheme, usePreferences } from '../contexts/PreferencesContext';
import { useLocation } from '../hooks/useLocation';
import { buildNativeMapsUrl, buildWebMapsUrl } from '../models/DirectionsLinks';
import { Cinema } from '../types';

type ViewMode = 'both' | 'map' | 'list';

const VIEW_MODES: { mode: ViewMode; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { mode: 'both', label: 'Ambos', icon: 'albums-outline' },
  { mode: 'map', label: 'Mapa', icon: 'map-outline' },
  { mode: 'list', label: 'Lista', icon: 'list-outline' },
];

const SELECTED_DELTA = 0.02;

/**
 * Opens the native maps app, falling back to Google Maps on the web (US5 AC06).
 * As with trailers, canOpenURL can be false in Expo Go even when a maps app exists;
 * the https fallback is then handed to the maps app by the OS.
 */
async function openDirections(cinema: Cinema): Promise<void> {
  const nativeUrl = buildNativeMapsUrl(cinema, Platform.OS);
  try {
    if (await Linking.canOpenURL(nativeUrl)) {
      await Linking.openURL(nativeUrl);
      return;
    }
  } catch {
    // Fall through to the web URL.
  }
  await Linking.openURL(buildWebMapsUrl(cinema));
}

/**
 * Nearby cinemas from GPS + Foursquare, on a map and in a synchronized list (US5).
 */
export function CinemasScreen() {
  const theme = useAppTheme();
  const { preferences } = usePreferences();
  const radiusKm = preferences.cinemaRadiusKm;
  const { coords, status: locationStatus, canAskAgain, refreshLocation } = useLocation();

  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('both');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const mapRef = useRef<MapView | null>(null);
  const listRef = useRef<FlatList<Cinema>>(null);

  useEffect(() => {
    if (!coords) return;
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    FoursquareService.searchNearbyCinemas(coords, radiusKm, controller.signal)
      .then((result) => {
        setCinemas(result);
        setSelectedId(null);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Não foi possível procurar cinemas.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [coords, radiusKm, retryToken]);

  // List tap: center the map on that cinema (AC05).
  const handleSelectFromList = useCallback((cinema: Cinema) => {
    setSelectedId(cinema.id);
    mapRef.current?.animateToRegion(
      {
        latitude: cinema.latitude,
        longitude: cinema.longitude,
        latitudeDelta: SELECTED_DELTA,
        longitudeDelta: SELECTED_DELTA,
      },
      400
    );
  }, []);

  // Pin tap: highlight and scroll to the matching card.
  const handleSelectFromMap = useCallback(
    (cinema: Cinema) => {
      setSelectedId(cinema.id);
      const index = cinemas.findIndex((item) => item.id === cinema.id);
      if (index >= 0) listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0 });
    },
    [cinemas]
  );

  const handleDirections = useCallback((cinema: Cinema) => {
    openDirections(cinema).catch(() =>
      Alert.alert('Erro', 'Não foi possível abrir as direções para este cinema.')
    );
  }, []);

  if (locationStatus === 'denied' || locationStatus === 'error') {
    const isDenied = locationStatus === 'denied';
    return (
      <SafeAreaView style={[styles.container, styles.centered, { backgroundColor: theme.background }]}>
        <Ionicons name={isDenied ? 'location-outline' : 'warning-outline'} size={56} color={theme.textMuted} />
        <Text style={[styles.stateTitle, { color: theme.textPrimary }]}>
          {isDenied ? 'Localização necessária' : 'Localização indisponível'}
        </Text>
        <Text style={[styles.stateText, { color: theme.textSecondary }]}>
          {isDenied
            ? 'Para encontrar cinemas perto de si, o CineTrack precisa de acesso à sua localização enquanto usa a app.'
            : 'Não foi possível obter a sua posição. Verifique se a localização (GPS) do dispositivo está ligada.'}
        </Text>
        <Pressable
          onPress={() => void refreshLocation()}
          style={[styles.outlineButton, { borderColor: theme.primary }]}
        >
          <Text style={[styles.outlineText, { color: theme.primary }]}>Tentar novamente</Text>
        </Pressable>
        {isDenied && !canAskAgain ? (
          <Pressable onPress={() => void Linking.openSettings()} style={styles.linkButton}>
            <Text style={[styles.linkText, { color: theme.textSecondary }]}>Abrir definições</Text>
          </Pressable>
        ) : null}
      </SafeAreaView>
    );
  }

  const renderListEmpty = () => {
    if (isLoading || !coords) {
      return (
        <View style={styles.listState}>
          <ActivityIndicator color={theme.primary} />
          <Text style={[styles.stateText, { color: theme.textSecondary }]}>
            {coords ? 'A procurar cinemas...' : 'A obter a sua localização...'}
          </Text>
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.listState}>
          <Text style={[styles.stateText, { color: theme.error }]}>{error}</Text>
          <Pressable
            onPress={() => setRetryToken((token) => token + 1)}
            style={[styles.outlineButton, { borderColor: theme.primary }]}
          >
            <Text style={[styles.outlineText, { color: theme.primary }]}>Tentar novamente</Text>
          </Pressable>
        </View>
      );
    }
    return (
      <View style={styles.listState}>
        <Text style={[styles.stateText, { color: theme.textSecondary }]}>
          Nenhum cinema encontrado num raio de {radiusKm} km. Pode aumentar o raio nas preferências do Perfil.
        </Text>
      </View>
    );
  };

  const showMap = viewMode !== 'list';
  const showList = viewMode !== 'map';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={[styles.brand, { color: theme.primary }]}>CINETRACK</Text>
            <Text style={[styles.title, { color: theme.textPrimary }]}>Cinemas Próximos</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {isLoading ? 'A procurar...' : `${cinemas.length} num raio de ${radiusKm} km`}
            </Text>
          </View>
          <Pressable
            onPress={() => void refreshLocation()}
            hitSlop={10}
            style={[styles.iconButton, { backgroundColor: theme.surfaceVariant }]}
            accessibilityLabel="Atualizar localização e cinemas"
          >
            <Ionicons name="refresh" size={20} color={theme.primary} />
          </Pressable>
        </View>

        <View style={[styles.segmented, { backgroundColor: theme.surfaceVariant }]}>
          {VIEW_MODES.map(({ mode, label, icon }) => {
            const selected = viewMode === mode;
            return (
              <Pressable
                key={mode}
                onPress={() => setViewMode(mode)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.segment, selected && { backgroundColor: theme.primary }]}
              >
                <Ionicons name={icon} size={15} color={selected ? theme.onPrimary : theme.textSecondary} />
                <Text style={[styles.segmentText, { color: selected ? theme.onPrimary : theme.textSecondary }]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {showMap ? (
        <View style={[styles.mapContainer, { borderColor: theme.border }, viewMode === 'map' && styles.mapFull]}>
          {coords ? (
            <CinemaMap
              mapRef={mapRef}
              center={coords}
              radiusKm={radiusKm}
              cinemas={cinemas}
              selectedId={selectedId}
              onSelect={handleSelectFromMap}
            />
          ) : (
            <View style={[styles.mapPlaceholder, { backgroundColor: theme.surfaceVariant }]}>
              <ActivityIndicator color={theme.primary} />
            </View>
          )}
        </View>
      ) : null}

      {showList ? (
        <FlatList
          ref={listRef}
          data={error ? [] : cinemas}
          keyExtractor={(cinema) => cinema.id}
          renderItem={({ item }) => (
            <CinemaCard
              cinema={item}
              selected={item.id === selectedId}
              onPress={handleSelectFromList}
              onDirections={handleDirections}
            />
          )}
          ListEmptyComponent={renderListEmpty}
          contentContainerStyle={styles.listContent}
          onScrollToIndexFailed={({ index }) =>
            listRef.current?.scrollToOffset({ offset: index * 90, animated: true })
          }
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    gap: 10,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: { flex: 1 },
  brand: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    marginTop: Spacing.md,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 8,
    paddingVertical: 8,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
  },
  mapContainer: {
    height: 260,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mapFull: {
    flex: 1,
    height: undefined,
    marginBottom: Spacing.lg,
  },
  mapPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xl,
  },
  listState: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: 10,
  },
  stateTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  stateText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  outlineButton: {
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  outlineText: {
    fontSize: 14,
    fontWeight: '700',
  },
  linkButton: {
    paddingVertical: Spacing.sm,
  },
  linkText: {
    fontSize: 13,
    textDecorationLine: 'underline',
  },
});
