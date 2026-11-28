using System.Text.Json.Serialization;
using System.ComponentModel.DataAnnotations.Schema; 

namespace HabifyAPI.Models
{
    public class Habit
    {
        public int Id { get; set; }
        
        [JsonPropertyName("userId")]
        public int UserId { get; set; }
        
        [JsonPropertyName("name")]
        public string Name { get; set; } = string.Empty;
        
        [JsonPropertyName("description")]
        public string Description { get; set; } = string.Empty;
        
        [JsonPropertyName("color")]
        public string Color { get; set; } = "#8B0000";
        
        [JsonPropertyName("icon")]
        public string Icon { get; set; } = "🌟";

        [JsonPropertyName("reminderTime")]
        public string? ReminderTime { get; set; }

        [JsonPropertyName("targetFrequency")]
        public int TargetFrequency { get; set; } = 7;
        
        [JsonPropertyName("currentStreak")]
        public int CurrentStreak { get; set; } = 0;
        
        [JsonPropertyName("longestStreak")]
        public int LongestStreak { get; set; } = 0;
        
        [JsonPropertyName("createdAt")]
        public DateTime CreatedAt { get; set; }
        
        [JsonPropertyName("isActive")]
        public bool IsActive { get; set; } = true;

        // --- NUEVO: FECHA DE ELIMINACIÓN (SOFT DELETE) ---
        [JsonPropertyName("deletedAt")]
        public DateTime? DeletedAt { get; set; }
        
        // Relaciones
        [JsonIgnore]
        public User? User { get; set; }
        
        [JsonIgnore]
        public ICollection<HabitEntry> HabitEntries { get; set; } = new List<HabitEntry>();
        
        [JsonIgnore]
        public ICollection<HabitCategoryRelation> HabitCategoryRelations { get; set; } = new List<HabitCategoryRelation>();
        
        // Tipos
        [JsonPropertyName("type")]
        public HabitType Type { get; set; } = HabitType.Binary;

        [JsonPropertyName("targetValue")]
        public decimal? TargetValue { get; set; }

        [JsonPropertyName("unit")]
        public string Unit { get; set; } = string.Empty;

        // Propiedades calculadas
        [NotMapped]
        [JsonPropertyName("completionRate")]
        public double CompletionRate { get; set; }
        
        [NotMapped]
        [JsonPropertyName("todayCompleted")]
        public bool TodayCompleted { get; set; }

        [NotMapped]
        [JsonPropertyName("currentValue")]
        public decimal? CurrentValue { get; set; }
        
        [NotMapped]
        [JsonPropertyName("categories")]
        public List<HabitCategory> Categories 
        { 
            get 
            {
                if (HabitCategoryRelations == null) return new List<HabitCategory>();
                return HabitCategoryRelations
                    .Where(r => r.Category != null)
                    .Select(r => r.Category)
                    .ToList();
            }
        }
    }

    public enum HabitType
    {
        Binary,     
        Quantifiable,
        Timer
    }
}