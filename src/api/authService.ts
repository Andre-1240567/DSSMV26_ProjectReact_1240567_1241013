import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { DomainValidator } from '../models/DomainValidator';
import { User } from '../types';
import { auth, db } from './firebaseConfig';

function mapFirebaseError(error: unknown): Error {
  const code = (error as { code?: string })?.code ?? '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new Error('Email ou palavra-passe incorretos.');
    case 'auth/email-already-in-use':
      return new Error('Este endereço de email já se encontra registado.');
    case 'auth/weak-password':
      return new Error('A palavra-passe é demasiado fraca (mínimo 6 carateres).');
    case 'auth/invalid-email':
      return new Error('Formato de email inválido.');
    case 'auth/network-request-failed':
      return new Error('Sem ligação à Internet. Verifique a sua rede e tente novamente.');
    case 'auth/too-many-requests':
      return new Error('Demasiadas tentativas seguidas. Aguarde alguns instantes.');
    default:
      if (error instanceof Error) {
        return error;
      }
      return new Error('Ocorreu um erro inesperado na autenticação.');
  }
}

function mapFirebaseUser(firebaseUser: FirebaseUser, fallbackName?: string): User {
  const createdAt = firebaseUser.metadata.creationTime
    ? new Date(firebaseUser.metadata.creationTime).toISOString()
    : new Date().toISOString();

  return {
    userId: firebaseUser.uid,
    name: firebaseUser.displayName ?? fallbackName ?? firebaseUser.email?.split('@')[0] ?? 'Utilizador',
    email: firebaseUser.email ?? '',
    registrationDate: createdAt,
  };
}

/**
 * Firebase Authentication & User Profile Service (US1).
 */
export const AuthService = {
  subscribeToAuthChanges(callback: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        callback(null);
        return;
      }

      let resolvedName = firebaseUser.displayName ?? undefined;
      if (!resolvedName) {
        try {
          const userSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userSnap.exists()) {
            const data = userSnap.data() as { name?: string };
            resolvedName = data.name;
          }
        } catch {
          // Offline or missing profile doc should never block sign-in
        }
      }

      callback(mapFirebaseUser(firebaseUser, resolvedName));
    });
  },

  async login(email: string, password: string): Promise<User> {
    const valid = DomainValidator.validateLoginInput(email, password);
    try {
      const credential = await signInWithEmailAndPassword(auth, valid.email, valid.password);
      return mapFirebaseUser(credential.user);
    } catch (error) {
      throw mapFirebaseError(error);
    }
  },

  async register(
    name: string,
    email: string,
    password: string,
    confirmPassword: string
  ): Promise<User> {
    const valid = DomainValidator.validateRegistrationInput(name, email, password, confirmPassword);
    try {
      const credential = await createUserWithEmailAndPassword(auth, valid.email, valid.password);
      await updateProfile(credential.user, { displayName: valid.name });

      const userProfile: User = {
        userId: credential.user.uid,
        name: valid.name,
        email: valid.email,
        registrationDate: new Date().toISOString(),
      };

      await setDoc(doc(db, 'users', credential.user.uid), {
        userId: userProfile.userId,
        name: userProfile.name,
        email: userProfile.email,
        createdAt: userProfile.registrationDate,
      });

      return userProfile;
    } catch (error) {
      throw mapFirebaseError(error);
    }
  },

  async logout(): Promise<void> {
    await signOut(auth);
  },
};
