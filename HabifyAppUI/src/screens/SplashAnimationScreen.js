import React, { useEffect, useRef } from 'react';
import { View, Image, StyleSheet, Animated, Dimensions, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function SplashAnimationScreen() {
  const navigation = useNavigation();
  const { isDark } = useTheme();

  // Animated Values
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    // 1. Logo Breathing & Pulse Logic
    const breathingAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.9,
          duration: 1500,
          useNativeDriver: true,
        })
      ])
    );

    // 2. Entrance Sequence
    Animated.parallel([
      // Start Breathing
      breathingAnimation,
      // Fade In Logo
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      // Text Entrance (Delayed)
      Animated.sequence([
        Animated.delay(500),
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.spring(textTranslateY, {
            toValue: 0,
            friction: 6,
            tension: 40,
            useNativeDriver: true,
          })
        ])
      ])
    ]).start();

    // 3. Navigation
    const timer = setTimeout(() => {
      navigation.replace('MainTabs');
    }, 3500); // 3.5s total duration

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={isDark ? ['#030712', '#111827'] : ['#F0F9FF', '#FFFFFF']}
        style={styles.background}
      />

      <Animated.View style={[
        styles.logoContainer,
        {
          transform: [{ scale: scaleAnim }],
          opacity: fadeAnim
        }
      ]}>
        <Image
          source={require('../../assets/rhabbit_logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>

      <Animated.View style={{ opacity: textOpacity, transform: [{ translateY: textTranslateY }] }}>
        <Text style={[styles.appName, { color: isDark ? '#FFF' : '#1F2937' }]}>RHABBIT</Text>
        <Text style={[styles.appSlogan, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>Build Better Habits</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  logoContainer: {
    width: width * 0.5,
    height: width * 0.5,
    marginBottom: 40,
    shadowColor: "#6366F1",
    shadowOffset: {
      width: 0,
      height: 20,
    },
    shadowOpacity: 0.25,
    shadowRadius: 25,
    elevation: 8,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  appName: {
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: 4,
    textAlign: 'center',
  },
  appSlogan: {
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 8,
    textTransform: 'uppercase'
  }
});