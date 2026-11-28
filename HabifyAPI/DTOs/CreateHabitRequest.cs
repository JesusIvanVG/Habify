using System.Collections.Generic;
using HabifyAPI.Models; 

namespace HabifyAPI.DTOs
{
    public class CreateHabitRequest
    {
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Color { get; set; } = "#8B0000";
        public string Icon { get; set; } = "🌟";
        public string? ReminderTime { get; set; }
        public HabitType Type { get; set; } = HabitType.Binary;
        public decimal? TargetValue { get; set; }
        public string Unit { get; set; } = string.Empty;
        public ScheduleType ScheduleType { get; set; } = ScheduleType.Daily;
        public string DaysOfWeek { get; set; } = string.Empty; 
        public int TargetFrequency { get; set; } = 7; 
        public List<int> CategoryIds { get; set; } = new();
    }
}