import React, { useEffect, useRef } from 'react';
import { View, Text, Modal, StyleSheet, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { Trophy, Star } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getRankTitle } from '../utils/GamificationUtils';

const { width } = Dimensions.get('window');

export default function LevelUpModal({ visible, newLevel, onClose }) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 40,
        useNativeDriver: true,
      }).start();

      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 10000,
          useNativeDriver: true,
        })
      ).start();
    } else {
      scaleAnim.setValue(0);
      rotateAnim.setValue(0);
    }
  }, [visible]);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.overlay}>
        <Animated.View style={[styles.rotatingBg, { transform: [{ rotate: spin }] }]}>
           <LinearGradient colors={['transparent', 'rgba(255,255,255,0.1)', 'transparent']} style={{flex:1}} />
        </Animated.View>

        <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
          <LinearGradient colors={['#4F46E5', '#7C3AED']} style={styles.gradientCard}>
            <View style={styles.iconContainer}>
              <Trophy size={64} color="#FBBF24" fill="#FBBF24" />
              <View style={styles.starLeft}><Star size={24} color="#FFF" fill="#FFF" /></View>
              <View style={styles.starRight}><Star size={24} color="#FFF" fill="#FFF" /></View>
            </View>

            <Text style={styles.title}>¡SUBISTE DE NIVEL!</Text>
            
            <View style={styles.levelBadge}>
                <Text style={styles.levelText}>{newLevel}</Text>
            </View>

            <Text style={styles.rankLabel}>Nuevo Rango:</Text>
            <Text style={styles.rankTitle}>{getRankTitle(newLevel)}</Text>

            <Text style={styles.rewardsText}>
                Recompensas: {'\n'} 💎 +50 Monedas {'\n'} ❄️ Desbloqueo de cosméticos
            </Text>

            <TouchableOpacity style={styles.button} onPress={onClose}>
              <Text style={styles.buttonText}>¡GENIAL!</Text>
            </TouchableOpacity>

          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  rotatingBg: { position: 'absolute', width: width * 2, height: width * 2, opacity: 0.5 },
  card: { width: width * 0.85, borderRadius: 24, overflow: 'hidden', elevation: 20 },
  gradientCard: { padding: 30, alignItems: 'center' },
  iconContainer: { marginBottom: 20, marginTop: 10 },
  starLeft: { position: 'absolute', left: -30, top: 10, transform: [{ rotate: '-20deg' }] },
  starRight: { position: 'absolute', right: -30, top: 10, transform: [{ rotate: '20deg' }] },
  title: { fontSize: 28, fontWeight: '900', color: '#FFF', textAlign: 'center', marginBottom: 20, letterSpacing: 1 },
  levelBadge: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', marginBottom: 16, borderWidth: 4, borderColor: '#FBBF24' },
  levelText: { fontSize: 40, fontWeight: 'bold', color: '#4F46E5' },
  rankLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14, textTransform: 'uppercase' },
  rankTitle: { color: '#FBBF24', fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  rewardsText: { color: '#FFF', textAlign: 'center', marginBottom: 30, lineHeight: 24, fontSize: 16 },
  button: { backgroundColor: '#FBBF24', paddingHorizontal: 40, paddingVertical: 15, borderRadius: 30, elevation: 5 },
  buttonText: { color: '#4338CA', fontWeight: 'bold', fontSize: 16, letterSpacing: 1 },
});