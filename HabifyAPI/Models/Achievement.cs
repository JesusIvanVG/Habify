using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class Achievement
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Icon { get; set; } = "🏆";
        public int XpReward { get; set; }
        public int CoinReward { get; set; }
        public AchievementType Type { get; set; }
        public int TargetValue { get; set; }
    }

    public enum AchievementType
    {
        Streak,
        TotalCompletions,
        Level,
        Special
    }
}