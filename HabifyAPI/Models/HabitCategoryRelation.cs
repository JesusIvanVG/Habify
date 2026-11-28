using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class HabitCategoryRelation
    {
        public int HabitId { get; set; }
        
        [JsonIgnore]
        public Habit Habit { get; set; } = null!;
        
        public int CategoryId { get; set; }
        
        [JsonIgnore]
        public HabitCategory Category { get; set; } = null!;
    }
}