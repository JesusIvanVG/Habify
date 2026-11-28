using System.Collections.Generic;
using HabifyAPI.Models;

namespace HabifyAPI.DTOs
{
    public class DashboardResponse
    {
        public List<HabitWithStats> TodayHabits { get; set; } = new();
        public UserStats UserStats { get; set; } = null!;
        public double TodayCompletionRate { get; set; }
        public string MotivationMessage { get; set; } = string.Empty;
    }
}