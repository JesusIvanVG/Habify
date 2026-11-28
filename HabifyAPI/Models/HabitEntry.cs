using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class HabitEntry
    {
        public long Id { get; set; }
        
        [JsonPropertyName("habitId")]
        public int HabitId { get; set; }
        
        [JsonPropertyName("entryDate")]
        public DateTime EntryDate { get; set; }
        
        [JsonPropertyName("completed")]
        public bool Completed { get; set; }
        
        [JsonPropertyName("notes")]
        public string Notes { get; set; } = string.Empty;
        
        [JsonPropertyName("completionTime")]
        public TimeSpan? CompletionTime { get; set; }
        
        [JsonPropertyName("createdAt")]
        public DateTime CreatedAt { get; set; }
        
        // NUEVA PROPIEDAD PARA HÁBITOS CUANTIFICABLES
        [JsonPropertyName("value")]
        public decimal? Value { get; set; } // Para hábitos cuantificables
        
        // Propiedades de navegación
        [JsonIgnore]
        public Habit Habit { get; set; } = null!;
    }
}