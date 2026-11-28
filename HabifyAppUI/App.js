import React, { useContext, useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AuthProvider, AuthContext } from './src/context/AuthContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';

import { LanguageProvider } from './src/context/LanguageContext';
import { registerForPushNotificationsAsync } from './src/services/NotificationService';
import { initPurchases } from './src/services/PurchasesService';

// --- IMPORTAR PANTALLAS ---
import DashboardScreen from './src/screens/DashboardScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import CreateHabitScreen from './src/screens/CreateHabitScreen';
import ShopScreen from './src/screens/ShopScreen';
import StatsScreen from './src/screens/StatsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import EditProfileScreen from './src/screens/EditProfileScreen';

import HabitDetailsScreen from './src/screens/HabitDetailsScreen';
import SplashAnimationScreen from './src/screens/SplashAnimationScreen';

import { Home, ShoppingBag, Plus, User, BarChart2 } from 'lucide-react-native';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const MainTabs = () => {
  const { theme } = useTheme();
  const colors = theme.colors;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 70,
          paddingBottom: 10,
          paddingTop: 10,
          elevation: 0,
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarShowLabel: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={DashboardScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Home color={color} size={size || 24} />
        }}
      />
      <Tab.Screen
        name="Stats"
        component={StatsScreen}
        options={{
          tabBarIcon: ({ color, size }) => <BarChart2 color={color} size={size || 24} />
        }}
      />

      <Tab.Screen
        name="Shop"
        component={ShopScreen}
        options={{
          tabBarIcon: ({ color, size }) => <ShoppingBag color={color} size={size || 24} />
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, size }) => <User color={color} size={size || 24} />
        }}
      />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  const { user, loading } = useContext(AuthContext);
  const { theme } = useTheme();

  useEffect(() => {
    registerForPushNotificationsAsync();
    if (user?.id) {
      initPurchases(user.id);
    } else {
      initPurchases();
    }
  }, [user]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user ? (
        <>
          {/* Al poner SplashAnimation como la primera pantalla de la pila autenticada:
             1. Si el usuario hace LOGIN, el estado 'user' cambia a true y esta pila se monta, mostrando SplashAnimation primero.
             2. Si el usuario ABRE LA APP y ya tiene sesión, esta pila se monta y muestra SplashAnimation primero.
             
             SplashAnimationScreen se encarga de redirigir a 'MainTabs' automáticamente.
          */}
          <Stack.Screen name="SplashAnimation" component={SplashAnimationScreen} />

          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen name="CreateHabit" component={CreateHabitScreen} options={{ presentation: 'modal', animationEnabled: true }} />
          <Stack.Screen name="HabitDetails" component={HabitDetailsScreen} options={{ animationEnabled: true }} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ animationEnabled: true }} />

        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <LanguageProvider>
          <NavigationContainer>
            <AppNavigator />
          </NavigationContainer>
        </LanguageProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}