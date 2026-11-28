using System.Text.Json.Serialization;

namespace HabifyAPI.Models
{
    public class User
    {
        public int Id { get; set; }
        
        [JsonPropertyName("username")]
        public string Username { get; set; } = string.Empty;
        
        [JsonPropertyName("email")]
        public string Email { get; set; } = string.Empty;
        
        [JsonIgnore]
        public string PasswordHash { get; set; } = string.Empty;
        
        // Hacemos estos nullable por seguridad, ya que en la DB pueden serlo
        [JsonPropertyName("firstName")]
        public string? FirstName { get; set; }
        
        [JsonPropertyName("lastName")]
        public string? LastName { get; set; }

        [JsonPropertyName("avatar")]
        public string Avatar { get; set; } = "👤";
        
        // --- AQUÍ ESTABA EL ERROR ---
        // Cambiamos string a string? para aceptar NULL de la base de datos
        [JsonPropertyName("avatarFrame")]
        public string? AvatarFrame { get; set; } 

        [JsonPropertyName("unlockedCosmetics")]
        public string? UnlockedCosmetics { get; set; } // Antes era string = ""
        // ----------------------------

        [JsonPropertyName("subscriptionPlan")]
        public int SubscriptionPlan { get; set; } = 0; 

        [JsonPropertyName("createdAt")]
        public DateTime CreatedAt { get; set; }
        
        [JsonPropertyName("isActive")]
        public bool IsActive { get; set; } = true;
        
        [JsonPropertyName("fullName")]
        public string FullName => $"{FirstName} {LastName}".Trim();
    }
}