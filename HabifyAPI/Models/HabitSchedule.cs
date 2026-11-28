using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class HabitSchedule
    {
        public int Id { get; set; }
        public int HabitId { get; set; }
        
        [JsonPropertyName("scheduleType")]
        public ScheduleType Type { get; set; } = ScheduleType.Daily;
        
        [JsonPropertyName("daysOfWeek")]
        public string DaysOfWeek { get; set; } = string.Empty; 
        
        [JsonPropertyName("timesPerWeek")]
        public int? TimesPerWeek { get; set; }
        
        [JsonPropertyName("specificDates")]
        public string SpecificDates { get; set; } = string.Empty; 
        
        [JsonIgnore]
        public Habit Habit { get; set; } = null!;
    }

    public enum ScheduleType
    {
        Daily,  
        SpecificDays,  
        TimesPerWeek,  
        SpecificDates  
    }
}