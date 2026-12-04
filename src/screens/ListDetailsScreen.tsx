import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Spacing } from '../constants/theme';
import { RootStackParamList } from '../types';
import { useAppTheme } from '../contexts/PreferencesContext';

type Props = NativeStackScreenProps<RootStackParamList, 'ListDetails'>;

/**
 * List Details Screen container (target screen for US2 navigation; US3/US9 CRUD & filters next).
 */
export function ListDetailsScreen({ route }: Props) {
  const { listId, listName } = route.params;
  const theme = useAppTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['bottom']}>
      <View style={styles.content}>
        <Text style={[styles.badge, { color: theme.primary }]}>COLEÇÃO SELECIONADA</Text>
        <Text style={[styles.title, { color: theme.textPrimary }]}>{listName}</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          A gestão de filmes, avaliações (US3) e filtros locais (US9) será ligada a esta coleção.
        </Text>
        <Text style={[styles.idText, { color: theme.textMuted }]}>ID: {listId}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  badge: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  idText: {
    fontSize: 11,
  },
});
