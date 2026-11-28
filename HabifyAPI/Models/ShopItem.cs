using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class ShopItem
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public int Cost { get; set; } = 0;
        
        // Types: "Cosmetic", "Potion", "PetFood", "Theme"
        public string Type { get; set; } = "Cosmetic"; 
        
        public string Icon { get; set; } = "📦"; // Emoji or URL
        
        // For potions (e.g., 10 for +10 HP), for themes (e.g., "dark-blue")
        public string EffectValue { get; set; } = string.Empty; 
        
        public bool IsActive { get; set; } = true;
    }
}
