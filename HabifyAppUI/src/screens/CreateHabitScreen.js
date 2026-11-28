import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Alert,
  ActivityIndicator,
  Modal,
  Switch, 
  Platform,
  FlatList,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Check, Hash, Calendar, Repeat, Clock, Plus, Trash2, CalendarDays, Crown, Star, X, Timer } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker'; 
import { LinearGradient } from 'expo-linear-gradient'; 
import api from '../api/api';
import { useTheme } from '../context/ThemeContext';
import { scheduleHabitReminder, cancelHabitReminders } from '../services/NotificationService'; 

const COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#6B7280', '#14B8A6', '#F43F5E', '#84CC16', '#06B6D4'];
const ICONS = [
    "🌟", "🔥", "💧", "💪", "📚", "🧘", "💰", "🍎", "💤", "💻", 
    "🎨", "🐶", "📅", "🦷", "✈️", "🎹", "🎮", "🚲", "🏋️", "🧹", 
    "💊", "🧠", "🚿", "🎬", "🎸", "⚽", "🏀", "🍳", "🌱", "🛒",
    "🎤", "🍺", "🚭", "🏃", "☀️", "🌙", "📝", "📵", "🤝", "❤️"
];

export default function CreateHabitScreen({ navigation, route }) {
  const { theme, isDark } = useTheme(); 
  const colors = theme.colors;
  const habitId = route.params?.habitId;
  const isEditing = !!habitId;

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  
  // Datos del Hábito
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLORS[4]);
  const [selectedIcon, setSelectedIcon] = useState(ICONS[0]);
  
  // TIPOS: 0: Binary, 1: Quantifiable, 2: Timer
  const [type, setType] = useState(0);
  const [targetValue, setTargetValue] = useState('1');
  const [unit, setUnit] = useState('');
  
  // Frecuencia
  const [scheduleType, setScheduleType] = useState(0); 
  const [selectedDays, setSelectedDays] = useState([1, 2, 3, 4, 5]); 
  
  // Fechas y Recordatorios
  const [specificDate, setSpecificDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [hasReminder, setHasReminder] = useState(false);
  const [reminderTime, setReminderTime] = useState(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);
  
  // Categorías
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categoryModalMode, setCategoryModalMode] = useState('select'); 
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(COLORS[0]);
  const [creatingCategory, setCreatingCategory] = useState(false);

  // --- NUEVO: ESTADO PARA EL MODAL PREMIUM ---
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  const daysOfWeek = [
    { id: 1, label: 'L' }, { id: 2, label: 'M' }, { id: 3, label: 'M' },
    { id: 4, label: 'J' }, { id: 5, label: 'V' }, { id: 6, label: 'S' }, { id: 0, label: 'D' },
  ];

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const minDateAllowed = new Date();
  minDateAllowed.setDate(minDateAllowed.getDate() - 1);

  useEffect(() => {
    loadInitialData();
  }, [habitId]);

  useEffect(() => {
    if (!hasReminder && scheduleType === 3) {
        setScheduleType(0);
    }
  }, [hasReminder]);

  const loadInitialData = async () => {
    try {
      const catRes = await api.get('/categories');
      setCategories(catRes.data);

      if (isEditing) {
        const res = await api.get(`/habits/${habitId}`);
        const { habit, schedule } = res.data;

        setName(habit.name);
        setDescription(habit.description || '');
        setSelectedColor(habit.color || COLORS[4]);
        setSelectedIcon(habit.icon || ICONS[0]);
        setType(habit.type);
        
        if (habit.reminderTime) {
            setHasReminder(true);
            const [hours, minutes] = habit.reminderTime.split(':');
            const date = new Date();
            date.setHours(parseInt(hours));
            date.setMinutes(parseInt(minutes));
            setReminderTime(date);
        }

        if (habit.categories && habit.categories.length > 0) {
            setSelectedCategoryId(habit.categories[0].id);
        }
        
        // Manejar tipos cuantificables (1) y timer (2)
        if (habit.type === 1 || habit.type === 2) {
          setTargetValue(habit.targetValue?.toString() || (habit.type === 2 ? '30' : '1'));
          setUnit(habit.unit || '');
        }
        
        if (schedule) {
          setScheduleType(schedule.scheduleType);
          if (schedule.scheduleType === 1 && schedule.daysOfWeek) {
              const daysArray = schedule.daysOfWeek.split(',').map(d => parseInt(d));
              setSelectedDays(daysArray);
          }
          if (schedule.scheduleType === 3 && schedule.specificDates) {
             const dateParts = schedule.specificDates.split('-');
             if (dateParts.length === 3) {
                 const d = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
                 setSpecificDate(d);
                 setHasReminder(true); 
             }
          }
        }
      }
    } catch (error) {
      Alert.alert("Error", "No se pudieron cargar los datos.");
      if(isEditing) navigation.goBack();
    } finally {
      setFetching(false);
    }
  };

  const toggleDay = (dayId) => {
    if (selectedDays.includes(dayId)) {
      if (selectedDays.length > 1) setSelectedDays(selectedDays.filter(d => d !== dayId));
    } else {
      setSelectedDays([...selectedDays, dayId]);
    }
  };
  
  const handleCreateCategory = async () => {
      if(!newCatName.trim()) return;
      setCreatingCategory(true);
      try {
          const res = await api.post('/categories', { name: newCatName, color: newCatColor });
          setCategories([...categories, res.data.category]);
          setSelectedCategoryId(res.data.category.id);
          setNewCatName('');
          setShowCategoryModal(false);
          setCategoryModalMode('select'); 
      } catch (error) { Alert.alert("Error", "No se pudo crear la categoría."); } 
      finally { setCreatingCategory(false); }
  };

  const handleDeleteCategory = async (catId) => {
    Alert.alert("Eliminar Categoría", "¿Estás seguro?", [
        { text: "Cancelar" },
        { text: "Eliminar", style: "destructive", onPress: async () => {
            try {
                await api.delete(`/categories/${catId}`);
                setCategories(prev => prev.filter(c => c.id !== catId));
                if (selectedCategoryId === catId) setSelectedCategoryId(null);
            } catch (error) {
                Alert.alert("Error", "No se pudo eliminar.");
            }
        }}
    ]);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Falta nombre", "Por favor escribe un nombre.");
      return;
    }

    if (hasReminder) {
        const now = new Date();
        const checkDate = new Date(scheduleType === 3 ? specificDate : now);
        checkDate.setHours(reminderTime.getHours(), reminderTime.getMinutes(), 0, 0);

        if (checkDate < now) {
            Alert.alert("Hora inválida", "La fecha u hora seleccionada ya ha pasado.");
            return;
        }
    }

    setLoading(true);
    try {
      let timeString = null;
      if (hasReminder) {
        const hours = reminderTime.getHours().toString().padStart(2, '0');
        const minutes = reminderTime.getMinutes().toString().padStart(2, '0');
        timeString = `${hours}:${minutes}`;
      }

      let daysOfWeekPayload = "";
      if (scheduleType === 0) daysOfWeekPayload = ""; 
      else if (scheduleType === 1) daysOfWeekPayload = selectedDays.join(','); 
      else if (scheduleType === 3) {
          const year = specificDate.getFullYear();
          const month = (specificDate.getMonth() + 1).toString().padStart(2, '0');
          const day = specificDate.getDate().toString().padStart(2, '0');
          daysOfWeekPayload = `${year}-${month}-${day}`;
      }

      const payload = {
        name,
        description,
        color: selectedColor,
        icon: selectedIcon,
        type: type,
        scheduleType: scheduleType, 
        daysOfWeek: daysOfWeekPayload, 
        targetFrequency: scheduleType === 0 ? 7 : (scheduleType === 3 ? 1 : selectedDays.length),
        categoryIds: selectedCategoryId ? [selectedCategoryId] : [],
        reminderTime: timeString
      };

      if (type === 1) { // Cuantificable
        payload.targetValue = parseFloat(targetValue) || 1;
        payload.unit = unit || 'veces';
      } else if (type === 2) { // Cronómetro
        payload.targetValue = parseFloat(targetValue) || 30; // Minutos
        payload.unit = 'minutos';
      }

      let savedHabitId = habitId;

      if (isEditing) {
        await api.put(`/habits/${habitId}`, payload);
      } else {
        const res = await api.post('/habits', payload);
        savedHabitId = res.data.habit.id; 
      }

      if (hasReminder) {
        const daysToSchedule = scheduleType === 1 ? selectedDays : [];
        await scheduleHabitReminder(
            isEditing ? habitId : 0, 
            name, 
            reminderTime.getHours(), 
            reminderTime.getMinutes(),
            daysToSchedule
        );
      } else if (isEditing) {
        await cancelHabitReminders(habitId);
      }

      Alert.alert("¡Listo!", isEditing ? "Hábito actualizado." : "Hábito creado.", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
      
    } catch (error) {
      if (error.response && error.response.status === 403 && error.response.data.code === 'LIMIT_REACHED') {
          setShowPremiumModal(true);
      } else {
          console.error(error);
          Alert.alert("Error", "No se pudo guardar el hábito.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoToShop = () => {
      setShowPremiumModal(false);
      navigation.goBack(); 
      navigation.navigate('MainTabs', { 
          screen: 'Shop',
          params: { scrollToSubscriptions: true } 
      });
  };

  const onChangeTime = (event, selectedDate) => {
    const currentDate = selectedDate || reminderTime;
    setShowTimePicker(Platform.OS === 'ios'); 
    setReminderTime(currentDate);
  };

  const onChangeDate = (event, selectedDate) => {
      const currentDate = selectedDate || specificDate;
      setShowDatePicker(Platform.OS === 'ios');
      setSpecificDate(currentDate);
  };

  if (fetching) return <ActivityIndicator size="large" color={colors.primary} style={{flex:1, backgroundColor: colors.background}} />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={{flex: 1}}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <ArrowLeft color={colors.text} size={24} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{isEditing ? "Editar Hábito" : "Nuevo Hábito"}</Text>
          <View style={{width: 24}} /> 
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          
          {/* 1. DATOS BÁSICOS */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>¿QUÉ QUIERES LOGRAR?</Text>
            <TextInput style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]} placeholder="Ej. Leer 30 minutos" placeholderTextColor="#9CA3AF" value={name} onChangeText={setName} />
            <TextInput style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border, marginTop: 10 }]} placeholder="Descripción (Opcional)" placeholderTextColor="#9CA3AF" value={description} onChangeText={setDescription} />
          </View>

          {/* 2. APARIENCIA */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>APARIENCIA</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: 12}}>
              <View style={{flexDirection: 'row', gap: 12}}>
                {COLORS.map(color => (
                  <TouchableOpacity key={color} style={[styles.colorCircle, { backgroundColor: color }, selectedColor === color && styles.selectedColorRing]} onPress={() => setSelectedColor(color)}>
                     {selectedColor === color && <Check color="#FFF" size={16} strokeWidth={3} />}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{flexDirection: 'row', gap: 12}}>
                {ICONS.map(icon => (
                  <TouchableOpacity key={icon} style={[styles.iconCircle, { backgroundColor: selectedIcon === icon ? colors.primary : colors.card, borderColor: colors.border }]} onPress={() => setSelectedIcon(icon)}>
                     <Text style={{fontSize: 20}}>{icon}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* 3. CONFIGURACIÓN */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>CONFIGURACIÓN</Text>
            
            <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 16}}>
                 <Text style={{color: colors.text, flex: 1, fontSize: 16}}>Categoría</Text>
                 <TouchableOpacity 
                    onPress={() => {
                        setCategoryModalMode('select'); 
                        setShowCategoryModal(true);
                    }}
                    style={{flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, padding: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border}}
                 >
                    <View style={{width: 10, height: 10, borderRadius: 5, backgroundColor: categories.find(c=>c.id===selectedCategoryId)?.color || colors.textSecondary, marginRight: 8}} />
                    <Text style={{color: colors.text}}>{categories.find(c=>c.id===selectedCategoryId)?.name || "Ninguna"}</Text>
                 </TouchableOpacity>
            </View>

            <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: hasReminder ? 16 : 0}}>
                 <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <Clock color={colors.primary} size={20} style={{marginRight: 10}} />
                    <Text style={{color: colors.text, fontSize: 16}}>Recordatorio</Text>
                 </View>
                 <Switch 
                    trackColor={{ false: "#767577", true: colors.primary }}
                    thumbColor={hasReminder ? "#fff" : "#f4f3f4"}
                    onValueChange={setHasReminder}
                    value={hasReminder}
                 />
            </View>

            {hasReminder && (
                <View style={{backgroundColor: colors.card, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border}}>
                    <Text style={{color: colors.textSecondary, marginBottom: 12, fontSize: 12, textAlign: 'center'}}>CONFIGURAR ALERTA</Text>
                    
                    <View style={{width: '100%', alignItems: 'center', gap: 12}}>
                        {scheduleType === 3 && (
                            <View style={{width: '100%', alignItems: 'center'}}>
                                <Text style={{color: colors.textSecondary, fontSize: 10, marginBottom: 4}}>DÍA</Text>
                                {Platform.OS === 'android' && (
                                    <TouchableOpacity 
                                        onPress={() => setShowDatePicker(true)} 
                                        style={[styles.pickerButton, { backgroundColor: isDark ? '#374151' : '#E5E7EB' }]}
                                    >
                                        <Text style={{color: colors.text, fontWeight: 'bold', fontSize: 16}}>
                                            {specificDate.toLocaleDateString()}
                                        </Text>
                                        <CalendarDays size={18} color={colors.textSecondary} style={{marginLeft: 8}}/>
                                    </TouchableOpacity>
                                )}
                                {(showDatePicker || Platform.OS === 'ios') && (
                                    <DateTimePicker
                                        testID="datePicker"
                                        value={specificDate}
                                        mode="date"
                                        display="default"
                                        onChange={onChangeDate}
                                        textColor={colors.text}
                                        themeVariant={isDark ? "dark" : "light"}
                                        minimumDate={minDateAllowed}
                                    />
                                )}
                            </View>
                        )}

                        <View style={{width: '100%', alignItems: 'center'}}>
                            <Text style={{color: colors.textSecondary, fontSize: 10, marginBottom: 4}}>HORA</Text>
                            {Platform.OS === 'android' && (
                                <TouchableOpacity 
                                    onPress={() => setShowTimePicker(true)} 
                                    style={[styles.pickerButton, { backgroundColor: isDark ? '#374151' : '#E5E7EB' }]}
                                >
                                    <Text style={{color: colors.text, fontSize: 24, fontWeight: 'bold'}}>
                                        {reminderTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                    </Text>
                                    <Clock size={20} color={colors.textSecondary} style={{marginLeft: 10}}/>
                                </TouchableOpacity>
                            )}

                            {(showTimePicker || Platform.OS === 'ios') && (
                                <DateTimePicker
                                    testID="timePicker"
                                    value={reminderTime}
                                    mode="time"
                                    is24Hour={false} 
                                    display="spinner"
                                    onChange={onChangeTime}
                                    textColor={colors.text}
                                    themeVariant={isDark ? "dark" : "light"}
                                />
                            )}
                        </View>
                    </View>
                </View>
            )}
          </View>

          {/* 4. FRECUENCIA */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>FRECUENCIA</Text>
            <View style={styles.rowGap}>
              <TouchableOpacity style={[styles.selectBtn, { backgroundColor: colors.card, borderColor: scheduleType === 0 ? colors.primary : colors.border }, scheduleType === 0 && { backgroundColor: 'rgba(99, 102, 241, 0.1)' }]} onPress={() => setScheduleType(0)}>
                <Repeat color={scheduleType === 0 ? colors.primary : colors.textSecondary} size={20} />
                <Text style={[styles.selectBtnText, { color: scheduleType === 0 ? colors.primary : colors.textSecondary }]}>Diario</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={[styles.selectBtn, { backgroundColor: colors.card, borderColor: scheduleType === 1 ? colors.primary : colors.border }, scheduleType === 1 && { backgroundColor: 'rgba(99, 102, 241, 0.1)' }]} onPress={() => setScheduleType(1)}>
                <CalendarDays color={scheduleType === 1 ? colors.primary : colors.textSecondary} size={20} />
                <Text style={[styles.selectBtnText, { color: scheduleType === 1 ? colors.primary : colors.textSecondary }]}>Semanal</Text>
              </TouchableOpacity>

              {hasReminder && (
                <TouchableOpacity style={[styles.selectBtn, { backgroundColor: colors.card, borderColor: scheduleType === 3 ? colors.primary : colors.border }, scheduleType === 3 && { backgroundColor: 'rgba(99, 102, 241, 0.1)' }]} onPress={() => setScheduleType(3)}>
                    <Calendar color={scheduleType === 3 ? colors.primary : colors.textSecondary} size={20} />
                    <Text style={[styles.selectBtnText, { color: scheduleType === 3 ? colors.primary : colors.textSecondary }]}>Una Vez</Text>
                </TouchableOpacity>
              )}
            </View>
            
            {scheduleType === 1 && (
              <View style={styles.daysContainer}>
                {daysOfWeek.map((day) => {
                  const isSelected = selectedDays.includes(day.id);
                  return (
                    <TouchableOpacity key={day.id} style={[styles.dayCircle, { backgroundColor: isSelected ? colors.primary : colors.card, borderColor: isSelected ? colors.primary : colors.border }]} onPress={() => toggleDay(day.id)}>
                      <Text style={[styles.dayText, { color: isSelected ? '#FFF' : colors.textSecondary }]}>{day.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* 5. TIPO DE META (AQUÍ ESTÁ LA NUEVA OPCIÓN) */}
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>TIPO DE META</Text>
            <View style={styles.rowGap}>
              <TouchableOpacity 
                style={[styles.selectBtn, { backgroundColor: colors.card, borderColor: type === 0 ? colors.primary : colors.border }, type === 0 && { backgroundColor: 'rgba(99, 102, 241, 0.1)' }]} 
                onPress={() => setType(0)}
              >
                <Check color={type === 0 ? colors.primary : colors.textSecondary} size={20} />
                <Text style={[styles.selectBtnText, { color: type === 0 ? colors.primary : colors.textSecondary }]}>Sí / No</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.selectBtn, { backgroundColor: colors.card, borderColor: type === 1 ? colors.primary : colors.border }, type === 1 && { backgroundColor: 'rgba(99, 102, 241, 0.1)' }]} 
                onPress={() => setType(1)}
              >
                <Hash color={type === 1 ? colors.primary : colors.textSecondary} size={20} />
                <Text style={[styles.selectBtnText, { color: type === 1 ? colors.primary : colors.textSecondary }]}>Cantidad</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.selectBtn, { backgroundColor: colors.card, borderColor: type === 2 ? colors.primary : colors.border }, type === 2 && { backgroundColor: 'rgba(99, 102, 241, 0.1)' }]} 
                onPress={() => {
                    setType(2);
                    if (!isEditing) setTargetValue('30'); // Default 30 mins
                }}
              >
                <Timer color={type === 2 ? colors.primary : colors.textSecondary} size={20} />
                <Text style={[styles.selectBtnText, { color: type === 2 ? colors.primary : colors.textSecondary }]}>Cronómetro</Text>
              </TouchableOpacity>
            </View>

            {/* Inputs Dinámicos */}
            {type === 1 && (
              <View style={[styles.rowGap, { marginTop: 10 }]}>
                <View style={{flex: 1}}>
                  <TextInput 
                    style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]} 
                    placeholder="8" 
                    keyboardType="numeric" 
                    placeholderTextColor="#9CA3AF" 
                    value={targetValue} 
                    onChangeText={setTargetValue} 
                  />
                </View>
                <View style={{flex: 1}}>
                  <TextInput 
                    style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]} 
                    placeholder="Unidad" 
                    placeholderTextColor="#9CA3AF" 
                    value={unit} 
                    onChangeText={setUnit} 
                  />
                </View>
              </View>
            )}

            {type === 2 && (
              <View style={{marginTop: 10}}>
                  <Text style={{color: colors.textSecondary, marginBottom: 8, fontSize: 12}}>DURACIÓN (MINUTOS)</Text>
                  <View style={{flexDirection: 'row', alignItems: 'center'}}>
                      <TextInput 
                        style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border, flex: 1, textAlign: 'center', fontSize: 20, fontWeight: 'bold' }]} 
                        placeholder="30" 
                        keyboardType="numeric" 
                        placeholderTextColor="#9CA3AF" 
                        value={targetValue} 
                        onChangeText={setTargetValue} 
                      />
                      <Text style={{color: colors.text, marginLeft: 10, fontWeight: 'bold'}}>minutos</Text>
                  </View>
              </View>
            )}
          </View>

          <TouchableOpacity style={[styles.createBtn, { backgroundColor: colors.primary }]} onPress={handleSave} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.createBtnText}>{isEditing ? "GUARDAR CAMBIOS" : "CREAR HÁBITO"}</Text>}
          </TouchableOpacity>
          
          <View style={{height: 40}} />
        </ScrollView>

        {/* --- MODAL DE CATEGORÍAS --- */}
        <Modal visible={showCategoryModal} transparent animationType="fade">
            <View style={styles.modalOverlay}>
                <View style={[styles.modalContent, { backgroundColor: colors.card, borderColor: colors.border, height: categoryModalMode === 'select' ? 400 : 'auto' }]}>
                    
                    {categoryModalMode === 'select' ? (
                        <>
                            <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16}}>
                                <Text style={[styles.modalTitle, { color: colors.text, marginBottom: 0 }]}>Seleccionar Categoría</Text>
                                <TouchableOpacity onPress={() => setCategoryModalMode('create')}>
                                    <View style={{flexDirection: 'row', alignItems: 'center'}}>
                                        <Plus color={colors.primary} size={20} />
                                        <Text style={{color: colors.primary, fontWeight: 'bold', marginLeft: 4}}>Nueva</Text>
                                    </View>
                                </TouchableOpacity>
                            </View>

                            <FlatList 
                                data={categories}
                                keyExtractor={item => item.id.toString()}
                                contentContainerStyle={{paddingBottom: 20}}
                                ListEmptyComponent={() => <Text style={{color: colors.textSecondary, textAlign: 'center', marginTop: 20}}>No hay categorías creadas.</Text>}
                                renderItem={({ item }) => (
                                    <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 10}}>
                                        <TouchableOpacity 
                                            style={{flex: 1, flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: colors.background, borderRadius: 8, borderWidth: 1, borderColor: selectedCategoryId === item.id ? colors.primary : colors.border}}
                                            onPress={() => {
                                                setSelectedCategoryId(item.id);
                                                setShowCategoryModal(false);
                                            }}
                                        >
                                            <View style={{width: 12, height: 12, borderRadius: 6, backgroundColor: item.color, marginRight: 12}} />
                                            <Text style={{color: colors.text, fontSize: 16}}>{item.name}</Text>
                                        </TouchableOpacity>
                                        
                                        <TouchableOpacity 
                                            style={{padding: 12, marginLeft: 8}}
                                            onPress={() => handleDeleteCategory(item.id)}
                                        >
                                            <Trash2 size={20} color="#EF4444" />
                                        </TouchableOpacity>
                                    </View>
                                )}
                            />

                            <TouchableOpacity onPress={() => setShowCategoryModal(false)} style={{alignItems: 'center', padding: 10}}>
                                <Text style={{color: colors.textSecondary}}>Cancelar</Text>
                            </TouchableOpacity>
                        </>
                    ) : (
                        <>
                            <Text style={[styles.modalTitle, { color: colors.text }]}>Nueva Categoría</Text>
                            <TextInput style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border, marginBottom: 16 }]} placeholder="Nombre" placeholderTextColor="#9CA3AF" value={newCatName} onChangeText={setNewCatName} autoFocus />
                            <Text style={[styles.label, { color: colors.textSecondary, fontSize: 10 }]}>COLOR</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom: 20}}>
                                <View style={{flexDirection: 'row', gap: 10}}>
                                    {COLORS.map(color => (
                                        <TouchableOpacity key={color} style={[styles.colorCircleSmall, { backgroundColor: color }, newCatColor === color && styles.selectedColorRing]} onPress={() => setNewCatColor(color)}>
                                            {newCatColor === color && <Check color="#FFF" size={12} strokeWidth={3} />}
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </ScrollView>
                            <View style={{flexDirection: 'row', justifyContent: 'flex-end', gap: 10}}>
                                <TouchableOpacity onPress={() => setCategoryModalMode('select')} style={{padding: 10}}>
                                    <Text style={{color: colors.textSecondary}}>Atrás</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={handleCreateCategory} style={{backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8}} disabled={creatingCategory}>
                                    {creatingCategory ? <ActivityIndicator size="small" color="#FFF"/> : <Text style={{color: '#FFF', fontWeight: 'bold'}}>Crear</Text>}
                                </TouchableOpacity>
                            </View>
                        </>
                    )}
                </View>
            </View>
        </Modal>

        {/* --- MODAL PREMIUM (LÍMITE ALCANZADO) --- */}
        <Modal visible={showPremiumModal} transparent animationType="slide">
            <View style={styles.modalOverlay}>
                <View style={[styles.premiumModal, { backgroundColor: colors.card }]}>
                    <LinearGradient colors={['#F59E0B', '#D97706']} style={styles.premiumHeader}>
                        <Crown color="#FFF" size={48} fill="#FFF" />
                        <Text style={styles.premiumTitle}>¡LÍMITE ALCANZADO!</Text>
                    </LinearGradient>
                    
                    <View style={styles.premiumContent}>
                        <Text style={[styles.premiumText, { color: colors.text }]}>
                            Has alcanzado el límite de 8 hábitos de tu plan gratuito.
                        </Text>
                        <Text style={[styles.premiumSubtext, { color: colors.textSecondary }]}>
                            Desbloquea hábitos ilimitados y estadísticas avanzadas actualizando tu plan.
                        </Text>

                        <View style={styles.planPreview}>
                            <View style={styles.planRow}>
                                <Star color="#F59E0B" size={20} />
                                <Text style={[styles.planText, {color: colors.text}]}>Premium: 35 Hábitos - $49 MXN</Text>
                            </View>
                            <View style={styles.planRow}>
                                <Crown color="#8B5CF6" size={20} />
                                <Text style={[styles.planText, {color: colors.text}]}>Supremium: Ilimitado - $89 MXN</Text>
                            </View>
                        </View>

                        <TouchableOpacity style={styles.upgradeBtn} onPress={handleGoToShop}>
                            <Text style={styles.upgradeBtnText}>VER PLANES COMPLETOS</Text>
                        </TouchableOpacity>

                        <TouchableOpacity onPress={() => setShowPremiumModal(false)} style={{marginTop: 15}}>
                            <Text style={{color: colors.textSecondary}}>Cerrar</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  backBtn: { padding: 8 },
  content: { padding: 20 },
  section: { marginBottom: 24 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 10, letterSpacing: 1 },
  input: { padding: 14, borderRadius: 12, borderWidth: 1, fontSize: 16 },
  rowGap: { flexDirection: 'row', gap: 10 },
  selectBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12, borderWidth: 1, gap: 8 },
  selectBtnText: { fontWeight: '600', fontSize: 12 },
  daysContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  dayCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  dayText: { fontWeight: 'bold', fontSize: 14 },
  createBtn: { padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 10 },
  createBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, letterSpacing: 1 },
  colorCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  colorCircleSmall: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  selectedColorRing: { borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)', transform: [{scale: 1.1}] },
  iconCircle: { width: 45, height: 45, borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { borderRadius: 20, padding: 20, borderWidth: 1 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16 },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 17,
    width: 200, 
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2}
  },
  
  // Estilos del Modal Premium
  premiumModal: { width: '100%', borderRadius: 24, overflow: 'hidden', elevation: 10 },
  premiumHeader: { padding: 24, alignItems: 'center', justifyContent: 'center' },
  premiumTitle: { color: '#FFF', fontSize: 22, fontWeight: '900', marginTop: 10, letterSpacing: 1 },
  premiumContent: { padding: 24, alignItems: 'center' },
  premiumText: { fontSize: 16, textAlign: 'center', fontWeight: 'bold', marginBottom: 8 },
  premiumSubtext: { fontSize: 14, textAlign: 'center', marginBottom: 20 },
  planPreview: { width: '100%', backgroundColor: 'rgba(0,0,0,0.05)', padding: 15, borderRadius: 12, marginBottom: 20 },
  planRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  planText: { fontSize: 14, fontWeight: '600', marginLeft: 10 },
  upgradeBtn: { backgroundColor: '#F59E0B', paddingVertical: 14, paddingHorizontal: 24, borderRadius: 30, width: '100%', alignItems: 'center', shadowColor: '#F59E0B', shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 },
  upgradeBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 14, letterSpacing: 1 }
});