import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Modal, StyleSheet, TouchableOpacity, Vibration, AppState } from 'react-native';
import { X, Play, Pause, CheckCircle2, RotateCcw, Save } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function HabitTimerModal({ visible, habit, onClose, onComplete }) {
  const { theme } = useTheme();
  const colors = theme.colors;

  // Tiempo total objetivo (en segundos)
  const targetSeconds = habit?.targetValue ? Math.round(habit.targetValue * 60) : 60;
  
  const [timeLeft, setTimeLeft] = useState(targetSeconds);
  const [isActive, setIsActive] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  
  const intervalRef = useRef(null);
  const appState = useRef(AppState.currentState);

  // CLAVE ÚNICA DE GUARDADO PARA ESTE HÁBITO
  const STORAGE_KEY = `@timer_state_${habit?.id}`;

  // 1. CARGAR ESTADO GUARDADO AL ABRIR
  useEffect(() => {
    if (visible && habit) {
      loadTimerState();
    } else {
        // Al cerrar, limpiamos intervalos pero NO el storage (se guarda en unmount/pause)
        clearInterval(intervalRef.current);
        setIsActive(false);
    }
  }, [visible, habit]);

  const loadTimerState = async () => {
    try {
      const savedState = await AsyncStorage.getItem(STORAGE_KEY);
      if (savedState) {
        const { savedTimeLeft, savedTimestamp, wasActive } = JSON.parse(savedState);
        
        // Si estaba activo cuando se cerró/salió, calculamos el tiempo transcurrido?
        // El usuario pidió: "Si lo pongo pausa y me salgo igual que quede donde lo deje"
        // y "Si ya va a la mitad y sin querer me salgo quiero que se quede guardado".
        // Interpretación: Al salir, el timer se PAUSA automáticamente y guarda el tiempo restante.
        
        setTimeLeft(savedTimeLeft);
        setIsActive(false); // Siempre inicia pausado al recuperar para evitar sorpresas
        
        if (savedTimeLeft <= 0) setIsFinished(true);
      } else {
        // Si no hay estado guardado, empezamos de cero
        setTimeLeft(targetSeconds);
        setIsActive(false);
        setIsFinished(false);
      }
    } catch (e) {
      console.log("Error loading timer", e);
    }
  };

  // 2. GUARDAR ESTADO AL SALIR O CAMBIAR APP
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        // App vuelve al primer plano
      } else if (nextAppState.match(/inactive|background/)) {
        // App se va al fondo -> Guardar
        saveTimerState();
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
      // Guardar también al desmontar componente (cerrar modal)
      if (visible) saveTimerState();
    };
  }, [timeLeft, isActive, visible]);

  const saveTimerState = async () => {
    try {
      // Guardamos el tiempo restante actual
      const state = {
        savedTimeLeft: timeLeft,
        savedTimestamp: Date.now(),
        wasActive: isActive
      };
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.log("Error saving timer", e);
    }
  };

  // Lógica del Cronómetro
  useEffect(() => {
    if (isActive && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            handleFinish();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isActive, timeLeft]);

  const handleFinish = () => {
    setIsFinished(true);
    setIsActive(false);
    Vibration.vibrate([0, 500, 200, 500]); 
    // Borramos el estado guardado porque ya terminó
    AsyncStorage.removeItem(STORAGE_KEY);
  };

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = async () => {
    setIsActive(false);
    setIsFinished(false);
    setTimeLeft(targetSeconds);
    // Borrar persistencia
    await AsyncStorage.removeItem(STORAGE_KEY);
  };

  const handleClose = () => {
      saveTimerState(); // Asegurar guardado manual al cerrar
      onClose();
  };

  const handleCompleteHabit = async () => {
    await AsyncStorage.removeItem(STORAGE_KEY); // Limpiar al completar
    onComplete(habit.id);
    onClose();
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!visible || !habit) return null;

  const habitColor = habit.color || colors.primary;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
          
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{habit.name}</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
              <X color={colors.textSecondary} size={24} />
            </TouchableOpacity>
          </View>

          {/* Timer Display */}
          <View style={styles.timerContainer}>
            <View style={[styles.circle, { borderColor: isFinished ? colors.success : habitColor }]}>
               <Text style={[styles.timerText, { color: colors.text }]}>
                 {isFinished ? "¡LISTO!" : formatTime(timeLeft)}
               </Text>
               <Text style={{color: colors.textSecondary, marginTop: 5}}>
                 {isFinished ? "Meta alcanzada" : isActive ? "Corriendo..." : "Pausado (Guardado)"}
               </Text>
            </View>
          </View>

          {/* Controls */}
          <View style={styles.controls}>
            {!isFinished ? (
              <>
                <TouchableOpacity onPress={resetTimer} style={styles.iconBtn}>
                  <RotateCcw color={colors.textSecondary} size={24} />
                  <Text style={{fontSize: 10, color: colors.textSecondary, textAlign:'center'}}>Reiniciar</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.playBtn, { backgroundColor: habitColor }]} 
                  onPress={toggleTimer}
                >
                  {isActive ? (
                    <Pause color="#FFF" size={32} fill="#FFF" />
                  ) : (
                    <Play color="#FFF" size={32} fill="#FFF" style={{marginLeft: 4}} />
                  )}
                </TouchableOpacity>
                
                {/* Botón fantasma para equilibrar o guardar explícito */}
                <View style={{width: 40}} /> 
              </>
            ) : (
              <TouchableOpacity 
                style={[styles.completeBtn, { backgroundColor: colors.success }]}
                onPress={handleCompleteHabit}
              >
                <CheckCircle2 color="#FFF" size={24} style={{marginRight: 8}} />
                <Text style={styles.completeText}>TERMINAR HÁBITO</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40, alignItems: 'center' },
  header: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 },
  title: { fontSize: 20, fontWeight: 'bold' },
  closeBtn: { padding: 4 },
  timerContainer: { marginBottom: 40 },
  circle: { width: 220, height: 220, borderRadius: 110, borderWidth: 8, justifyContent: 'center', alignItems: 'center', elevation: 10, backgroundColor: 'rgba(0,0,0,0.02)' },
  timerText: { fontSize: 56, fontWeight: 'bold', fontVariant: ['tabular-nums'] },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 30, width: '100%' },
  iconBtn: { padding: 10, borderRadius: 50, backgroundColor: 'rgba(0,0,0,0.05)', alignItems:'center' },
  playBtn: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: "#000", shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.3 },
  completeBtn: { flexDirection: 'row', paddingHorizontal: 30, paddingVertical: 15, borderRadius: 30, alignItems: 'center', elevation: 5 },
  completeText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, letterSpacing: 1 }
});