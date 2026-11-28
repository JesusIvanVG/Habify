using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class StreakFreeze
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int HabitId { get; set; }
        public DateTime FreezeDate { get; set; }
        public bool IsUsed { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        [JsonIgnore]
        public User User { get; set; } = null!;
        public Habit Habit { get; set; } = null!;
    }
}