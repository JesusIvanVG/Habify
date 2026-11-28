import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Check, Flame, Plus, Minus, Circle, CheckCircle2, Play, Clock, Lock } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';

const HabitCard = memo(({
  habit,
  onToggle,
  onIncrement,
  onDecrement,
  onLongPress,
  onPlayTimer,
  disabled = false,
  selectionMode = false,
  isSelected = false,
  onSelect
}) => {
  const { theme } = useTheme();
  const colors = theme.colors;
  const navigation = useNavigation();


  const isQuantifiable = habit.type === 1;
  const isTimer = habit.type === 2;

  const isCompleted = habit.todayCompleted;
  const current = habit.currentValue || 0;
  const target = habit.targetValue || 1;
  const habitColor = habit.color || colors.primary;
  const category = habit.categories && habit.categories.length > 0 ? habit.categories[0] : null;

  const isMaxed = current >= target;

  const cardStyle = [
    styles.card,
    {
      backgroundColor: isCompleted
        ? (theme.dark ? '#111827' : `${habitColor}15`)
        : colors.card,

      borderColor: isSelected ? colors.primary : (isCompleted ? habitColor : colors.border),
      borderWidth: isSelected ? 2 : 1,
      borderLeftWidth: isSelected ? 2 : 5,
      borderLeftColor: isSelected ? colors.primary : habitColor,
      elevation: isCompleted ? 0 : 2,
      shadowColor: "#000",
      shadowOpacity: isCompleted ? 0 : 0.1,

      // Si está deshabilitado (historial), lo hacemos un poco más opaco pero visible
      opacity: disabled ? 0.7 : (isCompleted ? 0.85 : 1)
    }
  ];

  const iconBgColor = isCompleted
    ? (theme.dark ? `${habitColor}30` : `${habitColor}20`)
    : (theme.dark ? 'rgba(255,255,255,0.05)' : '#F3F4F6');

  const handleMainPress = () => {
    if (selectionMode) {
      onSelect(habit.id);
    } else {
      navigation.navigate('HabitDetails', { habitId: habit.id });
    }
  };

  const handleTogglePress = () => {
    if (!disabled && !selectionMode) {
      onToggle(habit.id, !isCompleted);
    }
  }

  const handleIncPress = () => {
    if (!disabled && !selectionMode && !isMaxed) {
      onIncrement(habit.id, current, target, isCompleted);
    }
  }

  const handleDecPress = () => !disabled && !selectionMode && onDecrement(habit.id, current, target, isCompleted);
  const handlePlayPress = () => !disabled && !selectionMode && onPlayTimer(habit);
  const handleLongPress = () => {
    if (!disabled && !selectionMode && onLongPress) {
      onLongPress(habit);
    }
  };

  return (
    <TouchableOpacity
      style={cardStyle}
      onPress={handleMainPress}
      onLongPress={handleLongPress}
      delayLongPress={500}
      activeOpacity={0.7}
    >
      <View style={styles.row}>

        {/* ZONA IZQUIERDA */}
        <View style={styles.detailsTouchArea}>
          {selectionMode ? (
            <View style={{ marginRight: 12, marginLeft: 4 }}>
              {isSelected ? (
                <CheckCircle2 color={colors.primary} size={24} fill={colors.card} />
              ) : (
                <Circle color={colors.textSecondary} size={24} />
              )}
            </View>
          ) : (
            <View style={[styles.iconBox, { backgroundColor: iconBgColor }]}>
              {disabled ? (
                // Si está en el pasado/deshabilitado y fue borrado, mostramos un candado o el icono normal
                habit.isActive ? <Text style={{ fontSize: 24 }}>{habit.icon || "🌟"}</Text> : <Text style={{ fontSize: 24 }}>🗑️</Text>
              ) : (
                <Text style={{ fontSize: 24 }}>{habit.icon || "🌟"}</Text>
              )}
            </View>
          )}

          <View style={styles.content}>
            {category && (
              <View style={[styles.categoryTag, { backgroundColor: category.color + '20' }]}>
                <Text style={{ color: category.color, fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' }}>
                  {category.name}
                </Text>
              </View>
            )}
            <Text style={[
              styles.title,
              {
                color: isCompleted ? colors.textSecondary : colors.text,
                textDecorationLine: isCompleted ? 'line-through' : 'none'
              }
            ]}>
              {habit.name}
            </Text>
            {!selectionMode && (
              <View style={styles.streakRow}>
                <Flame size={14} color={habit.currentStreak > 0 ? habitColor : colors.textSecondary} />
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {habit.currentStreak} días racha
                </Text>
                {isTimer && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 8 }}>
                    <Clock size={12} color={colors.textSecondary} style={{ marginRight: 2 }} />
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{target} min</Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>

        {/* ZONA DERECHA: CONTROLES */}
        {!selectionMode && (
          <View style={styles.actionArea}>

            {/* Si está DISABLED (pasado), mostramos un candado o simplemente el estado estático */}
            {disabled ? (
              isCompleted ? (
                <View style={[styles.checkBox, { backgroundColor: habitColor, borderColor: habitColor }]}>
                  <Check size={16} color="#FFF" strokeWidth={3} />
                </View>
              ) : (
                // Candado discreto para indicar que no se puede tocar
                <Lock size={20} color={colors.border} />
              )
            ) : (
              // CONTROLES ACTIVOS (Igual que antes)
              <>
                {isCompleted ? (
                  <TouchableOpacity
                    style={[styles.checkBox, { borderColor: habitColor, backgroundColor: habitColor }]}
                    onPress={handleTogglePress}
                    disabled={disabled}
                  >
                    <Check size={16} color="#FFF" strokeWidth={3} />
                  </TouchableOpacity>
                ) : (
                  <>
                    {isTimer ? (
                      <TouchableOpacity
                        style={[styles.playButton, { backgroundColor: habitColor }]}
                        onPress={handlePlayPress}
                        disabled={disabled}
                      >
                        <Play size={18} color="#FFF" fill="#FFF" style={{ marginLeft: 2 }} />
                      </TouchableOpacity>
                    ) : isQuantifiable ? (
                      <View style={styles.counterRow}>
                        <TouchableOpacity onPress={handleDecPress} style={[styles.miniBtn, { backgroundColor: theme.dark ? '#374151' : '#F3F4F6' }]} disabled={disabled}>
                          <Minus size={14} color={colors.text} />
                        </TouchableOpacity>
                        <View style={{ alignItems: 'center', minWidth: 40 }}>
                          <Text style={[styles.counterVal, { color: colors.text }]}>
                            {current}<Text style={{ fontSize: 10, color: colors.textSecondary }}>/{target}</Text>
                          </Text>
                        </View>
                        <TouchableOpacity onPress={handleIncPress} style={[styles.miniBtn, { backgroundColor: habitColor }]} disabled={disabled || isMaxed}>
                          <Plus size={14} color="#FFF" />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={[styles.checkBox, { borderColor: colors.border }]}
                        onPress={handleTogglePress}
                        disabled={disabled}
                      >
                      </TouchableOpacity>
                    )}
                  </>
                )}
              </>
            )}
          </View>
        )}
      </View>

      {/* Barra de progreso */}
      {!selectionMode && isQuantifiable && (
        <View style={{ height: 4, backgroundColor: theme.dark ? '#374151' : '#F3F4F6', width: '100%', borderBottomLeftRadius: 20, borderBottomRightRadius: 20, overflow: 'hidden', marginTop: 12 }}>
          <View style={{ height: '100%', backgroundColor: habitColor, width: `${Math.min((current / target) * 100, 100)}%` }} />
        </View>
      )}
    </TouchableOpacity>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.habit.id === nextProps.habit.id &&
    prevProps.habit.todayCompleted === nextProps.habit.todayCompleted &&
    prevProps.habit.currentValue === nextProps.habit.currentValue &&
    prevProps.habit.currentStreak === nextProps.habit.currentStreak &&
    prevProps.habit.name === nextProps.habit.name &&
    prevProps.habit.color === nextProps.habit.color &&
    prevProps.habit.type === nextProps.habit.type &&
    prevProps.disabled === nextProps.disabled && // Importante
    prevProps.selectionMode === nextProps.selectionMode &&
    prevProps.isSelected === nextProps.isSelected
  );
});

export default HabitCard;

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, shadowOffset: { width: 0, height: 2 }, shadowRadius: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detailsTouchArea: { flex: 1, flexDirection: 'row', alignItems: 'center', marginRight: 10 },
  iconBox: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  content: { flex: 1, justifyContent: 'center' },
  categoryTag: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginBottom: 4 },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  subtitle: { fontSize: 12, fontWeight: '500' },
  actionArea: { alignItems: 'flex-end' },
  checkBox: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  playButton: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', elevation: 3 },
  counterRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  miniBtn: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  counterVal: { fontSize: 14, fontWeight: 'bold' },
});