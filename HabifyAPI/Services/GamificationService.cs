using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using HabifyAPI.Data;
using HabifyAPI.Models;
using System;
using System.Linq;
using System.Threading.Tasks;
using System.Collections.Generic;

namespace HabifyAPI.Services
{
    public class GamificationService : IGamificationService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<GamificationService> _logger;

        public GamificationService(ApplicationDbContext context, ILogger<GamificationService> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task<int> CalculateXpForHabitCompletion(int habitId, bool allHabitsCompleted)
        {
            var result = await CalculateRewardsAsync(habitId, allHabitsCompleted);
            return result.xp;
        }

        public async Task<(int xp, int coins, string bonusMsg)> CalculateRewardsAsync(int habitId, bool isPerfectDay)
        {
            var habit = await _context.Habits.FindAsync(habitId);
            if (habit == null) return (0, 0, "");

            var schedule = await _context.HabitSchedules.FirstOrDefaultAsync(s => s.HabitId == habitId);
            bool isReminder = schedule != null && schedule.Type == ScheduleType.SpecificDates;

            var (baseXp, baseCoins) = DetermineDifficultyRewards(habit.Name, habit.Description, isReminder);
            
            int totalXp = baseXp;
            int totalCoins = baseCoins;
            string message = "";

            if (habit.CurrentStreak >= 5) 
            {
                totalXp += 5; 
                message = " (+Racha)";
            }

            if (isPerfectDay)
            {
                var activeHabitsCount = await _context.Habits.CountAsync(h => h.UserId == habit.UserId && h.IsActive);
                int perfectBonus = activeHabitsCount * 5;
                if (perfectBonus > 75) perfectBonus = 75;

                if (perfectBonus > 0)
                {
                    totalXp += perfectBonus;
                    totalCoins += 10; 
                    message += $" ¡DÍA PERFECTO! (+{perfectBonus} XP)";
                }
            }

            return (totalXp, totalCoins, message);
        }

        private (int xp, int coins) DetermineDifficultyRewards(string name, string description, bool isReminder)
        {
            if (isReminder) return (5, 1);

            string text = (name + " " + (description ?? "")).ToLower();

            string[] hardKeywords = { "gimnasio", "gym", "ejercicio", "workout", "correr", "run", "maraton", "estudiar", "study", "leer", "read", "tesis", "proyecto", "trabajo", "ahorrar", "programar", "code", "crossfit", "idioma", "ingles" };
            string[] easyKeywords = { "agua", "water", "caminar", "walk", "meditar", "meditate", "respirar", "breathe", "vitamina", "pastilla", "medicina", "tender cama", "bed", "diente", "floss", "hilo dental", "crema", "sunscreen" };

            if (hardKeywords.Any(k => text.Contains(k))) return (15, 5);
            if (easyKeywords.Any(k => text.Contains(k))) return (5, 1);

            return (10, 3);
        }

        public async Task UpdateUserStats(int userId, int xpChange, int coinsChange)
        {
            var userStats = await _context.UserStats.FirstOrDefaultAsync(us => us.UserId == userId);

            if (userStats == null)
            {
                userStats = new UserStats { UserId = userId };
                _context.UserStats.Add(userStats);
            }

            userStats.Experience += xpChange;
            userStats.Coins += coinsChange;

            if (userStats.Experience < 0) userStats.Experience = 0;
            if (userStats.Coins < 0) userStats.Coins = 0;

            userStats.LastActivity = DateTime.UtcNow;

            // Recalculamos el nivel basado en la experiencia total acumulada
            int calculatedLevel = CalculateLevelFromTotalXp(userStats.Experience);

            if (calculatedLevel != userStats.Level)
            {
                if (calculatedLevel > userStats.Level)
                {
                    _logger.LogInformation($"Usuario {userId} subió al nivel {calculatedLevel}");
                    userStats.Coins += 50; 
                }
                userStats.Level = calculatedLevel;
            }

            await _context.SaveChangesAsync();
        }

        private int CalculateLevelFromTotalXp(int totalXp)
        {
            int level = 1;
            int xpRequired = GetXpRequirementForLevel(level);

            while (totalXp >= xpRequired)
            {
                totalXp -= xpRequired;
                level++;
                xpRequired = GetXpRequirementForLevel(level);
            }
            return level;
        }

        private int GetXpRequirementForLevel(int level)
        {
            if (level < 5) return 100 + (level * 50) + (level * level * 10);
            else return 600 + ((level - 5) * 100);
        }

        public async Task CheckAndUnlockAchievements(int userId)
        {
            var userStats = await _context.UserStats.FirstOrDefaultAsync(us => us.UserId == userId);
            if (userStats == null) return;

            var achievements = await _context.Achievements.ToListAsync();
            var userAchievements = await _context.UserAchievements.Where(ua => ua.UserId == userId).ToListAsync();

            foreach (var achievement in achievements)
            {
                var userAchievement = userAchievements.FirstOrDefault(ua => ua.AchievementId == achievement.Id);
                if (userAchievement == null)
                {
                    userAchievement = new UserAchievement { UserId = userId, AchievementId = achievement.Id, Progress = 0 };
                    _context.UserAchievements.Add(userAchievement);
                }

                if (!userAchievement.IsUnlocked)
                {
                    bool shouldUnlock = false;
                    switch (achievement.Type)
                    {
                        case AchievementType.Streak:
                            var maxStreak = await _context.Habits.Where(h => h.UserId == userId).MaxAsync(h => (int?)h.CurrentStreak) ?? 0;
                            userAchievement.Progress = maxStreak;
                            shouldUnlock = maxStreak >= achievement.TargetValue;
                            break;
                        case AchievementType.Level:
                            userAchievement.Progress = userStats.Level;
                            shouldUnlock = userStats.Level >= achievement.TargetValue;
                            break;
                        case AchievementType.TotalCompletions:
                            var totalCompletions = await _context.HabitEntries.CountAsync(he => he.Habit.UserId == userId && he.Completed);
                            userAchievement.Progress = totalCompletions;
                            shouldUnlock = totalCompletions >= achievement.TargetValue;
                            break;
                        case AchievementType.Special: break;
                    }

                    if (shouldUnlock)
                    {
                        userAchievement.IsUnlocked = true;
                        userAchievement.UnlockedAt = DateTime.UtcNow;
                        userStats.Experience += achievement.XpReward;
                        userStats.Coins += achievement.CoinReward;
                    }
                }
            }
            await _context.SaveChangesAsync();
        }

        public async Task<bool> UseStreakFreeze(int userId, int habitId, DateTime date)
        {
            var freeze = await _context.StreakFreezes.FirstOrDefaultAsync(sf => sf.UserId == userId && sf.HabitId == habitId && !sf.IsUsed);
            if (freeze != null) { freeze.IsUsed = true; freeze.FreezeDate = date; await _context.SaveChangesAsync(); return true; }
            return false;
        }

        public async Task<int> GetAvailableCoins(int userId)
        {
            var userStats = await _context.UserStats.FirstOrDefaultAsync(us => us.UserId == userId);
            return userStats?.Coins ?? 0;
        }

        // --- CORRECCIÓN DE TRANSACCIÓN ---
        public async Task<bool> PurchaseStreakFreeze(int userId, int habitId)
        {
            // Usamos una transacción para asegurar integridad
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                var userStats = await _context.UserStats.FirstOrDefaultAsync(us => us.UserId == userId);
                int freezePrice = 75; 
                
                if (userStats == null || userStats.Coins < freezePrice) 
                    return false; // No hacemos commit si falla
                
                // 1. Cobrar
                userStats.Coins -= freezePrice;
                
                // 2. Entregar Item
                var freeze = new StreakFreeze { UserId = userId, HabitId = habitId, CreatedAt = DateTime.UtcNow };
                _context.StreakFreezes.Add(freeze);
                
                await _context.SaveChangesAsync();
                
                // 3. Confirmar transacción
                await transaction.CommitAsync();
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error comprando streak freeze");
                await transaction.RollbackAsync();
                throw;
            }
        }
    }
}