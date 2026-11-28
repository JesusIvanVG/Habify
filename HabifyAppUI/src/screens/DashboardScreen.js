import React, { useState, useContext, useCallback, useRef, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Alert, Dimensions, StatusBar, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import HabitCard from '../components/HabitCard';
import LevelUpModal from '../components/LevelUpModal';
import XPFloatingText from '../components/XPFloatingText';
import HabitTimerModal from '../components/HabitTimerModal';
import { getRankTitle, getLevelProgress } from '../utils/GamificationUtils';
import api from '../api/api';
import { scheduleStreakWarning } from '../services/NotificationService';
import { Plus, Filter, Flame, ChevronLeft, ChevronRight, Edit2, Trash2, X, History, Lock } from 'lucide-react-native';
import ConfettiCannon from 'react-native-confetti-cannon';

const { width } = Dimensions.get('window');

export default function DashboardScreen({ navigation }) {
    const { user } = useContext(AuthContext);
    const { theme, toggleTheme, isDark } = useTheme();
    const colors = theme.colors;

    const [habits, setHabits] = useState([]);
    const [categories, setCategories] = useState([]);
    const [stats, setStats] = useState({ totalStreak: 0, level: 1, experience: 0, coins: 0 });
    const [refreshing, setRefreshing] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState('all');

    const [selectedDate, setSelectedDate] = useState(new Date());
    const [currentWeekBase, setCurrentWeekBase] = useState(new Date());
    const [calendarDays, setCalendarDays] = useState([]);

    // Estados Visuales y Gamification
    const [showLevelUp, setShowLevelUp] = useState(false);
    const [newLevel, setNewLevel] = useState(1);
    const [showXP, setShowXP] = useState(false);
    const [xpValue, setXpValue] = useState(10);
    const [xpKey, setXpKey] = useState(0);

    // Estados Timer
    const [timerHabit, setTimerHabit] = useState(null);
    const [showTimer, setShowTimer] = useState(false);

    const prevLevelRef = useRef(-1);
    const [showConfetti, setShowConfetti] = useState(false);
    const confettiTimeoutRef = useRef(null);

    // Sincronización optimista y debounced de hábitos
    const habitsRef = useRef([]);
    const syncTimeoutsRef = useRef({});
    const isMountedRef = useRef(true);

    // Mantener habitsRef sincronizado con habits state
    useEffect(() => {
        habitsRef.current = habits;
    }, [habits]);

    const triggerConfetti = useCallback(() => {
        if (confettiTimeoutRef.current) {
            clearTimeout(confettiTimeoutRef.current);
        }
        setShowConfetti(false);
        setTimeout(() => {
            if (isMountedRef.current) {
                setShowConfetti(true);
                confettiTimeoutRef.current = setTimeout(() => {
                    if (isMountedRef.current) {
                        setShowConfetti(false);
                    }
                }, 3000);
            }
        }, 50);
    }, []);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            if (confettiTimeoutRef.current) {
                clearTimeout(confettiTimeoutRef.current);
            }
            // Cancelar todos los timeouts de sincronización pendientes al desmontar
            Object.values(syncTimeoutsRef.current).forEach(timeoutId => {
                clearTimeout(timeoutId);
            });
        };
    }, []);

    const debounceSync = useCallback((id, completed, value) => {
        if (syncTimeoutsRef.current[id]) {
            clearTimeout(syncTimeoutsRef.current[id]);
        }

        syncTimeoutsRef.current[id] = setTimeout(async () => {
            delete syncTimeoutsRef.current[id];
            await updateHabitEntry(id, completed, value);
        }, 800); // 800ms debounce
    }, []);

    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedHabitIds, setSelectedHabitIds] = useState([]);

    // --- LÓGICA DE TIEMPO ---
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const selectedDateNormalized = new Date(selectedDate);
    selectedDateNormalized.setHours(0, 0, 0, 0);

    const isToday = selectedDateNormalized.getTime() === today.getTime();
    const isPast = selectedDateNormalized.getTime() < today.getTime();

    useEffect(() => {
        generateWeekDays(currentWeekBase);
    }, [currentWeekBase]);

    useEffect(() => {
        scheduleStreakWarning();
    }, []);

    const generateWeekDays = (baseDate) => {
        const days = [];
        const start = new Date(baseDate);
        //const dayOfWeek = start.getDay(); 
        //const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        //const daysToSubtract = start.getDay();
        //start.setDate(start.getDate() - daysToSubtract);
        start.setDate(start.getDate() - 3);

        for (let i = 0; i < 7; i++) {
            const d = new Date(start);
            d.setDate(start.getDate() + i);
            days.push(d);
        }
        setCalendarDays(days);
    };




    const changeWeek = (direction) => {
        const newBase = new Date(currentWeekBase);
        newBase.setDate(newBase.getDate() + (direction * 7));
        setCurrentWeekBase(newBase);
    };

    // --- CORRECCIÓN CRÍTICA: loadData envuelto en useCallback con dependencia de selectedDate ---
    const loadData = useCallback(async () => {
        try {
            // Usamos selectedDate directamente aquí, y al estar en las dependencias, siempre será el valor actual
            const dateStr = selectedDate.toLocaleDateString('en-CA');

            const [habitsRes, statsRes, catRes] = await Promise.all([
                api.get(`/habits?date=${dateStr}`),
                api.get('/gamification/stats'),
                api.get('/categories')
            ]);

            setHabits(habitsRes.data);
            habitsRef.current = habitsRes.data;
            setCategories(catRes.data);

            const serverStats = statsRes.data;

            if (prevLevelRef.current === -1) {
                prevLevelRef.current = serverStats.level;
            } else if (serverStats.level > prevLevelRef.current) {
                setNewLevel(serverStats.level);
                setShowLevelUp(true);
                prevLevelRef.current = serverStats.level;
            } else if (serverStats.level < prevLevelRef.current) {
                prevLevelRef.current = serverStats.level;
            }

            setStats(serverStats);

        } catch (error) {
            console.error("Error cargando datos:", error);
        }
    }, [selectedDate]); // <--- ESTO ES CLAVE: loadData se recrea cuando cambia la fecha

    // Carga inicial y cuando cambia la fecha manualmente
    useEffect(() => {
        loadData();
    }, [loadData]);

    // --- CORRECCIÓN CRÍTICA: useFocusEffect depende de loadData ---
    // Cuando vuelves de otra pantalla, se ejecuta esto. Como loadData ahora está vinculado a la fecha correcta,
    // recargará los datos de la fecha que dejaste seleccionada, no los de hoy.
    useFocusEffect(
        useCallback(() => {
            loadData();
            setIsSelectionMode(false);
            setSelectedHabitIds([]);
        }, [loadData]) // <--- Dependencia añadida para evitar closure stale
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    };

    const filteredHabits = useMemo(() => {
        if (selectedCategory === 'all') return habits;
        return habits.filter(h => h.categories && h.categories.some(c => c.id === selectedCategory));
    }, [habits, selectedCategory]);

    const completedCount = habits.filter(h => h.todayCompleted).length;
    const totalCount = habits.length;
    const dayProgress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

    const triggerXPAnimation = (amount) => {
        if (amount <= 0) return;
        setXpValue(amount);
        setXpKey(prev => prev + 1);
        setShowXP(true);
    };

    const updateHabitEntry = async (id, completed, value) => {
        if (!isToday) return;

        const dateStr = selectedDate.toLocaleDateString('en-CA');
        try {
            const res = await api.post('/habitentries', { habitId: id, completed, value, date: dateStr });

            if (!isMountedRef.current) return;

            let xpGained = 0;
            if (completed && res.data.message) {
                const match = res.data.message.match(/\+(\d+) XP/);
                if (match) xpGained = parseInt(match[1]);
            }

            if (xpGained > 0) {
                triggerXPAnimation(xpGained);
            }

            const statsRes = await api.get('/gamification/stats');
            
            if (!isMountedRef.current) return;
            
            const updatedStats = statsRes.data;

            if (updatedStats.level > prevLevelRef.current) {
                setNewLevel(updatedStats.level);
                setTimeout(() => {
                    if (isMountedRef.current) setShowLevelUp(true);
                }, 500);
                prevLevelRef.current = updatedStats.level;
            } else if (updatedStats.level < prevLevelRef.current) {
                prevLevelRef.current = updatedStats.level;
            }

            setStats(updatedStats);
        } catch (e) { console.error(e); }
    };

    const handleToggle = useCallback((id, isNowCompleted) => {
        if (!isToday) return;

        const currentHabits = habitsRef.current;
        const index = currentHabits.findIndex(h => h.id === id);
        if (index === -1) return;

        const h = currentHabits[index];
        const updatedHabits = [...currentHabits];
        updatedHabits[index] = { ...h, todayCompleted: isNowCompleted };
        habitsRef.current = updatedHabits;

        setHabits(updatedHabits);

        if (isNowCompleted) {
            triggerConfetti();
        }

        debounceSync(id, isNowCompleted, null);
    }, [isToday, triggerConfetti, debounceSync]);

    const handleIncrement = useCallback((id, currentValFromCard, targetVal, wasCompleted) => {
        if (!isToday) return;

        const currentHabits = habitsRef.current;
        const index = currentHabits.findIndex(h => h.id === id);
        if (index === -1) return;

        const h = currentHabits[index];
        const currentVal = h.currentValue || 0;
        if (currentVal >= targetVal) return;

        const newVal = currentVal + 1;
        const isNowCompleted = newVal >= targetVal;

        const updatedHabits = [...currentHabits];
        updatedHabits[index] = { ...h, currentValue: newVal, todayCompleted: isNowCompleted };
        habitsRef.current = updatedHabits;

        setHabits(updatedHabits);

        if (isNowCompleted && !h.todayCompleted) {
            triggerConfetti();
        }

        debounceSync(id, isNowCompleted, newVal);
    }, [isToday, triggerConfetti, debounceSync]);

    const handleDecrement = useCallback((id, currentValFromCard, targetVal, wasCompleted) => {
        if (!isToday) return;

        const currentHabits = habitsRef.current;
        const index = currentHabits.findIndex(h => h.id === id);
        if (index === -1) return;

        const h = currentHabits[index];
        const currentVal = h.currentValue || 0;
        if (currentVal <= 0) return;

        const newVal = currentVal - 1;
        const isNowCompleted = newVal >= targetVal;

        const updatedHabits = [...currentHabits];
        updatedHabits[index] = { ...h, currentValue: newVal, todayCompleted: isNowCompleted };
        habitsRef.current = updatedHabits;

        setHabits(updatedHabits);

        debounceSync(id, isNowCompleted, newVal);
    }, [isToday, debounceSync]);

    const openTimer = useCallback((habit) => {
        if (!isToday) {
            Alert.alert("Modo Historial", "Solo puedes usar el cronómetro en el día actual.");
            return;
        }
        setTimerHabit(habit);
        setShowTimer(true);
    }, [isToday]);

    const handleTimerComplete = (habitId) => {
        const currentHabits = habitsRef.current;
        const index = currentHabits.findIndex(h => h.id === habitId);
        if (index === -1) return;

        const h = currentHabits[index];
        const updatedHabits = [...currentHabits];
        updatedHabits[index] = { ...h, todayCompleted: true };
        habitsRef.current = updatedHabits;

        setHabits(updatedHabits);
        triggerConfetti();
        
        debounceSync(habitId, true, null);
    };

    const handleLongPress = useCallback((habit) => {
        if (isPast) {
            Alert.alert(
                "Opciones de Habito",
                "No puedes eliminar ni editar un habito del pasado.",
                [
                    { text: "Ver Detalles", onPress: () => navigation.navigate('HabitDetails', { habitId: habit.id }) },
                    { text: "Cerrar", style: 'cancel' }
                ]
            );
            return;
        }

        if (isSelectionMode) return;

        if (!habit.isActive && habit.deletedAt) {
            Alert.alert("Archivado", "Este hábito ha sido eliminado.");
            return;
        }

        Alert.alert(
            "Opciones del Hábito",
            `¿Qué deseas hacer con "${habit.name}"?`,
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Editar",
                    onPress: () => navigation.navigate('CreateHabit', { habitId: habit.id })
                },
                {
                    text: "Eliminar",
                    style: "destructive",
                    onPress: () => confirmDeleteSingle(habit.id)
                }
            ]
        );
    }, [navigation, isSelectionMode, isPast]);

    const confirmDeleteSingle = async (id) => {
        try {
            await api.delete(`/habits/${id}`);
            const updated = habitsRef.current.filter(h => h.id !== id);
            habitsRef.current = updated;
            setHabits(updated);
        } catch (e) {
            Alert.alert("Error", "No se pudo eliminar.");
        }
    };

    const toggleSelectionMode = useCallback(() => {
        if (isPast) return;
        setIsSelectionMode(prev => !prev);
        setSelectedHabitIds([]);
    }, [isPast]);

    const handleSelectHabit = useCallback((id) => {
        setSelectedHabitIds(prev =>
            prev.includes(id) ? prev.filter(hid => hid !== id) : [...prev, id]
        );
    }, []);

    const handleBulkDelete = useCallback(() => {
        if (selectedHabitIds.length === 0) return;
        Alert.alert(
            "Eliminar Varios",
            `¿Estás seguro de eliminar ${selectedHabitIds.length} hábitos? Se guardarán en el historial pero desaparecerán de hoy en adelante.`,
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Eliminar Todo",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            const deletePromises = selectedHabitIds.map(id => api.delete(`/habits/${id}`));
                            await Promise.all(deletePromises);
                            const updated = habitsRef.current.filter(h => !selectedHabitIds.includes(h.id));
                            habitsRef.current = updated;
                            setHabits(updated);
                            setIsSelectionMode(false);
                            setSelectedHabitIds([]);
                            Alert.alert("Listo", "Hábitos eliminados correctamente.");
                        } catch (e) {
                            Alert.alert("Error", "Ocurrió un error al eliminar algunos hábitos.");
                            loadData();
                        }
                    }
                }
            ]
        );
    }, [selectedHabitIds, loadData]);

    const headerComponent = useMemo(() => {
        const levelData = getLevelProgress(stats.experience, stats.level);
        const days = ['DOM', 'LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'];
        const months = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
        const todayRealStr = new Date().toDateString();
        const selectedDateStr = selectedDate.toDateString();

        return (
            <View>
                <LinearGradient
                    colors={isDark ? ['#312E81', '#581C87'] : ['#6366F1', '#8B5CF6']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                    style={styles.headerCard}
                >
                    <View style={styles.headerTop}>
                        <View>
                            <Text style={styles.greeting}>Hola, {user?.firstName || "Héroe"}</Text>
                            <Text style={styles.rankTitle}>{getRankTitle(stats.level)}</Text>
                        </View>

                        <View style={{ flexDirection: 'row', gap: 10 }}>
                            {!isPast && (
                                <TouchableOpacity
                                    style={[styles.iconButton, { backgroundColor: isSelectionMode ? '#EF4444' : 'rgba(255,255,255,0.2)' }]}
                                    onPress={toggleSelectionMode}
                                >
                                    {isSelectionMode ? <X color="#FFF" size={20} /> : <Edit2 color="#FFF" size={20} />}
                                </TouchableOpacity>
                            )}

                            <View style={styles.coinContainer}>
                                <Text style={styles.coinText}>🪙 {stats.coins}</Text>
                            </View>
                        </View>
                    </View>

                    {isSelectionMode ? (
                        <View style={{ backgroundColor: 'rgba(0,0,0,0.2)', padding: 10, borderRadius: 8, marginBottom: 10 }}>
                            <Text style={{ color: '#FFF', textAlign: 'center', fontWeight: 'bold' }}>
                                Selecciona los hábitos que deseas eliminar
                            </Text>
                        </View>
                    ) : (
                        <>
                            <View style={styles.xpContainer}>
                                <View style={styles.xpInfo}>
                                    <View style={styles.levelBadge}>
                                        <Text style={styles.levelText}>Nv. {stats.level}</Text>
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 12 }}>
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                                            <Text style={styles.xpText}>{levelData.current} XP</Text>
                                            <Text style={styles.xpText}>{levelData.target} XP</Text>
                                        </View>
                                        <View style={styles.xpBarBg}>
                                            <View style={[styles.xpBarFill, { width: `${levelData.percent}%` }]} />
                                        </View>
                                    </View>
                                </View>
                            </View>

                            <View style={styles.streakContainer}>
                                <Flame color="#FBBF24" fill="#FBBF24" size={20} />
                                <Text style={styles.streakText}>{stats.totalStreak} Días Racha Perfecta</Text>
                            </View>
                        </>
                    )}
                </LinearGradient>

                <View style={styles.calendarContainer}>
                    <TouchableOpacity onPress={() => changeWeek(-1)} style={styles.arrowBtn}>
                        <ChevronLeft color={colors.textSecondary} size={24} />
                    </TouchableOpacity>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
                        {calendarDays.map(date => {
                            const isSelected = date.toDateString() === selectedDateStr;
                            const isTodayReal = date.toDateString() === todayRealStr;
                            return (
                                <TouchableOpacity
                                    key={date.toISOString()}
                                    onPress={() => setSelectedDate(date)}
                                    style={{
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        paddingVertical: 4,
                                        paddingHorizontal: 8,
                                        backgroundColor: isSelected ? colors.primary : colors.card,
                                        borderRadius: 10,
                                        marginRight: 6,
                                        borderWidth: 1,
                                        borderColor: isSelected ? colors.primary : colors.border,
                                        minWidth: 50,
                                        height: 60
                                    }}
                                >
                                    <Text style={{ fontSize: 9, fontWeight: 'bold', color: isSelected ? '#FFF' : colors.textSecondary, marginBottom: 0 }}>
                                        {days[date.getDay()]}
                                    </Text>
                                    <Text style={{ fontSize: 18, fontWeight: 'bold', color: isSelected ? '#FFF' : colors.text, lineHeight: 22 }}>
                                        {date.getDate()}
                                    </Text>
                                    <Text style={{ fontSize: 8, fontWeight: '600', color: isSelected ? 'rgba(255,255,255,0.8)' : colors.textSecondary, marginTop: -2 }}>
                                        {months[date.getMonth()]}
                                    </Text>
                                    {isTodayReal && <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: isSelected ? '#FFF' : colors.primary, marginTop: 2 }} />}
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>

                    <TouchableOpacity onPress={() => changeWeek(1)} style={styles.arrowBtn}>
                        <ChevronRight color={colors.textSecondary} size={24} />
                    </TouchableOpacity>
                </View>

                {totalCount > 0 && !isSelectionMode && (
                    <View style={{ marginBottom: 20 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                            <Text style={[styles.sectionTitleSmall, { color: colors.textSecondary }]}>
                                PROGRESO {selectedDate.toLocaleDateString().slice(0, 5)}
                            </Text>
                            <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{Math.round(dayProgress)}%</Text>
                        </View>
                        <View style={{ height: 8, backgroundColor: colors.border, borderRadius: 4 }}>
                            <View style={{ height: '100%', backgroundColor: dayProgress === 100 ? colors.success : colors.primary, borderRadius: 4, width: `${dayProgress}%` }} />
                        </View>
                    </View>
                )}

                <View style={{ marginBottom: 20 }}>
                    <FlatList
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        data={[{ id: 'all', name: 'Todas' }, ...categories]}
                        keyExtractor={item => item.id.toString()}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={[
                                    styles.filterChip,
                                    {
                                        backgroundColor: selectedCategory === item.id ? (item.color || colors.primary) : colors.card,
                                        borderColor: selectedCategory === item.id ? 'transparent' : colors.border
                                    }
                                ]}
                                onPress={() => setSelectedCategory(item.id)}
                            >
                                <Text style={{
                                    color: selectedCategory === item.id ? '#FFF' : colors.text,
                                    fontWeight: selectedCategory === item.id ? 'bold' : 'normal'
                                }}>
                                    {item.name}
                                </Text>
                            </TouchableOpacity>
                        )}
                    />
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                        {isToday ? "Misiones de Hoy" : `Misiones del dia ${selectedDate.getDate()}`}
                    </Text>
                    <View style={{ backgroundColor: colors.card, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>
                        <Text style={{ color: colors.textSecondary, fontWeight: 'bold' }}>{completedCount}/{habits.length}</Text>
                    </View>
                </View>
            </View>
        );
    }, [isDark, colors, user, stats, isPast, isSelectionMode, calendarDays, selectedDate, totalCount, dayProgress, categories, selectedCategory, completedCount, habits.length, isToday, toggleSelectionMode]);

    const renderItem = useCallback(({ item }) => (
        <HabitCard
            habit={item}
            onToggle={handleToggle}
            onIncrement={handleIncrement}
            onDecrement={handleDecrement}
            onLongPress={handleLongPress}
            onPlayTimer={openTimer}
            disabled={!isToday && !isSelectionMode}
            selectionMode={isSelectionMode}
            isSelected={selectedHabitIds.includes(item.id)}
            onSelect={handleSelectHabit}
        />
    ), [handleToggle, handleIncrement, handleDecrement, handleLongPress, openTimer, isToday, isSelectionMode, selectedHabitIds, handleSelectHabit]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

            {showXP && (
                <XPFloatingText
                    key={xpKey}
                    visible={true}
                    value={xpValue}
                    onAnimationEnd={() => setShowXP(false)}
                />
            )}

            <LevelUpModal visible={showLevelUp} newLevel={newLevel} onClose={() => setShowLevelUp(false)} />

            <HabitTimerModal
                visible={showTimer}
                habit={timerHabit}
                onClose={() => setShowTimer(false)}
                onComplete={handleTimerComplete}
            />

            <FlatList
                data={filteredHabits}
                keyExtractor={item => item.id.toString()}
                renderItem={renderItem}
                ListHeaderComponent={headerComponent}
                ListEmptyComponent={() => (
                    <View style={{ alignItems: 'center', marginTop: 40, opacity: 0.6 }}>
                        <Filter color={colors.textSecondary} size={48} />
                        <Text style={{ color: colors.text, marginTop: 16 }}>
                            {isPast ? "No había hábitos activos ese día." : "No hay hábitos registrados."}
                        </Text>
                    </View>
                )}
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
                initialNumToRender={10}
                maxToRenderPerBatch={10}
                windowSize={5}
                removeClippedSubviews={true}
            />

            {!isSelectionMode && (
                <TouchableOpacity
                    style={[styles.fab, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
                    onPress={() => navigation.navigate('CreateHabit')}
                >
                    <Plus color="#FFF" size={32} />
                </TouchableOpacity>
            )}

            {isSelectionMode && selectedHabitIds.length > 0 && (
                <View style={styles.bulkDeleteContainer}>
                    <TouchableOpacity
                        style={[styles.bulkDeleteBtn, { backgroundColor: '#EF4444' }]}
                        onPress={handleBulkDelete}
                    >
                        <Trash2 color="#FFF" size={24} />
                        <Text style={styles.bulkDeleteText}>Eliminar ({selectedHabitIds.length})</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Confetti Cannon */}
            {showConfetti && (
                <ConfettiCannon
                    count={50}
                    origin={{ x: width / 2, y: -20 }}
                    autoStart={true}
                    fadeOut={true}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { padding: 20, paddingBottom: 100 },
    headerCard: { padding: 20, borderRadius: 24, marginBottom: 24, elevation: 8, shadowColor: '#6366F1', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { height: 4, width: 0 } },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
    greeting: { color: '#FFF', fontSize: 22, fontWeight: 'bold' },
    rankTitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 2 },
    coinContainer: { backgroundColor: 'rgba(0,0,0,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    coinText: { color: '#FBBF24', fontWeight: 'bold' },
    iconButton: { padding: 8, borderRadius: 12, marginRight: 8 },

    xpContainer: { marginBottom: 16 },
    xpInfo: { flexDirection: 'row', alignItems: 'center' },
    levelBadge: { backgroundColor: '#FFF', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
    levelText: { color: '#4F46E5', fontWeight: 'bold', fontSize: 16 },
    xpText: { color: '#FFF', fontSize: 10, fontWeight: '600' },
    xpBarBg: { height: 8, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 4 },
    xpBarFill: { height: '100%', backgroundColor: '#FACC15', borderRadius: 4 },

    streakContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, gap: 6 },
    streakText: { color: '#FFF', fontWeight: 'bold', fontSize: 12 },

    calendarContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    arrowBtn: { padding: 4 },

    sectionTitleSmall: { fontSize: 12, fontWeight: 'bold', letterSpacing: 1 },
    filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, marginRight: 8 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    sectionTitle: { fontSize: 20, fontWeight: 'bold' },

    fab: {
        position: 'absolute', bottom: 24, right: 24,
        width: 60, height: 60, borderRadius: 30,
        justifyContent: 'center', alignItems: 'center',
        elevation: 5, shadowOpacity: 0.3, shadowRadius: 5
    },

    bulkDeleteContainer: {
        position: 'absolute', bottom: 20, left: 20, right: 20,
        alignItems: 'center'
    },
    bulkDeleteBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 15, paddingHorizontal: 30, borderRadius: 30,
        elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4
    },
    bulkDeleteText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, marginLeft: 10 }
});