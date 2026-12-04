import React, { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { DarkTheme, DefaultTheme, NavigationContainer, Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { ListsScreen } from '../screens/ListsScreen';
import { ListDetailsScreen } from '../screens/ListDetailsScreen';
import { MovieDetailsScreen } from '../screens/MovieDetailsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { PlaceholderScreen } from '../screens/PlaceholderScreen';
import { AuthStackParamList, MainTabParamList, RootStackParamList } from '../types';
import { useAppTheme, usePreferences } from '../contexts/PreferencesContext';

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

function CinemasPlaceholder() {
  return (
    <PlaceholderScreen
      title="Cinemas Próximos"
      subtitle="US5 — Geolocalização GPS e Foursquare Places API (em desenvolvimento)."
    />
  );
}

function MainTabs() {
  const theme = useAppTheme();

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
      <Tab.Screen name="SearchTab" component={SearchScreen} options={{ title: 'Pesquisar' }} />
      <Tab.Screen name="CinemasTab" component={CinemasPlaceholder} options={{ title: 'Cinemas' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Perfil' }} />
    </Tab.Navigator>
  );
}

function MainNavigator() {
  const theme = useAppTheme();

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
      <MainStack.Screen
        name="MovieDetails"
        component={MovieDetailsScreen}
        options={({ route }) => ({ title: route.params.title })}
      />
    </MainStack.Navigator>
  );
}

/**
 * Root Navigator switching reactively between AuthStack and MainStack based on AuthContext.
 */
export function RootNavigator() {
  const { user, isLoading } = useAuth();
  const { preferences } = usePreferences();
  const theme = useAppTheme();

  // Keeps React Navigation's own surfaces (screen backgrounds, headers) in sync with US8 theme.
  const navigationTheme = useMemo<Theme>(() => {
    const base = preferences.darkTheme ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.primary,
        background: theme.background,
        card: theme.surface,
        text: theme.textPrimary,
        border: theme.border,
        notification: theme.primary,
      },
    };
  }, [preferences.darkTheme, theme]);

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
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
