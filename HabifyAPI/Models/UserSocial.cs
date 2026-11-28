using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class Friendship
    {
        public int Id { get; set; }
        public int User1Id { get; set; } // Requester
        public int User2Id { get; set; } // Accepter
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        [JsonIgnore]
        public User User1 { get; set; } = null!;
        [JsonIgnore]
        public User User2 { get; set; } = null!;
    }

    public class FriendRequest
    {
        public int Id { get; set; }
        public int SenderId { get; set; }
        public int ReceiverId { get; set; }
        public string Status { get; set; } = "Pending"; // "Pending", "Accepted", "Rejected"
        public DateTime SentAt { get; set; } = DateTime.UtcNow;

        [JsonIgnore]
        public User Sender { get; set; } = null!;
        [JsonIgnore]
        public User Receiver { get; set; } = null!;
    }
}
