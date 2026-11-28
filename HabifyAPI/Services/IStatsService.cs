using System.Threading.Tasks;
using System;

namespace HabifyAPI.Services
{
    public interface IStatsService
    {
        Task UpdateStreakAsync(int habitId, DateTime? currentEntryDate = null);
        Task UpdateDailyStatsAsync(int userId, DateTime date);
        Task<object> GetWeeklyStatsAsync(int userId);
        Task<object> GetMonthlyStatsAsync(int userId);
    }
}