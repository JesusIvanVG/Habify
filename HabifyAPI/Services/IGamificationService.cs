using System.Threading.Tasks;
using System;

namespace HabifyAPI.Services
{
    public interface IGamificationService
    {
        // Devuelve una tupla: (XP ganada, Monedas ganadas, Mensaje de bono)
        Task<(int xp, int coins, string bonusMsg)> CalculateRewardsAsync(int habitId, bool isPerfectDay);
        
        Task UpdateUserStats(int userId, int xpEarned, int coinsEarned);
        Task CheckAndUnlockAchievements(int userId);
        Task<bool> UseStreakFreeze(int userId, int habitId, DateTime date);
        Task<int> GetAvailableCoins(int userId);
        Task<bool> PurchaseStreakFreeze(int userId, int habitId);
        
        // Mantenemos este método por si se usa en otros contextos, aunque la lógica principal se movió a CalculateRewardsAsync
        Task<int> CalculateXpForHabitCompletion(int habitId, bool allHabitsCompleted); 
    }
}