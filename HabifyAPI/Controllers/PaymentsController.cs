using HabifyAPI.Data;
using HabifyAPI.DTOs;
using HabifyAPI.Models;
using HabifyAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace HabifyAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PaymentsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IGamificationService _gamificationService;
        private readonly IConfiguration _configuration;
        private readonly ILogger<PaymentsController> _logger;

        public PaymentsController(
            ApplicationDbContext context, 
            IGamificationService gamificationService,
            IConfiguration configuration,
            ILogger<PaymentsController> logger)
        {
            _context = context;
            _gamificationService = gamificationService;
            _configuration = configuration;
            _logger = logger;
        }

        /// <summary>
        /// Sincroniza el plan de suscripción del usuario autenticado (llamado desde la app tras validar con RevenueCat).
        /// </summary>
        [Authorize]
        [HttpPost("sync-subscription")]
        public async Task<IActionResult> SyncSubscription([FromBody] SyncSubscriptionRequest request)
        {
            var userId = GetUserId();
            var user = await _context.Users.FindAsync(userId);
            if (user == null) return NotFound(new { message = "Usuario no encontrado" });

            // Asignamos el plan recibido validado:
            // 0: Free, 1: Premium, 2: Supremium
            user.SubscriptionPlan = request.PlanId;
            await _context.SaveChangesAsync();

            _logger.LogInformation("Usuario {UserId} actualizado a Plan {PlanId}", userId, request.PlanId);

            return Ok(new 
            { 
                success = true, 
                subscriptionPlan = user.SubscriptionPlan,
                message = request.PlanId > 0 ? "¡Suscripción activa sincronizada con éxito!" : "Plan gratuito activo." 
            });
        }

        /// <summary>
        /// Acredita un paquete de monedas comprado con RevenueCat.
        /// </summary>
        [Authorize]
        [HttpPost("credit-coins")]
        public async Task<IActionResult> CreditCoins([FromBody] CreditCoinsRequest request)
        {
            var userId = GetUserId();
            int coinsToAdd = request.PackageId switch
            {
                "coins_small" or "s" or "small_pack" => 100,
                "coins_medium" or "m" or "medium_pack" => 550,
                "coins_large" or "l" or "large_pack" => 1500,
                "coins_xlarge" or "xl" or "xlarge_pack" => 5000,
                _ => request.CoinsAmount > 0 ? request.CoinsAmount : 0
            };

            if (coinsToAdd <= 0)
            {
                return BadRequest(new { message = "Paquete de monedas inválido." });
            }

            await _gamificationService.UpdateUserStats(userId, 0, coinsToAdd);
            var newCoinsBalance = await _gamificationService.GetAvailableCoins(userId);

            _logger.LogInformation("Usuario {UserId} recibió {Coins} monedas tras compra {PackageId}", userId, coinsToAdd, request.PackageId);

            return Ok(new 
            { 
                success = true, 
                addedCoins = coinsToAdd, 
                newBalance = newCoinsBalance,
                message = $"¡Se han añadido {coinsToAdd} monedas a tu cuenta!" 
            });
        }

        /// <summary>
        /// Webhook para RevenueCat (opcional para sincronización automática servidor a servidor en segundo plano).
        /// </summary>
        [HttpPost("webhook")]
        public async Task<IActionResult> RevenueCatWebhook([FromBody] RevenueCatWebhookEvent payload)
        {
            // Verificación del token de autorización opcional
            var authHeader = Request.Headers["Authorization"].FirstOrDefault();
            var webhookSecret = _configuration["RevenueCat:WebhookAuthToken"];
            
            if (!string.IsNullOrEmpty(webhookSecret) && authHeader != webhookSecret)
            {
                return Unauthorized(new { message = "Token de webhook no válido" });
            }

            if (payload?.Event == null) return BadRequest("Payload vacío");

            var appUserId = payload.Event.AppUserId;
            if (int.TryParse(appUserId, out int userId))
            {
                var user = await _context.Users.FindAsync(userId);
                if (user != null)
                {
                    // Detectar tipo de evento
                    switch (payload.Event.Type)
                    {
                        case "INITIAL_PURCHASE":
                        case "RENEWAL":
                            if (payload.Event.EntitlementIds != null)
                            {
                                if (payload.Event.EntitlementIds.Contains("supremium"))
                                    user.SubscriptionPlan = 2;
                                else if (payload.Event.EntitlementIds.Contains("premium"))
                                    user.SubscriptionPlan = 1;
                            }
                            break;

                        case "CANCELLATION":
                        case "EXPIRATION":
                            user.SubscriptionPlan = 0;
                            break;
                    }

                    await _context.SaveChangesAsync();
                }
            }

            return Ok(new { received = true });
        }

        private int GetUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userIdClaim != null && int.TryParse(userIdClaim, out int userId))
            {
                return userId;
            }
            throw new UnauthorizedAccessException("ID de usuario inválido");
        }
    }

    public class SyncSubscriptionRequest
    {
        public int PlanId { get; set; }
    }

    public class CreditCoinsRequest
    {
        public string PackageId { get; set; } = string.Empty;
        public int CoinsAmount { get; set; }
    }

    public class RevenueCatWebhookEvent
    {
        public RevenueCatEventData? Event { get; set; }
    }

    public class RevenueCatEventData
    {
        public string? Type { get; set; }
        public string? AppUserId { get; set; }
        public List<string>? EntitlementIds { get; set; }
    }
}
