using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using HabifyAPI.Data;
using HabifyAPI.Services;
using HabifyAPI.Models;
using HabifyAPI.DTOs;

namespace HabifyAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class GamificationController : ControllerBase
    {
        private readonly IGamificationService _gamificationService;
        private readonly ApplicationDbContext _context;

        public GamificationController(IGamificationService gamificationService, ApplicationDbContext context)
        {
            _gamificationService = gamificationService;
            _context = context;
        }

        [HttpGet("stats")]
        public async Task<ActionResult> GetUserStats()
        {
            var userId = GetUserId();
            var userStats = await _context.UserStats
                .FirstOrDefaultAsync(us => us.UserId == userId);

            if (userStats == null)
            {
                userStats = new UserStats { UserId = userId };
                _context.UserStats.Add(userStats);
                await _context.SaveChangesAsync();
            }

            // Limpieza de Doble XP expirado
            if (userStats.DoubleXpEndsAt.HasValue && userStats.DoubleXpEndsAt.Value < DateTime.UtcNow)
            {
                userStats.DoubleXpEndsAt = null;
                await _context.SaveChangesAsync();
            }

            return Ok(userStats);
        }

        [HttpGet("achievements")]
        public async Task<ActionResult> GetUserAchievements()
        {
            var userId = GetUserId();
            var achievements = await _context.UserAchievements
                .Where(ua => ua.UserId == userId)
                .Include(ua => ua.Achievement)
                .Select(ua => new
                {
                    ua.Achievement.Name,
                    ua.Achievement.Description,
                    ua.Achievement.Icon,
                    ua.Progress,
                    ua.IsUnlocked,
                    ua.UnlockedAt,
                    TargetValue = ua.Achievement.TargetValue
                })
                .ToListAsync();

            return Ok(achievements);
        }

        // --- COMPRA DE ÍTEMS (LÓGICA CORREGIDA Y ACTUALIZADA) ---
        [HttpPost("buy-item")]
        public async Task<ActionResult> BuyItem([FromBody] BuyItemRequest request)
        {
            var userId = GetUserId();
            
            using var transaction = await _context.Database.BeginTransactionAsync();
            try 
            {
                var userStats = await _context.UserStats.FirstOrDefaultAsync(us => us.UserId == userId);
                var user = await _context.Users.FindAsync(userId);

                if (userStats == null || user == null) return NotFound("Usuario no encontrado");

                if (userStats.Coins < request.Price)
                {
                    return BadRequest(new { message = "❌ Saldo insuficiente." });
                }

                // Lista actual de cosméticos (Corrección del BUG de sobreescritura)
                var ownedItems = string.IsNullOrEmpty(user.UnlockedCosmetics)
                    ? new List<string>()
                    : user.UnlockedCosmetics.Split(',', StringSplitOptions.RemoveEmptyEntries).ToList();

                string message = "";
                bool isCosmetic = false;
                string cosmeticId = "";

                switch (request.ItemName)
                {
                    case "Poción de Doble XP":
                        var currentExpiry = userStats.DoubleXpEndsAt ?? DateTime.UtcNow;
                        if (currentExpiry < DateTime.UtcNow) currentExpiry = DateTime.UtcNow;
                        userStats.DoubleXpEndsAt = currentExpiry.AddHours(24);
                        message = "⚡ ¡Doble XP activado por 24 horas!";
                        break;

                    // --- NUEVOS TEMAS EXCLUSIVOS ---
                    case "Tema Pixel Art":
                        if (userStats.Level < 2) return BadRequest(new { message = "Nivel 2 requerido." });
                        cosmeticId = "theme_pixel";
                        isCosmetic = true;
                        message = "👾 ¡Tema Pixel Art desbloqueado!";
                        break;

                    case "Tema Morado":
                        if (userStats.Level < 2) return BadRequest(new { message = "Nivel 2 requerido." });
                        cosmeticId = "theme_purple";
                        isCosmetic = true;
                        message = "🔮 ¡Tema Cyber Punk desbloqueado!";
                        break;

                    case "Tema Azul":
                        if (userStats.Level < 2) return BadRequest(new { message = "Nivel 2 requerido." });
                        cosmeticId = "theme_blue";
                        isCosmetic = true;
                        message = "🌊 ¡Tema Ocean Blue desbloqueado!";
                        break;

                    default:
                        return BadRequest(new { message = "Ítem no reconocido o ya no está disponible." });
                }

                // Lógica unificada para agregar cosméticos sin duplicados ni borrado accidental
                if (isCosmetic)
                {
                    if (ownedItems.Contains(cosmeticId))
                        return BadRequest(new { message = "¡Ya tienes este artículo!" });

                    ownedItems.Add(cosmeticId);
                    user.UnlockedCosmetics = string.Join(",", ownedItems);
                }

                // Cobrar solo si todo salió bien
                userStats.Coins -= request.Price;

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                // Devolvemos el usuario actualizado para que el frontend sepa qué tiene
                return Ok(new { 
                    message = message, 
                    newBalance = userStats.Coins,
                    updatedCosmetics = user.UnlockedCosmetics 
                });
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, new { message = "Error procesando la compra." });
            }
        }

        [HttpPost("purchase-streak-freeze/{habitId}")]
        public async Task<ActionResult> PurchaseStreakFreeze(int habitId)
        {
            var userId = GetUserId();
            var success = await _gamificationService.PurchaseStreakFreeze(userId, habitId);
            
            if (!success)
                return BadRequest(new { message = "❌ No tienes suficientes monedas." });

            return Ok(new { message = "❄️ ¡Congelador comprado para este hábito!" });
        }

        [HttpGet("coins")]
        public async Task<ActionResult> GetCoins()
        {
            var userId = GetUserId();
            var coins = await _gamificationService.GetAvailableCoins(userId);
            return Ok(new { coins });
        }

        [HttpPost("buy-coins")]
        public async Task<ActionResult> BuyCoins([FromBody] BuyCoinsRequest request)
        {
            var userId = GetUserId();
            int coinsToAdd = 0;
            switch(request.PackageId)
            {
                case "small_pack": coinsToAdd = 100; break;
                case "medium_pack": coinsToAdd = 550; break;
                case "large_pack": coinsToAdd = 1500; break;
                default: return BadRequest("Paquete inválido");
            }

            await _gamificationService.UpdateUserStats(userId, 0, coinsToAdd);
            return Ok(new { message = $"¡Compra exitosa! Has recibido {coinsToAdd} monedas." });
        }

        [HttpPost("subscribe")]
        public async Task<ActionResult> Subscribe([FromBody] SubscribeRequest request)
        {
            var userId = GetUserId();
            var user = await _context.Users.FindAsync(userId);
            if (user == null) return NotFound();

            if (request.PlanId < 1 || request.PlanId > 2) return BadRequest("Plan inválido");

            user.SubscriptionPlan = request.PlanId;
            await _context.SaveChangesAsync();

            string planName = request.PlanId == 1 ? "Premium" : "Supremium";
            return Ok(new { message = $"¡Bienvenido a {planName}! Disfruta tus beneficios." });
        }

        private int GetUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userIdClaim != null && int.TryParse(userIdClaim, out int userId))
            {
                return userId;
            }
            throw new UnauthorizedAccessException("Invalid user ID");
        }
    }

    public class BuyCoinsRequest { public string PackageId { get; set; } }
    public class SubscribeRequest { public int PlanId { get; set; } }
}