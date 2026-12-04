import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { FirestoreService } from '../api/firestoreService';
import { PreferencesModal } from '../components/PreferencesModal';
import { PrimaryButton } from '../components/PrimaryButton';
import { StatCard } from '../components/StatCard';
import { Spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { UserMovieStats, UserMovieStatsSummary } from '../models/UserMovieStats';
import { STREAMING_PROVIDER_OPTIONS } from '../constants/preferences';
import { useAppTheme, usePreferences } from '../contexts/PreferencesContext';
import { UserPreferencesModel } from '../models/UserPreferencesModel';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatRegistrationDate(isoDate?: string): string {
  if (!isoDate) return 'Indisponível';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Indisponível';
  return date.toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

const SENSITIVITY_LABELS = { HIGH: 'Alta', NORMAL: 'Normal', LOW: 'Baixa' } as const;

function formatProviders(ids: string[]): string {
  if (ids.length === 0) return 'Nenhuma';
  return ids
    .map((id) => STREAMING_PROVIDER_OPTIONS.find((option) => option.id === id)?.name ?? `#${id}`)
    .join(', ');
}

/**
 * User Profile & Logout Screen (US7 - View + Screen Controller).
 */
export function ProfileScreen() {
  const { user, signOut } = useAuth();
  const theme = useAppTheme();
  const { preferences } = usePreferences();
  const [isPreferencesVisible, setIsPreferencesVisible] = useState(false);

  const [listsCount, setListsCount] = useState(0);
  const [stats, setStats] = useState<UserMovieStatsSummary>(() => UserMovieStats.calculate([]));
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const loadProfileStats = useCallback(
    async (refresh = false) => {
      if (!user?.userId) return;

      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const data = await FirestoreService.getUserStatsData(user.userId);
        setListsCount(data.listsCount);
        setStats(UserMovieStats.calculate(data.savedMovies));
      } catch {
        // Keep last valid metrics if offline
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [user?.userId]
  );

  useFocusEffect(
    useCallback(() => {
      void loadProfileStats(false);
    }, [loadProfileStats])
  );

  const handleLogout = () => {
    Alert.alert(
      'Terminar Sessão',
      'Tem a certeza de que deseja sair da sua conta CineTrack?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            setIsSigningOut(true);
            try {
              await signOut();
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Não foi possível terminar sessão.';
              Alert.alert('Erro', msg);
              setIsSigningOut(false);
            }
          },
        },
      ]
    );
  };

  const displayName = user?.name || user?.email || 'Utilizador';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadProfileStats(true)}
            tintColor={theme.primary}
          />
        }
      >
        <Text style={[styles.brand, { color: theme.primary }]}>CINETRACK</Text>
        <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>Perfil e Conta</Text>

        <View style={[styles.profileCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
            <Text style={[styles.avatarText, { color: theme.onPrimary }]}>
              {getInitials(displayName)}
            </Text>
          </View>

          <Text style={[styles.userName, { color: theme.textPrimary }]}>{displayName}</Text>
          <Text style={[styles.userEmail, { color: theme.textSecondary }]}>{user?.email}</Text>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>Membro desde</Text>
            <Text style={[styles.metaValue, { color: theme.textPrimary }]}>
              {formatRegistrationDate(user?.registrationDate)}
            </Text>
          </View>

          <View style={[styles.metaRow, { marginTop: 8 }]}>
            <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>Firebase UID</Text>
            <Text style={[styles.uidValue, { color: theme.textMuted }]} numberOfLines={1}>
              {user?.userId}
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Estatísticas</Text>
          {isLoading ? <ActivityIndicator size="small" color={theme.primary} /> : null}
        </View>

        <View style={styles.statsGrid}>
          <StatCard icon="albums-outline" label="Listas criadas" value={listsCount} />
          <StatCard
            icon="film-outline"
            label="Filmes únicos"
            value={stats.uniqueMoviesCount}
            accentColor={theme.success}
          />
          <StatCard
            icon="checkmark-circle-outline"
            label="Vistos"
            value={stats.watchedCount}
            accentColor={theme.success}
          />
          <StatCard
            icon="bookmark-outline"
            label="Por ver"
            value={stats.planToWatchCount}
            accentColor={theme.secondary}
          />
          <StatCard
            icon="heart-outline"
            label="Favoritos"
            value={stats.favoritesCount}
            accentColor={theme.primary}
          />
          <StatCard
            icon="star-outline"
            label="Nota média"
            value={stats.formattedAverageRating}
            accentColor={theme.secondary}
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Preferências</Text>
        </View>

        <View style={[styles.preferencesCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {[
            ['Tema', preferences.darkTheme ? 'Escuro' : 'Claro'],
            ['Região de streaming', preferences.defaultRegion],
            ['Plataformas', formatProviders(preferences.streamingProviders)],
            ['Nota mínima', preferences.minRating.toFixed(1)],
            ['Ano mínimo', preferences.minReleaseYear === 0 ? 'Todos' : String(preferences.minReleaseYear)],
            [
              'Sensibilidade ao agitar',
              SENSITIVITY_LABELS[UserPreferencesModel.sensitivityFromThreshold(preferences.shakeThreshold)],
            ],
            ['Raio de cinemas', `${preferences.cinemaRadiusKm} km`],
          ].map(([label, value]) => (
            <View key={label} style={styles.preferenceRow}>
              <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>{label}</Text>
              <Text style={[styles.preferenceValue, { color: theme.textPrimary }]} numberOfLines={2}>
                {value}
              </Text>
            </View>
          ))}

          <PrimaryButton
            title="Editar Preferências"
            variant="secondary"
            onPress={() => setIsPreferencesVisible(true)}
          />
        </View>

        <View style={styles.logoutSection}>
          <PrimaryButton
            title="Terminar Sessão"
            onPress={handleLogout}
            loading={isSigningOut}
          />
        </View>
      </ScrollView>

      <PreferencesModal
        visible={isPreferencesVisible}
        onClose={() => setIsPreferencesVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  brand: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginBottom: 4,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: Spacing.lg,
  },
  profileCard: {
    padding: Spacing.lg,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '800',
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
  },
  divider: {
    height: 1,
    width: '100%',
    marginVertical: Spacing.md,
  },
  metaRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  metaLabel: {
    fontSize: 13,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  uidValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 11,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: Spacing.xl,
  },
  preferencesCard: {
    padding: Spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    marginBottom: Spacing.xl,
  },
  preferenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  preferenceValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '600',
  },
  logoutSection: {
    marginTop: Spacing.xs,
  },
});
