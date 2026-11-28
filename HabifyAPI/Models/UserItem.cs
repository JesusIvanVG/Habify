using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class UserItem
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int ShopItemId { get; set; }
        public int Quantity { get; set; } = 1;
        public DateTime AcquiredAt { get; set; } = DateTime.UtcNow;

        [JsonIgnore]
        public User User { get; set; } = null!;
        
        public ShopItem ShopItem { get; set; } = null!;
    }
}
