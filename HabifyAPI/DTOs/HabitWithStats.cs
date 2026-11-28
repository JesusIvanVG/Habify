using HabifyAPI.Models;

namespace HabifyAPI.DTOs
{
    public class HabitWithStats
    {
        public Habit Habit { get; set; } = null!;
        public double CompletionRate { get; set; }
        public bool TodayCompleted { get; set; }
        public int CurrentStreak { get; set; }
        public string StreakIcon => CurrentStreak >= 7 ? "🔥" : CurrentStreak >= 3 ? "⭐" : "🌱";
    }
}