import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FormInput } from '../components/FormInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { Spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { InvalidDataError } from '../models/errors';
import { AuthStackParamList } from '../types';
import { useAppTheme } from '../contexts/PreferencesContext';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

/**
 * Login Screen (US1 - View + Screen Controller).
 */
export function LoginScreen({ navigation }: Props) {
  const { signIn } = useAuth();
  const theme = useAppTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async () => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await signIn(email, password);
    } catch (error) {
      if (error instanceof InvalidDataError || error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Não foi possível iniciar sessão. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={[styles.brand, { color: theme.primary }]}>CINETRACK</Text>
            <Text style={[styles.title, { color: theme.textPrimary }]}>Bem-vindo de volta</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Inicie sessão para aceder às suas listas e avaliações de filmes.
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {errorMessage ? (
              <View style={[styles.errorBanner, { borderColor: theme.error }]}>
                <Text style={[styles.errorBannerText, { color: theme.error }]}>{errorMessage}</Text>
              </View>
            ) : null}

            <FormInput
              label="Email"
              placeholder="exemplo@isep.ipp.pt"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isSubmitting}
            />

            <FormInput
              label="Palavra-passe"
              placeholder="Mínimo 6 carateres"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              editable={!isSubmitting}
            />

            <PrimaryButton title="Entrar" onPress={handleLogin} loading={isSubmitting} />
          </View>

          <Pressable
            onPress={() => navigation.navigate('Register')}
            disabled={isSubmitting}
            style={styles.footerLink}
          >
            <Text style={[styles.footerText, { color: theme.textSecondary }]}>
              Ainda não tem conta?{' '}
              <Text style={{ color: theme.primary, fontWeight: '700' }}>Criar Nova Conta</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  brand: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    padding: Spacing.lg,
    borderRadius: 16,
    borderWidth: 1,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: Spacing.md,
    backgroundColor: 'rgba(207, 102, 121, 0.12)',
  },
  errorBannerText: {
    fontSize: 13,
    fontWeight: '500',
  },
  footerLink: {
    marginTop: Spacing.lg,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
  },
});
