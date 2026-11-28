import React, { useState, useCallback, useContext } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput,
  ActivityIndicator,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { ArrowLeft, Calendar, Flame, CheckCircle2, Save, Trash2 } from 'lucide-react-native';
import api from '../api/api';
import { useTheme } from '../context/ThemeContext';

export default function HabitDetailsScreen({ navigation, route }) {
  const { habitId } = route.params;
  const { theme } = useTheme();
  const colors = theme.colors;

  const [habit, setHabit] = useState(null);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Estado para la nota de hoy
  const [todayNote, setTodayNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const loadData = async () => {
    try {
      // 1. Obtener detalles del hábito
      const habitRes = await api.get(`/habits/${habitId}`);
      
      // 2. Obtener historial de entradas (últimos 30 días)
      const endDate = new Date().toISOString();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      
      const entriesRes = await api.get(`/habitentries/habit/${habitId}?startDate=${startDate.toISOString()}&endDate=${endDate}`);

      setHabit(habitRes.data.habit); 
      setEntries(entriesRes.data);

      // Buscar si hay nota de hoy
      const todayStr = new Date().toISOString().split('T')[0];
      const todayEntry = entriesRes.data.find(e => e.entryDate.startsWith(todayStr));
      if (todayEntry) {
        setTodayNote(todayEntry.notes || '');
      }

    } catch (error) {
      console.error(error);
      Alert.alert("Error", "No se pudieron cargar los detalles.");
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleDeleteHabit = () => {
      Alert.alert(
          "Eliminar Hábito",
          `¿Estás seguro de que quieres eliminar "${habit.name}"? Se perderá todo el historial y las rachas.`,
          [
              { text: "Cancelar", style: "cancel" },
              { 
                  text: "Eliminar", 
                  style: "destructive",
                  onPress: async () => {
                      try {
                          await api.delete(`/habits/${habitId}`);
                          navigation.goBack(); // Volver al Dashboard
                      } catch (error) {
                          Alert.alert("Error", "No se pudo eliminar el hábito.");
                      }
                  }
              }
          ]
      );
  };

  const saveNote = async () => {
    setSavingNote(true);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const todayEntry = entries.find(e => e.entryDate.startsWith(todayStr));
      const isCompleted = todayEntry ? todayEntry.completed : false;
      const val = todayEntry ? todayEntry.value : null;

      await api.post('/habitentries', {
        habitId: habitId,
        completed: isCompleted,
        value: val,
        notes: todayNote,
        date: new Date().toISOString()
      });
      
      Alert.alert("Guardado", "Tu nota ha sido guardada.");
      loadData(); 
    } catch (error) {
      Alert.alert("Error", "No se pudo guardar la nota.");
    } finally {
      setSavingNote(false);
    }
  };

  if (loading || !habit) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const habitColor = habit.color || colors.primary;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      
      {/* Header Personalizado */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <ArrowLeft color={colors.text} size={24} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: colors.text, marginLeft: 16 }]}>Detalles</Text>
        </View>
        
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
            {/* Opción de Editar */}
            <TouchableOpacity onPress={() => navigation.navigate('CreateHabit', { habitId: habit.id })}>
                <Text style={{color: colors.primary, fontWeight: 'bold', fontSize: 16}}>Editar</Text>
            </TouchableOpacity>
            
            {/* NUEVO: Opción de Eliminar */}
            <TouchableOpacity onPress={handleDeleteHabit} style={{padding: 4}}>
                <Trash2 color="#EF4444" size={22} />
            </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Tarjeta Principal */}
        <View style={[styles.heroCard, { backgroundColor: habitColor }]}>
            <Text style={styles.heroIcon}>{habit.icon}</Text>
            <Text style={styles.heroTitle}>{habit.name}</Text>
            {habit.description ? <Text style={styles.heroDesc}>{habit.description}</Text> : null}
            
            <View style={styles.statsRow}>
                <View style={styles.statItem}>
                    <Flame color="#FFF" size={20} />
                    <Text style={styles.statText}>{habit.currentStreak} días racha</Text>
                </View>
                <View style={styles.statItem}>
                    <CheckCircle2 color="#FFF" size={20} />
                    <Text style={styles.statText}>{entries.filter(e => e.completed).length} veces total</Text>
                </View>
            </View>
        </View>

        {/* Sección Diario / Notas de Hoy */}
        <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Diario de Hoy</Text>
            <View style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <TextInput 
                    style={[styles.input, { color: colors.text }]}
                    placeholder="¿Cómo te fue hoy? Escribe una nota..."
                    placeholderTextColor={colors.textSecondary}
                    multiline
                    value={todayNote}
                    onChangeText={setTodayNote}
                />
                <TouchableOpacity style={styles.saveBtn} onPress={saveNote} disabled={savingNote}>
                    {savingNote ? <ActivityIndicator size="small" color={colors.primary} /> : <Save color={colors.primary} size={20} />}
                </TouchableOpacity>
            </View>
        </View>

        {/* Historial Reciente */}
        <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Historial Reciente</Text>
            {entries.length === 0 ? (
                <Text style={{color: colors.textSecondary, fontStyle: 'italic'}}>No hay registros aún.</Text>
            ) : (
                entries.map((entry) => (
                    <View key={entry.id} style={[styles.historyItem, { backgroundColor: colors.card, borderLeftColor: entry.completed ? colors.success : colors.textSecondary }]}>
                        <View>
                            <Text style={[styles.historyDate, { color: colors.text }]}>
                                {new Date(entry.entryDate).toLocaleDateString()}
                            </Text>
                            {entry.notes ? (
                                <Text style={{color: colors.textSecondary, marginTop: 4, fontStyle: 'italic'}}>"{entry.notes}"</Text>
                            ) : null}
                        </View>
                        <View style={{alignItems: 'flex-end'}}>
                            {entry.completed ? (
                                <Text style={{color: colors.success, fontWeight: 'bold'}}>Completado</Text>
                            ) : (
                                <Text style={{color: colors.textSecondary}}>Saltado</Text>
                            )}
                            
                            {/* CORRECCIÓN AQUI: Usar '!= null' en lugar de '&&' para evitar que el 0 rompa la UI */}
                            {entry.value != null && (
                                <Text style={{color: colors.text, fontSize: 12}}>
                                    {entry.value} {habit.unit}
                                </Text>
                            )}

                        </View>
                    </View>
                ))
            )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  backBtn: { padding: 4 },
  content: { padding: 20 },
  
  heroCard: { borderRadius: 24, padding: 24, alignItems: 'center', marginBottom: 24, shadowColor: "#000", shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, elevation: 5 },
  heroIcon: { fontSize: 48, marginBottom: 8 },
  heroTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF', textAlign: 'center' },
  heroDesc: { color: 'rgba(255,255,255,0.8)', marginTop: 4, textAlign: 'center' },
  statsRow: { flexDirection: 'row', marginTop: 20, gap: 20 },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  statText: { color: '#FFF', fontWeight: '600' },

  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 12 },
  
  inputContainer: { flexDirection: 'row', borderRadius: 16, borderWidth: 1, padding: 4 },
  input: { flex: 1, padding: 12, fontSize: 16, minHeight: 80, textAlignVertical: 'top' },
  saveBtn: { padding: 12, justifyContent: 'flex-end' },

  historyItem: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderRadius: 12, marginBottom: 8, borderLeftWidth: 4 },
  historyDate: { fontWeight: 'bold', fontSize: 14 },
});