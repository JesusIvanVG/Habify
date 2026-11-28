using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class UserStats
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int Level { get; set; } = 1;
        public int Experience { get; set; } = 0;
        public int Coins { get; set; } = 0;
        public int TotalStreak { get; set; } = 0;
        
        // --- NUEVOS CAMPOS POTENCIADORES ---
        public DateTime? DoubleXpEndsAt { get; set; } // Fecha hasta cuando dura el boost
        public int HealthPotions { get; set; } = 0;   // Cantidad de pociones de salud en inventario
        // -----------------------------------

        public DateTime LastActivity { get; set; } = DateTime.UtcNow;
        
        [JsonIgnore]
        public User User { get; set; } = null!;
    }
}