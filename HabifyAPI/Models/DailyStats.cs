using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class DailyStats
    {
        public long Id { get; set; }
        
        [JsonPropertyName("userId")]
        public int UserId { get; set; }
        
        [JsonPropertyName("statDate")]
        public DateTime StatDate { get; set; }
        
        [JsonPropertyName("totalHabits")]
        public int TotalHabits { get; set; }
        
        [JsonPropertyName("completedHabits")]
        public int CompletedHabits { get; set; }
        
        [JsonPropertyName("completionRate")]
        public decimal CompletionRate { get; set; }
        
        [JsonPropertyName("createdAt")]
        public DateTime CreatedAt { get; set; }
        
        [JsonIgnore]
        public User? User { get; set; }
    }
}