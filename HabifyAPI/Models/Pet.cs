using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class Pet
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public string Name { get; set; } = "Rhabbit";
        public int Level { get; set; } = 1;
        public int Experience { get; set; } = 0;
        public int Happiness { get; set; } = 70; // 0-100
        public int Hunger { get; set; } = 50;    // 0-100
        public string CurrentMood { get; set; } = "Happy"; // "Happy", "Sad", "Neutral"
        
        public DateTime LastInteraction { get; set; } = DateTime.UtcNow;

        [JsonIgnore]
        public User User { get; set; } = null!;
    }
}
