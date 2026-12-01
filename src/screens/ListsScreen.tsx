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
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { FirestoreService } from '../api/firestoreService';
import { CreateListModal } from '../components/CreateListModal';
import { ListCard } from '../components/ListCard';
import { Colors, Spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { MovieList, RootStackParamList } from '../types';

/**
 * Authenticated Movie Lists Dashboard (US2 - View + Screen Controller).
 */
export function ListsScreen() {
  const { user, signOut } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const theme = Colors.dark;

  const [lists, setLists] = useState<MovieList[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);

  useEffect(() => {
    if (!user?.userId) {
      setLists([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const unsubscribe = FirestoreService.subscribeToUserLists(
      user.userId,
      (fetchedLists) => {
        setLists(fetchedLists);
        setIsLoading(false);
      },
      (errMsg) => {
        setErrorMessage(errMsg);
        setIsLoading(false);
      }
    );

    return unsubscribe;
  }, [user?.userId]);

  const handleCreateList = async (name: string) => {
    if (!user?.userId) {
      throw new Error('Sessão inválida. Inicie sessão novamente.');
    }
    await FirestoreService.createList(user.userId, name);
  };

  const handleDeleteList = (list: MovieList) => {
    if (!user?.userId) return;

    Alert.alert(
      'Eliminar Lista',
      `Tem a certeza de que deseja eliminar a lista "${list.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await FirestoreService.deleteList(user.userId, list.listId);
            } catch (err) {
              const msg = err instanceof Error ? err.message : 'Erro ao eliminar lista.';
              Alert.alert('Erro', msg);
            }
          },
        },
      ]
    );
  };

  const handleOpenList = (list: MovieList) => {
    navigation.navigate('ListDetails', {
      listId: list.listId,
      listName: list.name,
    });
  };

  const handleQuickLogout = () => {
    Alert.alert('Terminar Sessão', 'Deseja sair da sua conta CineTrack?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.brand, { color: theme.primary }]}>CINETRACK</Text>
          <Text style={[styles.title, { color: theme.textPrimary }]}>As Minhas Listas</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Olá, {user?.name || user?.email}
          </Text>
        </View>

        <Pressable
          onPress={handleQuickLogout}
          style={[styles.logoutChip, { backgroundColor: theme.surfaceVariant, borderColor: theme.border }]}
          accessibilityLabel="Terminar sessão"
        >
          <Ionicons name="log-out-outline" size={18} color={theme.textSecondary} />
        </Pressable>
      </View>

      {errorMessage ? (
        <View style={[styles.errorBanner, { borderColor: theme.error }]}>
          <Text style={[styles.errorText, { color: theme.error }]}>{errorMessage}</Text>
        </View>
      ) : null}

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            A sincronizar coleções...
          </Text>
        </View>
      ) : (
        <FlatList
          data={lists}
          keyExtractor={(item) => item.listId}
          contentContainerStyle={lists.length === 0 ? styles.emptyListContent : styles.listContent}
          renderItem={({ item }) => (
            <ListCard list={item} onPress={handleOpenList} onDelete={handleDeleteList} />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="film-outline" size={52} color={theme.textMuted} />
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                Ainda não tem listas criadas
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                Toque no botão + abaixo para criar a sua primeira coleção de filmes.
              </Text>
            </View>
          }
        />
      )}

      <Pressable
        onPress={() => setIsCreateModalVisible(true)}
        style={({ pressed }) => [
          styles.fab,
          { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 },
        ]}
        accessibilityLabel="Criar nova lista"
      >
        <Ionicons name="add" size={28} color={theme.textPrimary} />
      </Pressable>

      <CreateListModal
        visible={isCreateModalVisible}
        onClose={() => setIsCreateModalVisible(false)}
        onCreate={handleCreateList}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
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
  logoutChip: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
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
    paddingHorizontal: Spacing.lg,
    paddingBottom: 96,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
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
