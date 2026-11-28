import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet } from 'react-native';

export default function XPFloatingText({ visible, value, onAnimationEnd }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let animation = null;

    if (visible) {
      // Reiniciar valores inmediatamente
      fadeAnim.setValue(1);
      translateAnim.setValue(0);

      // Crear la animación
      animation = Animated.parallel([
        Animated.timing(translateAnim, {
          toValue: -50,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]);

      // Iniciar
      animation.start(({ finished }) => {
        // Solo llamar al callback si la animación terminó naturalmente
        // y no fue interrumpida por un desmontaje
        if (finished && onAnimationEnd) {
            onAnimationEnd();
        }
      });
    }

    // CLEANUP CRÍTICO: Detener la animación si el componente se desmonta.
    // Esto previene el error "Animated node with tag ... does not exist"
    return () => {
        if (animation) {
            animation.stop();
        }
    };
  }, [visible]); // Ejecutar cuando cambia la visibilidad

  if (!visible) return null;

  return (
    // collapsable={false} ayuda en Android a que la vista no sea optimizada agresivamente
    <Animated.View 
        collapsable={false}
        style={[styles.container, { opacity: fadeAnim, transform: [{ translateY: translateAnim }] }]}
    >
      <Text style={styles.text}>+{value} XP</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute', top: '40%', left: 0, right: 0, alignItems: 'center', zIndex: 999, pointerEvents: 'none',
  },
  text: {
    fontSize: 32, fontWeight: '900', color: '#FBBF24', textShadowColor: 'rgba(0, 0, 0, 0.5)', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 3,
  },
});