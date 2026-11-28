import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, Dimensions, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Trophy, Flame, Target, Calendar, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { BarChart } from 'react-native-chart-kit'; 
import api from '../api/api';
import { useTheme } from '../context/ThemeContext';
import { getLevelProgress } from '../utils/GamificationUtils';

const SCREEN_WIDTH = Dimensions.get('window').width;

// --- COMPONENTE CALENDARIO INTERACTIVO ---
const CalendarHeatmap = React.memo(({ data, currentDate, onPrevMonth, onNextMonth }) => {
  const { theme, isDark } = useTheme();
  const colors = theme.colors;

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-11

  // Nombres de meses y días
  const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const dayHeaders = ["L", "M", "M", "J", "V", "S", "D"];

  // Lógica de días
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayObj = new Date(year, month, 1);
  let startDay = firstDayObj.getDay(); // 0 = Domingo, 1 = Lunes
  
  // Ajustar para que la semana empiece en Lunes (0) en vez de Domingo
  // Domingo (0) pasa a ser 6, Lunes (1) pasa a ser 0
  startDay = startDay === 0 ? 6 : startDay - 1;

  // Generar array de días para el grid (Memoizado)
  const daysArray = React.useMemo(() => {
    const days = [];
    // Relleno inicial vacío
    for (let i = 0; i < startDay; i++) {
      days.push(null);
    }
    // Días reales
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    return days;
  }, [startDay, daysInMonth]);

  // Mapa hash O(1) de datos del mes (Memoizado)
  const dataMap = React.useMemo(() => {
    const map = {};
    if (data) {
      data.forEach(d => {
        map[d.date] = d;
      });
    }
    return map;
  }, [data]);

  const getColor = (intensity) => {
    // Si no hay datos (0), color de fondo suave. Si hay, escala de verdes.
    if (!intensity || intensity === 0) return isDark ? '#374151' : '#E5E7EB';
    if (intensity < 0.4) return '#065F46'; // Verde oscuro
    if (intensity < 0.7) return '#10B981'; // Verde medio
    return '#34D399'; // Verde brillante
  };

  const getDayData = (day) => {
    if (!day) return null;
    // Formato YYYY-MM-DD local
    const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    return dataMap[dateStr] || null;
  };

  return (
    <View style={styles.calendarContainer}>
        {/* Cabecera del Calendario */}
        <View style={styles.calendarHeader}>
            <TouchableOpacity onPress={onPrevMonth} style={styles.navBtn}>
                <ChevronLeft size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.monthTitle, { color: colors.text }]}>
                {monthNames[month]} {year}
            </Text>
            <TouchableOpacity onPress={onNextMonth} style={styles.navBtn}>
                <ChevronRight size={24} color={colors.text} />
            </TouchableOpacity>
        </View>

        {/* Días de la semana */}
        <View style={styles.weekRow}>
            {dayHeaders.map((d, i) => (
                <Text key={i} style={[styles.dayHeader, { color: colors.textSecondary }]}>{d}</Text>
            ))}
        </View>

        {/* Grid de días */}
        <View style={styles.daysGrid}>
            {daysArray.map((day, index) => {
                const dayData = getDayData(day);
                const intensity = dayData ? dayData.intensity : 0;
                
                return (
                    <View key={index} style={styles.dayCellWrapper}>
                        {day && (
                            <View style={[styles.dayCell, { backgroundColor: getColor(intensity) }]}>
                                <Text style={[
                                    styles.dayText, 
                                    { color: intensity > 0.4 ? '#FFF' : colors.text } // Texto blanco si el fondo es oscuro
                                ]}>
                                    {day}
                                </Text>
                            </View>
                        )}
                    </View>
                );
            })}
        </View>
    </View>
  );
});

export default function StatsScreen() {
  const { theme, isDark } = useTheme(); // <--- CORRECCIÓN AQUÍ: Agregado isDark
  const colors = theme.colors;
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [heatmapData, setHeatmapData] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]); 
  const [achievements, setAchievements] = useState([]);
  
  // Estado para la navegación del calendario
  const [currentCalendarDate, setCurrentCalendarDate] = useState(new Date());

  const loadData = async () => {
    try {
      // Cargamos el año correspondiente a la fecha que el usuario está viendo en el calendario
      const year = currentCalendarDate.getFullYear();
      
      const [statsRes, heatmapRes, achievementsRes, weeklyRes] = await Promise.all([
        api.get('/gamification/stats'),
        api.get(`/statistics/heatmap/${year}`),
        api.get('/gamification/achievements'),
        api.get('/statistics/weekly') 
      ]);
      
      setStats(statsRes.data || {});
      setHeatmapData(heatmapRes.data || []);
      setAchievements(achievementsRes.data || []);
      setWeeklyData(weeklyRes.data || []);

    } catch (error) {
      console.error("Error cargando estadísticas:", error);
    } finally {
      setLoading(false);
    }
  };

  // Cargar datos al inicio o si cambia el AÑO del calendario
  useEffect(() => {
      loadData();
  }, [currentCalendarDate.getFullYear()]); 

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handlePrevMonth = useCallback(() => {
      setCurrentCalendarDate(prevDate => {
          const newDate = new Date(prevDate);
          newDate.setMonth(newDate.getMonth() - 1);
          return newDate;
      });
  }, []);

  const handleNextMonth = useCallback(() => {
      setCurrentCalendarDate(prevDate => {
          const newDate = new Date(prevDate);
          newDate.setMonth(newDate.getMonth() + 1);
          return newDate;
      });
  }, []);
  // Formatear etiquetas y datos de gráfica de forma memoizada
  const chartData = React.useMemo(() => {
    const labels = weeklyData.map(d => {
      const date = new Date(d.statDate);
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      return `${day}/${month}`;
    });
    const finalLabels = labels.length > 0 ? labels : ["L", "M", "M", "J", "V", "S", "D"];
    const dataPoints = weeklyData.length > 0 ? weeklyData.map(d => d.completionRate || 0) : [0, 0, 0, 0, 0, 0, 0];

    return {
      labels: finalLabels,
      datasets: [
        {
          data: dataPoints
        }
      ]
    };
  }, [weeklyData]);

  if (loading && !stats) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const safeStats = stats || { level: 1, experience: 0, totalStreak: 0 };
  const safeHeatmap = heatmapData || [];
  const safeAchievements = achievements || [];

  const levelData = getLevelProgress(safeStats.experience, safeStats.level);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} />}>
        
        <Text style={[styles.screenTitle, { color: colors.text }]}>Tu Progreso</Text>

        {/* Tarjeta Nivel */}
        <LinearGradient 
          colors={['#4F46E5', '#7C3AED']} 
          start={{x: 0, y: 0}} end={{x: 1, y: 1}}
          style={styles.levelCard}
        >
            <View style={styles.levelInfo}>
                <View>
                    <Text style={styles.levelLabel}>NIVEL ACTUAL</Text>
                    <Text style={styles.levelNumber}>{safeStats.level}</Text>
                </View>
                <Trophy size={40} color="#FBBF24" />
            </View>
            <View style={styles.xpRow}>
                <Text style={styles.xpText}>{levelData.current} XP</Text>
                <Text style={styles.xpText}>Siguiente: {levelData.target} XP</Text>
            </View>
            <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${levelData.percent}%` }]} />
            </View>
        </LinearGradient>

        {/* GRÁFICA SEMANAL */}
        <View style={[styles.sectionContainer, { backgroundColor: colors.card, marginBottom: 20 }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Rendimiento Semanal (%)</Text>
            <BarChart
                data={chartData}
                width={SCREEN_WIDTH - 40} 
                height={220}
                yAxisLabel=""
                yAxisSuffix="%"
                chartConfig={{
                    backgroundColor: colors.card,
                    backgroundGradientFrom: colors.card,
                    backgroundGradientTo: colors.card,
                    decimalPlaces: 0,
                    color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`, 
                    labelColor: (opacity = 1) => colors.textSecondary,
                    barPercentage: 0.5,
                    propsForLabels: { fontSize: 10 }
                }}
                style={{ marginVertical: 8, borderRadius: 16 }}
                fromZero
                showValuesOnTopOfBars
            />
        </View>

        {/* Grid Stats */}
        <View style={styles.statsGrid}>
            <View style={[styles.statBox, { backgroundColor: colors.card }]}>
                <Flame color="#F59E0B" size={24} />
                <Text style={[styles.statValue, { color: colors.text }]}>{safeStats.totalStreak}</Text>
                <Text style={styles.statLabel}>Racha Máx.</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: colors.card }]}>
                <Target color="#10B981" size={24} />
                <Text style={[styles.statValue, { color: colors.text }]}>{safeHeatmap.reduce((acc, curr) => acc + curr.count, 0)}</Text>
                <Text style={styles.statLabel}>Completados</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: colors.card }]}>
                <Calendar color="#3B82F6" size={24} />
                <Text style={[styles.statValue, { color: colors.text }]}>{safeHeatmap.length}</Text>
                <Text style={styles.statLabel}>Días Activo</Text>
            </View>
        </View>

        {/* CALENDARIO DE CONSISTENCIA (HEATMAP MENSUAL) */}
        <View style={[styles.sectionContainer, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Consistencia Mensual</Text>
            <CalendarHeatmap 
                data={safeHeatmap} 
                currentDate={currentCalendarDate}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
            />
            
            {/* Leyenda */}
            <View style={styles.heatmapLegend}>
                <Text style={{color: colors.textSecondary, fontSize: 10}}>Menos</Text>
                <View style={{flexDirection: 'row', gap: 4}}>
                    <View style={[styles.legendBox, {backgroundColor: isDark ? '#374151' : '#E5E7EB'}]} />
                    <View style={[styles.legendBox, {backgroundColor: '#065F46'}]} />
                    <View style={[styles.legendBox, {backgroundColor: '#10B981'}]} />
                    <View style={[styles.legendBox, {backgroundColor: '#34D399'}]} />
                </View>
                <Text style={{color: colors.textSecondary, fontSize: 10}}>Más</Text>
            </View>
        </View>

        <Text style={[styles.screenTitle, { color: colors.text, fontSize: 20, marginTop: 20 }]}>Logros Desbloqueados</Text>
        {safeAchievements.filter(a => a.isUnlocked).length === 0 ? (
            <Text style={{color: colors.textSecondary, fontStyle: 'italic'}}>Aún no tienes logros. ¡Sigue así!</Text>
        ) : (
            safeAchievements.filter(a => a.isUnlocked).map((achievement, idx) => (
                <View 
                    key={achievement.id ? achievement.id.toString() : `ach-${idx}`} 
                    style={[styles.achievementRow, { backgroundColor: colors.card }]}
                >
                    <Text style={{fontSize: 24}}>{achievement.icon}</Text>
                    <View style={{marginLeft: 12, flex: 1}}>
                        <Text style={[styles.achieveName, { color: colors.text }]}>{achievement.name}</Text>
                        <Text style={{color: colors.textSecondary, fontSize: 12}}>{achievement.description}</Text>
                    </View>
                </View>
            ))
        )}
        
        <View style={{height: 40}} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20 },
  screenTitle: { fontSize: 24, fontWeight: 'bold', marginBottom: 16 },
  levelCard: { padding: 20, borderRadius: 20, marginBottom: 20 },
  levelInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  levelLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: 'bold', letterSpacing: 1 },
  levelNumber: { color: '#FFF', fontSize: 42, fontWeight: '900' },
  xpRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, marginBottom: 6 },
  xpText: { color: '#FFF', fontSize: 12, fontWeight: '600' },
  progressBarBg: { height: 8, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 4 },
  progressBarFill: { height: '100%', backgroundColor: '#FACC15', borderRadius: 4 },
  statsGrid: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  statBox: { flex: 1, padding: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  statValue: { fontSize: 20, fontWeight: 'bold', marginTop: 8 },
  statLabel: { fontSize: 12, color: '#9CA3AF' },
  sectionContainer: { padding: 16, borderRadius: 16, elevation: 2 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  
  // Estilos del Calendario
  calendarContainer: { width: '100%' },
  calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  navBtn: { padding: 8 },
  monthTitle: { fontSize: 16, fontWeight: 'bold', textTransform: 'capitalize' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  dayHeader: { width: (SCREEN_WIDTH - 80) / 7, textAlign: 'center', fontWeight: 'bold', fontSize: 12 },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCellWrapper: { width: (SCREEN_WIDTH - 80) / 7, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  dayCell: { width: '85%', height: '85%', borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: 12, fontWeight: '600' },

  heatmapLegend: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 12 },
  legendBox: { width: 10, height: 10, borderRadius: 2 },
  achievementRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, marginBottom: 8, borderLeftWidth: 4 },
  achieveName: { fontWeight: 'bold', fontSize: 14 },
});