import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { ListsScreen } from '../screens/ListsScreen';
import { ListDetailsScreen } from '../screens/ListDetailsScreen';
import { PlaceholderScreen } from '../screens/PlaceholderScreen';
import { AuthStackParamList, MainTabParamList, RootStackParamList } from '../types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

function SearchPlaceholder() {
  return (
    <PlaceholderScreen
      title="Pesquisar Filmes"
      subtitle="US4 — Integração TMDB e Provedores de Streaming (em desenvolvimento)."
    />
  );
}

function CinemasPlaceholder() {
  return (
    <PlaceholderScreen
      title="Cinemas Próximos"
      subtitle="US5 — Geolocalização GPS e Foursquare Places API (em desenvolvimento)."
    />
  );
}

function ProfilePlaceholder() {
  return (
    <PlaceholderScreen
      title="Perfil e Preferências"
      subtitle="US7 & US8 — Estatísticas da conta, preferências locais e logout."
    />
  );
}

function MainTabs() {
  const theme = Colors.dark;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
        },
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarIcon: ({ color, size }) => {
          const iconMap: Record<keyof MainTabParamList, keyof typeof Ionicons.glyphMap> = {
            ListsTab: 'film-outline',
            SearchTab: 'search-outline',
            CinemasTab: 'location-outline',
            ProfileTab: 'person-outline',
          };
          return <Ionicons name={iconMap[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="ListsTab" component={ListsScreen} options={{ title: 'Listas' }} />
      <Tab.Screen name="SearchTab" component={SearchPlaceholder} options={{ title: 'Pesquisar' }} />
      <Tab.Screen name="CinemasTab" component={CinemasPlaceholder} options={{ title: 'Cinemas' }} />
      <Tab.Screen name="ProfileTab" component={ProfilePlaceholder} options={{ title: 'Perfil' }} />
    </Tab.Navigator>
  );
}

function MainNavigator() {
  const theme = Colors.dark;

  return (
    <MainStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.surface },
        headerTintColor: theme.textPrimary,
        contentStyle: { backgroundColor: theme.background },
      }}
    >
      <MainStack.Screen
        name="MainTabs"
        component={MainTabs}
        options={{ headerShown: false }}
      />
      <MainStack.Screen
        name="ListDetails"
        component={ListDetailsScreen}
        options={({ route }) => ({ title: route.params.listName })}
      />
    </MainStack.Navigator>
  );
}

/**
 * Root Navigator switching reactively between AuthStack and MainStack based on AuthContext.
 */
export function RootNavigator() {
  const { user, isLoading } = useAuth();
  const theme = Colors.dark;

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
