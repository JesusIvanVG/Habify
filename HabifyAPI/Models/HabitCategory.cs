using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class HabitCategory
    {
        public int Id { get; set; }
        
        [JsonPropertyName("userId")]
        public int UserId { get; set; }
        
        [JsonPropertyName("name")]
        public string Name { get; set; } = string.Empty;
        
        [JsonPropertyName("color")]
        public string Color { get; set; } = "#6c757d";
        
        [JsonPropertyName("createdAt")]
        public DateTime CreatedAt { get; set; }
        
        [JsonIgnore]
        public User? User { get; set; }
    }
}