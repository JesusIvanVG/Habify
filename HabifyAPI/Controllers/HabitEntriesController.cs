using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using HabifyAPI.Data;
using HabifyAPI.Models;
using HabifyAPI.DTOs;
using HabifyAPI.Services;

namespace HabifyAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class HabitEntriesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IStatsService _statsService;
        private readonly IGamificationService _gamificationService;

        public HabitEntriesController(ApplicationDbContext context, IStatsService statsService, IGamificationService gamificationService)
        {
            _context = context;
            _statsService = statsService;
            _gamificationService = gamificationService;
        }

        [HttpGet("habit/{habitId}")]
        public async Task<ActionResult<IEnumerable<HabitEntry>>> GetHabitEntries(int habitId, [FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate)
        {
            var userId = GetUserId();
            
            var habit = await _context.Habits
                .FirstOrDefaultAsync(h => h.Id == habitId && h.UserId == userId);
            
            if (habit == null)
                return NotFound("Habit not found");

            var query = _context.HabitEntries
                .Where(he => he.HabitId == habitId)
                .OrderByDescending(he => he.EntryDate);

            if (startDate.HasValue)
                query = query.Where(he => he.EntryDate >= startDate.Value).OrderByDescending(he => he.EntryDate);

            if (endDate.HasValue)
                query = query.Where(he => he.EntryDate <= endDate.Value).OrderByDescending(he => he.EntryDate);

            var entries = await query.ToListAsync();
            return Ok(entries);
        }

        [HttpGet("today")]
        public async Task<ActionResult<IEnumerable<HabitEntry>>> GetTodayEntries()
        {
            var userId = GetUserId();
            var today = DateTime.UtcNow.Date;

            var entries = await _context.HabitEntries
                .Where(he => he.Habit.UserId == userId && he.EntryDate == today)
                .Include(he => he.Habit)
                .ToListAsync();

            return Ok(entries);
        }

        [HttpPost]
        public async Task<ActionResult<HabitEntry>> CreateOrUpdateHabitEntry(CreateHabitEntryRequest request)
        {
            var userId = GetUserId();
            // Usamos la fecha del cliente si viene, o UTC hoy
            var entryDate = request.Date.HasValue ? request.Date.Value.Date : DateTime.UtcNow.Date;

            var habit = await _context.Habits.FirstOrDefaultAsync(h => h.Id == request.HabitId && h.UserId == userId);
            if (habit == null)
                return NotFound(new { message = "⚠️ Hábito no encontrado." });

            bool isCompleted = request.Completed;
            decimal? entryValue = request.Value;

            if (habit.Type == HabitType.Quantifiable && habit.TargetValue.HasValue)
            {
                if (entryValue.HasValue)
                {
                    isCompleted = entryValue.Value >= habit.TargetValue.Value;
                }
            }

            var existingEntry = await _context.HabitEntries
                .FirstOrDefaultAsync(he => he.HabitId == request.HabitId && he.EntryDate == entryDate);

            bool wasCompletedBefore = existingEntry != null && existingEntry.Completed;
            string message = "";
            
            if (existingEntry != null)
            {
                existingEntry.Completed = isCompleted;
                existingEntry.Value = entryValue; 
                existingEntry.Notes = request.Notes ?? existingEntry.Notes; 
                
                if (isCompleted && !existingEntry.CompletionTime.HasValue)
                    existingEntry.CompletionTime = DateTime.UtcNow.TimeOfDay;
                else if (!isCompleted)
                    existingEntry.CompletionTime = null;

                message = isCompleted ? "✅ ¡Meta alcanzada!" : "Cambios guardados.";
            }
            else
            {
                var entry = new HabitEntry
                {
                    HabitId = request.HabitId,
                    EntryDate = entryDate,
                    Completed = isCompleted,
                    Value = entryValue, 
                    Notes = request.Notes ?? string.Empty,
                    CompletionTime = isCompleted ? DateTime.UtcNow.TimeOfDay : null,
                    CreatedAt = DateTime.UtcNow
                };
                _context.HabitEntries.Add(entry);
                message = isCompleted ? "🎯 ¡Hábito completado!" : "📝 Comienzo registrado.";
            }

            await _context.SaveChangesAsync();

            // --- LÓGICA DE GAMIFICACIÓN ACTUALIZADA Y DINÁMICA ---

            if (isCompleted && !wasCompletedBefore)
            {
                // Verificar si HOY están todos completados (Para el bono de Día Perfecto)
                bool allHabitsCompletedToday = await CheckAllHabitsCompleted(userId, entryDate);
                
                // Llamamos al nuevo método que devuelve tupla (xp, coins, msg)
                // Esto calculará: Dificultad (Easy/Hard) + Bono Racha + Bono Día Perfecto Dinámico
                var rewards = await _gamificationService.CalculateRewardsAsync(request.HabitId, allHabitsCompletedToday);
                
                // Sumar XP y Monedas calculadas
                await _gamificationService.UpdateUserStats(userId, rewards.xp, rewards.coins);
                await _gamificationService.CheckAndUnlockAchievements(userId);
                
                if (rewards.xp > 0) message += $" (+{rewards.xp} XP)";
                if (!string.IsNullOrEmpty(rewards.bonusMsg)) message += rewards.bonusMsg;
            }
            else if (!isCompleted && wasCompletedBefore)
            {
                // Si desmarcamos, debemos revertir la XP
                // Calculamos cuánto valdría ESTE hábito si se completara ahora sin bonos extras para ser justos
                // (Para no quitar XP de más si antes era un día perfecto y ahora no)
                var rewardsToRevoke = await _gamificationService.CalculateRewardsAsync(request.HabitId, false);

                // Restamos enviando valores negativos
                await _gamificationService.UpdateUserStats(userId, -rewardsToRevoke.xp, -rewardsToRevoke.coins);
                
                message = "⚠️ Progreso deshecho (XP revertida).";
            }

            await _statsService.UpdateStreakAsync(request.HabitId, entryDate);
            await _statsService.UpdateDailyStatsAsync(userId, entryDate);

            return Ok(new { message = message });
        }

        private async Task<bool> CheckAllHabitsCompleted(int userId, DateTime date)
        {
            // Solo contamos los hábitos activos
            var activeHabitsCount = await _context.Habits.CountAsync(h => h.UserId == userId && h.IsActive);
            
            var completedHabitsCount = await _context.HabitEntries
                .Where(he => he.Habit.UserId == userId && he.EntryDate == date && he.Completed)
                .Select(he => he.HabitId)
                .Distinct()
                .CountAsync();

            return activeHabitsCount > 0 && completedHabitsCount == activeHabitsCount;
        }

        // Helper para saber si el día ERA perfecto ANTES de desmarcar un hábito
        // Útil para lógica avanzada de reversión si quisieras ser estricto
        private async Task<bool> CheckIfWasPerfectDayBeforeUndo(int userId, DateTime date)
        {
            var activeHabitsCount = await _context.Habits.CountAsync(h => h.UserId == userId && h.IsActive);
            
            var currentCompletedCount = await _context.HabitEntries
                .Where(he => he.Habit.UserId == userId && he.EntryDate == date && he.Completed)
                .Select(he => he.HabitId)
                .Distinct()
                .CountAsync();

            // Si actualmente hay (Total - 1), significa que este hábito (el que acabo de borrar)
            // era el que completaba el set.
            return activeHabitsCount > 0 && currentCompletedCount == (activeHabitsCount - 1);
        }

        [HttpDelete("{habitId}/{entryDate}")]
        public async Task<IActionResult> DeleteHabitEntry(int habitId, DateTime entryDate)
        {
            var userId = GetUserId();

            var habit = await _context.Habits.FirstOrDefaultAsync(h => h.Id == habitId && h.UserId == userId);
            if (habit == null) return NotFound("Habit not found");

            var entry = await _context.HabitEntries
                .FirstOrDefaultAsync(he => he.HabitId == habitId && he.EntryDate == entryDate.Date);

            if (entry == null) return NotFound("Entry not found");

            // Si borramos una entrada que estaba completada, debemos revertir la XP
            if (entry.Completed)
            {
                var rewards = await _gamificationService.CalculateRewardsAsync(habitId, false);
                await _gamificationService.UpdateUserStats(userId, -rewards.xp, -rewards.coins);
            }

            _context.HabitEntries.Remove(entry);
            await _context.SaveChangesAsync();

            await _statsService.UpdateStreakAsync(habitId);
            await _statsService.UpdateDailyStatsAsync(userId, entryDate.Date);

            return NoContent();
        }

        [HttpPost("bulk")]
        public async Task<ActionResult> CreateOrUpdateBulkHabitEntries(List<CreateHabitEntryRequest> requests)
        {
            var userId = GetUserId();
            var today = DateTime.UtcNow.Date;

            var habitIds = requests.Select(r => r.HabitId).Distinct();
            var userHabits = await _context.Habits
                .Where(h => habitIds.Contains(h.Id) && h.UserId == userId)
                .Select(h => h.Id)
                .ToListAsync();

            if (userHabits.Count != habitIds.Count())
                return BadRequest("One or more habits not found");

            foreach (var request in requests)
            {
                var existingEntry = await _context.HabitEntries
                    .FirstOrDefaultAsync(he => he.HabitId == request.HabitId && he.EntryDate == today);

                if (existingEntry != null)
                {
                    existingEntry.Completed = request.Completed;
                    existingEntry.Notes = request.Notes ?? string.Empty;
                    existingEntry.CompletionTime = request.Completed ? DateTime.UtcNow.TimeOfDay : null;
                }
                else
                {
                    var entry = new HabitEntry
                    {
                        HabitId = request.HabitId,
                        EntryDate = today,
                        Completed = request.Completed,
                        Notes = request.Notes ?? string.Empty,
                        CompletionTime = request.Completed ? DateTime.UtcNow.TimeOfDay : null,
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.HabitEntries.Add(entry);
                }
            }

            await _context.SaveChangesAsync();

            foreach (var habitId in habitIds)
            {
                await _statsService.UpdateStreakAsync(habitId);
            }
            await _statsService.UpdateDailyStatsAsync(userId, today);

            return Ok(new { message = "Bulk habit entries updated successfully" });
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
}