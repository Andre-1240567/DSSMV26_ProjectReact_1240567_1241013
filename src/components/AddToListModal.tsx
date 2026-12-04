import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FirestoreService } from '../api/firestoreService';
import { TmdbService } from '../api/tmdbService';
import { Spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { useAppTheme } from '../contexts/PreferencesContext';
import { InvalidDataError, InvalidRatingError } from '../models/errors';
import { createRatingEntity, createSavedMovieEntity } from '../models/SavedMovieModel';
import { TmdbMapper } from '../models/TmdbMapper';
import { Movie, MovieList, WatchStatus } from '../types';
import { PrimaryButton } from './PrimaryButton';
import { StarRatingInput } from './StarRatingInput';
import { WatchStatusSelector } from './WatchStatusSelector';

interface AddToListModalProps {
  visible: boolean;
  movie: Movie;
  onClose: () => void;
  onSaved: (listName: string, rated: boolean) => void;
}

/**
 * Modal allowing users to add a TMDB Movie to any Firestore list with optional immediate Rating (US3).
 */
export function AddToListModal({ visible, movie, onClose, onSaved }: AddToListModalProps) {
  const { user } = useAuth();
  const theme = useAppTheme();

  const [lists, setLists] = useState<MovieList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [status, setStatus] = useState<WatchStatus>(WatchStatus.PLAN_TO_WATCH);
  const [includeRating, setIncludeRating] = useState(false);
  const [ratingScore, setRatingScore] = useState(4.0);
  const [ratingComment, setRatingComment] = useState('');
  const [isLoadingLists, setIsLoadingLists] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !user?.userId) return;

    setIsLoadingLists(true);
    setError(null);

    const unsubscribe = FirestoreService.subscribeToUserLists(
      user.userId,
      (fetched) => {
        setLists(fetched);
        setSelectedListId((prev) =>
          prev && fetched.some((l) => l.listId === prev) ? prev : fetched[0]?.listId ?? null
        );
        setIsLoadingLists(false);
      },
      (errMsg) => {
        setError(errMsg);
        setIsLoadingLists(false);
      }
    );

    return unsubscribe;
  }, [visible, user?.userId]);

  const resetRatingState = () => {
    setIncludeRating(false);
    setRatingScore(4.0);
    setRatingComment('');
    setError(null);
  };

  const handleClose = () => {
    if (isSaving) return;
    resetRatingState();
    onClose();
  };

  const handleSave = async () => {
    if (!user?.userId || !selectedListId) {
      setError('Selecione uma lista de destino.');
      return;
    }

    const chosenList = lists.find((l) => l.listId === selectedListId);
    setError(null);
    setIsSaving(true);

    try {
      const rating = includeRating
        ? createRatingEntity(ratingScore, ratingComment)
        : undefined;

      const savedMovie = createSavedMovieEntity({
        tmdbId: movie.id,
        title: movie.title,
        posterPath: movie.posterPath,
        releaseYear: TmdbMapper.releaseYear(movie.releaseDate) ?? 0,
        overview: movie.overview,
        status,
        rating,
      });

      await FirestoreService.addMovieToList(user.userId, selectedListId, savedMovie);

      if (rating && movie.id > 0) {
        try {
          await TmdbService.submitGuestRating(movie.id, rating.score);
        } catch {
          // Non-fatal if TMDB sync fails while offline
        }
      }

      onSaved(chosenList?.name ?? 'lista', Boolean(rating));
      resetRatingState();
      onClose();
    } catch (err) {
      if (
        err instanceof InvalidDataError ||
        err instanceof InvalidRatingError ||
        err instanceof Error
      ) {
        setError(err.message);
      } else {
        setError('Não foi possível guardar o filme.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <View style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={[styles.title, { color: theme.textPrimary }]}>Adicionar à Lista</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]} numberOfLines={1}>
              {movie.title}
            </Text>

            {error ? (
              <Text style={[styles.errorText, { color: theme.error }]}>{error}</Text>
            ) : null}

            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              Escolha a coleção
            </Text>

            {isLoadingLists ? (
              <ActivityIndicator color={theme.primary} style={styles.loader} />
            ) : lists.length === 0 ? (
              <View style={[styles.emptyBox, { backgroundColor: theme.surfaceVariant }]}>
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  Ainda não tem nenhuma lista criada. Crie uma primeiro no separador Listas.
                </Text>
              </View>
            ) : (
              <View style={styles.listBox}>
                {lists.map((item) => {
                  const isSelected = item.listId === selectedListId;
                  return (
                    <Pressable
                      key={item.listId}
                      onPress={() => setSelectedListId(item.listId)}
                      disabled={isSaving}
                      style={[
                        styles.listOption,
                        {
                          backgroundColor: isSelected ? theme.surfaceVariant : 'transparent',
                          borderColor: isSelected ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                        size={18}
                        color={isSelected ? theme.primary : theme.textMuted}
                      />
                      <Text
                        style={[styles.listOptionText, { color: theme.textPrimary }]}
                        numberOfLines={1}
                      >
                        {item.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <WatchStatusSelector selected={status} onSelect={setStatus} disabled={isSaving} />

            <View style={[styles.ratingToggleRow, { borderColor: theme.border }]}>
              <Text style={[styles.ratingToggleLabel, { color: theme.textPrimary }]}>
                Avaliar já (opcional)
              </Text>
              <Switch
                value={includeRating}
                onValueChange={setIncludeRating}
                disabled={isSaving}
                trackColor={{ false: theme.border, true: theme.primary }}
                thumbColor={theme.onPrimary}
              />
            </View>

            {includeRating ? (
              <StarRatingInput
                score={ratingScore}
                comment={ratingComment}
                onChangeScore={setRatingScore}
                onChangeComment={setRatingComment}
                disabled={isSaving}
              />
            ) : null}

            <View style={styles.actions}>
              <Pressable
                onPress={handleClose}
                disabled={isSaving}
                style={[styles.cancelButton, { borderColor: theme.border }]}
              >
                <Text style={[styles.cancelText, { color: theme.textSecondary }]}>Cancelar</Text>
              </Pressable>

              <View style={styles.confirmWrapper}>
                <PrimaryButton
                  title="Guardar"
                  onPress={handleSave}
                  loading={isSaving}
                  disabled={lists.length === 0 || !selectedListId}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  dialog: {
    maxHeight: '88%',
    borderRadius: 16,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  errorText: {
    fontSize: 13,
    marginBottom: Spacing.sm,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  loader: {
    marginVertical: Spacing.md,
  },
  emptyBox: {
    padding: Spacing.md,
    borderRadius: 10,
    marginBottom: Spacing.md,
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  listBox: {
    marginBottom: Spacing.md,
  },
  listOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  listOptionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  ratingToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  ratingToggleLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: Spacing.xs,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
  },
  confirmWrapper: {
    flex: 1,
  },
});
