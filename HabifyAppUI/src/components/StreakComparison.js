import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const StreakComparison = ({ current, best, colors }) => {
    // Evitar división por cero
    const maxVal = Math.max(best, 1); 
    const currentPercent = (current / maxVal) * 100;

    return (
        <View style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text }]}>
                Duelo de Rachas ⚔️
            </Text>
            
            {/* Barra Racha Actual */}
            <View style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Racha Actual</Text>
                    <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{current} días</Text>
                </View>
                <View style={{ height: 10, backgroundColor: colors.border, borderRadius: 5 }}>
                    <View style={{ height: '100%', width: `${currentPercent}%`, backgroundColor: colors.primary, borderRadius: 5 }} />
                </View>
            </View>

            {/* Barra Mejor Racha */}
            <View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Mejor Histórica</Text>
                    <Text style={{ color: '#F59E0B', fontWeight: 'bold' }}>{best} días</Text>
                </View>
                <View style={{ height: 10, backgroundColor: colors.border, borderRadius: 5 }}>
                    <View style={{ height: '100%', width: '100%', backgroundColor: '#F59E0B', borderRadius: 5 }} />
                </View>
            </View>

            {current >= best && best > 0 && (
                <Text style={{ marginTop: 12, color: colors.success, fontWeight: 'bold', textAlign: 'center' }}>
                    ¡NUEVO RÉCORD! 🎉
                </Text>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { padding: 20, borderRadius: 16, marginBottom: 20, elevation: 2, borderWidth: 1 },
    title: { fontWeight: 'bold', fontSize: 16, marginBottom: 16 }
});

export default StreakComparison;