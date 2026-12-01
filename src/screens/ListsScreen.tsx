import React from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/PrimaryButton';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';

/**
 * Authenticated Home Screen (US2 base container — shows active session for US1 verification).
 */
export function ListsScreen() {
  const { user, signOut } = useAuth();
  const theme = Colors.dark;

  const handleLogout = () => {
    Alert.alert('Terminar Sessão', 'Deseja sair da sua conta CineTrack?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => {
          void signOut();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.content}>
        <Text style={[styles.badge, { color: theme.primary }]}>SESSÃO ATIVA</Text>
        <Text style={[styles.title, { color: theme.textPrimary }]}>As Minhas Listas</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Bem-vindo, {user?.name || user?.email}
        </Text>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Email autenticado</Text>
          <Text style={[styles.infoValue, { color: theme.textPrimary }]}>{user?.email}</Text>

          <Text style={[styles.infoLabel, { color: theme.textSecondary, marginTop: 12 }]}>
            UID Firebase
          </Text>
          <Text style={[styles.uidValue, { color: theme.textMuted }]}>{user?.userId}</Text>
        </View>

        <View style={styles.actions}>
          <PrimaryButton title="Terminar Sessão" onPress={handleLogout} variant="secondary" />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  badge: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    marginBottom: Spacing.lg,
  },
  card: {
    padding: Spacing.lg,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  uidValue: {
    fontSize: 12,
    marginTop: 4,
  },
  actions: {
    marginTop: Spacing.sm,
  },
});
