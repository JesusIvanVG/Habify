// Títulos de Rango basados en el nivel
export const getRankTitle = (level) => {
    const lvl = level || 1;
    if (lvl < 5) return "Novato de Hábitos";
    if (lvl < 10) return "Aprendiz Constante";
    if (lvl < 20) return "Discípulo de la Disciplina";
    if (lvl < 30) return "Guerrero de la Rutina";
    if (lvl < 50) return "Maestro de Hábitos";
    return "Leyenda Viviente";
};

export const getLevelColor = (level) => {
    const lvl = level || 1;
    if (lvl < 5) return "#6B7280"; // Gris
    if (lvl < 10) return "#3B82F6"; // Azul
    if (lvl < 20) return "#8B5CF6"; // Violeta
    if (lvl < 30) return "#F59E0B"; // Dorado
    if (lvl < 50) return "#EF4444"; // Rojo
    return "#10B981"; // Esmeralda
};

// --- LÓGICA DE PROGRESIÓN (SOFT CAP) ---
// Debe ser IDÉNTICA al Backend (GamificationService.cs)

// XP necesaria para completar el nivel actual y pasar al siguiente
export const getXpRequirementForLevel = (level) => {
    if (level < 5) {
        // Fórmula Cuadrática Suave: 100 + (L * 50) + (L^2 * 10)
        // Lvl 1 -> 160 XP
        // Lvl 2 -> 240 XP
        // Lvl 3 -> 340 XP
        // Lvl 4 -> 460 XP
        return 100 + (level * 50) + (level * level * 10);
    } else {
        // Lineal Regularizada desde nivel 5
        return 600 + ((level - 5) * 100);
    }
};

// Calcula el progreso visual para las barras
export const getLevelProgress = (totalExperience, currentLevel) => {
    // 1. Calcular XP acumulada necesaria para haber llegado al nivel actual (El "Piso")
    let xpFloor = 0;
    for (let i = 1; i < currentLevel; i++) {
        xpFloor += getXpRequirementForLevel(i);
    }

    // 2. Calcular la XP meta del nivel actual (El "Techo")
    const xpRequiredForNext = getXpRequirementForLevel(currentLevel);
    const xpCeiling = xpFloor + xpRequiredForNext;
    
    // 3. Calcular dónde está el usuario dentro de este rango
    // Si totalExperience es menor que el piso (bug de sincronización), lo forzamos a 0
    const currentXpInLevel = Math.max(0, totalExperience - xpFloor);
    
    // Protección visual: No mostrar más del 100% si el backend aún no subió el nivel
    const visualXp = Math.min(currentXpInLevel, xpRequiredForNext);

    const percent = (visualXp / xpRequiredForNext) * 100;

    return {
        percent: Math.min(Math.max(percent, 0), 100),
        current: Math.floor(visualXp),      // XP ganada en este nivel
        target: Math.floor(xpRequiredForNext), // Meta para subir
        total: totalExperience // XP Total histórica
    };
};