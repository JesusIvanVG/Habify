using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class UserAchievement
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int AchievementId { get; set; }
        public DateTime UnlockedAt { get; set; } = DateTime.UtcNow;
        public int Progress { get; set; } = 0;
        public bool IsUnlocked { get; set; } = false;
        
        [JsonIgnore]
        public User User { get; set; } = null!;
        public Achievement Achievement { get; set; } = null!;
    }
}