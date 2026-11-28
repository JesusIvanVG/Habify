import React, { createContext, useState, useContext, useEffect } from 'react';
import { StatusBar } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const ThemeContext = createContext();

export const lightTheme = {
  dark: false,
  colors: {
    background: '#F3F4F6',
    card: '#FFFFFF',
    text: '#111827',
    textSecondary: '#6B7280',
    primary: '#6366F1',
    secondary: '#A855F7',
    accent: '#F59E0B',
    success: '#10B981',
    border: '#E5E7EB',
    input: '#F9FAFB',
    tabBar: '#FFFFFF',
  }
};

export const darkTheme = {
  dark: true,
  colors: {
    background: '#030712',
    card: '#1F2937',
    text: '#F9FAFB',
    textSecondary: '#9CA3AF',
    primary: '#818CF8',
    secondary: '#C084FC',
    accent: '#FBBF24',
    success: '#34D399',
    border: '#374151',
    input: '#111827',
    tabBar: '#0f172a',
  }
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(lightTheme);

  // Cargar tema guardado al iniciar
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('theme');
        if (savedTheme === 'dark') {
          setTheme(darkTheme);
        }
      } catch (e) {
        console.log("Error cargando tema:", e);
      }
    };
    loadTheme();
  }, []);

  const toggleTheme = async () => {
    if (theme.dark) {
      setTheme(lightTheme);
      await AsyncStorage.setItem('theme', 'light');
    } else {
      setTheme(darkTheme);
      await AsyncStorage.setItem('theme', 'dark');
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isDark: theme.dark }}>
      <StatusBar 
        barStyle={theme.dark ? "light-content" : "dark-content"} 
        backgroundColor={theme.colors.background} 
      />
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);