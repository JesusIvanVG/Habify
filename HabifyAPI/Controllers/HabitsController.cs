using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using HabifyAPI.Data;
using HabifyAPI.Models;
using HabifyAPI.DTOs;
using System;
using System.Linq;
using System.Threading.Tasks;
using System.Collections.Generic;

namespace HabifyAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class HabitsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public HabitsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // --- GET HABITS CON LÓGICA DE VIAJE EN EL TIEMPO ---
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Habit>>> GetHabits([FromQuery] DateTime? date)
        {
            var userId = GetUserId();
            // Usamos la fecha solicitada o "Hoy" si es nula
            var queryDate = date?.Date ?? DateTime.UtcNow.Date;
            
            string dayOfWeekStr = ((int)queryDate.DayOfWeek).ToString();
            string queryDateStr = queryDate.ToString("yyyy-MM-dd");

            // 1. FILTRO TEMPORAL CRUCIAL:
            // - El hábito debe haber sido creado ANTES o EL MISMO DÍA de la fecha consultada.
            // - El hábito debe estar activo O (Si fue borrado, debe haber sido borrado DESPUÉS de la fecha consultada).
            var habits = await _context.Habits
                .Where(h => h.UserId == userId)
                .Where(h => h.CreatedAt.Date <= queryDate) // No mostrar hábitos del futuro en el pasado
                .Where(h => h.IsActive || (h.DeletedAt != null && h.DeletedAt.Value.Date > queryDate)) // Mostrar borrados si en esa fecha existían
                .Include(h => h.HabitCategoryRelations)
                    .ThenInclude(hcr => hcr.Category)
                .ToListAsync();

            // 2. Filtrado por Horario (Schedule)
            var habitIds = habits.Select(h => h.Id).ToList();
            var schedules = await _context.HabitSchedules
                .Where(hs => habitIds.Contains(hs.HabitId))
                .ToListAsync();

            var filteredHabits = habits.Where(h => 
            {
                var schedule = schedules.FirstOrDefault(s => s.HabitId == h.Id);
                if (schedule == null || schedule.Type == ScheduleType.Daily) return true;
                if (schedule.Type == ScheduleType.SpecificDays)
                {
                    if (string.IsNullOrEmpty(schedule.DaysOfWeek)) return false;
                    var allowedDays = schedule.DaysOfWeek.Split(',');
                    return allowedDays.Contains(dayOfWeekStr);
                }
                if (schedule.Type == ScheduleType.SpecificDates)
                {
                    if (string.IsNullOrEmpty(schedule.SpecificDates)) return false;
                    return schedule.SpecificDates == queryDateStr;
                }
                return true;
            }).ToList();

            // 3. Cargar estado (Completado/Valor) para esa fecha específica
            var dateEntries = await _context.HabitEntries
                .Where(he => he.EntryDate == queryDate && he.Habit.UserId == userId)
                .Select(he => new { he.HabitId, he.Completed, he.Value })
                .ToListAsync();

            foreach (var habit in filteredHabits)
            {
                var entry = dateEntries.FirstOrDefault(he => he.HabitId == habit.Id);
                habit.TodayCompleted = entry != null && entry.Completed;
                habit.CurrentValue = entry?.Value ?? 0;
                habit.CompletionRate = 0; 
            }
            
            // Ordenamos: Activos primero, luego por ID (para consistencia visual)
            return Ok(filteredHabits.OrderByDescending(h => h.IsActive).ThenBy(h => h.Id));
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<object>> GetHabitDetails(int id)
        {
            var userId = GetUserId();
            var habit = await _context.Habits
                .Include(h => h.HabitCategoryRelations)
                    .ThenInclude(hcr => hcr.Category)
                .FirstOrDefaultAsync(h => h.Id == id && h.UserId == userId);
            
            if (habit == null) return NotFound();
            var schedule = await _context.HabitSchedules.FirstOrDefaultAsync(hs => hs.HabitId == id);
            return Ok(new { habit, schedule });
        }

        [HttpPost]
        public async Task<ActionResult<Habit>> CreateHabit(CreateHabitRequest request)
        {
            var userId = GetUserId();

            var user = await _context.Users.FindAsync(userId);
            var currentHabitsCount = await _context.Habits.CountAsync(h => h.UserId == userId && h.IsActive);
            
            int limit = 8; 
            if (user.SubscriptionPlan == 1) limit = 35;
            else if (user.SubscriptionPlan == 2) limit = int.MaxValue;

            if (currentHabitsCount >= limit)
            {
                return StatusCode(403, new { 
                    message = $"Has alcanzado el límite de {limit} hábitos de tu plan actual.",
                    code = "LIMIT_REACHED",
                    currentPlan = user.SubscriptionPlan
                });
            }
            
            var habit = new Habit
            {
                UserId = userId,
                Name = request.Name,
                Description = request.Description,
                Color = request.Color,
                Icon = request.Icon,
                ReminderTime = request.ReminderTime, 
                TargetFrequency = request.TargetFrequency,
                // IMPORTANTE: Usamos UtcNow.Date para que aparezca desde el inicio del día actual
                CreatedAt = DateTime.UtcNow.Date, 
                Type = request.Type,
                TargetValue = request.TargetValue,
                Unit = request.Unit,
                IsActive = true
            };

            _context.Habits.Add(habit);
            await _context.SaveChangesAsync();

            if (request.CategoryIds != null && request.CategoryIds.Any())
            {
                foreach (var categoryId in request.CategoryIds)
                {
                    if (await _context.HabitCategories.AnyAsync(hc => hc.Id == categoryId && hc.UserId == userId))
                    {
                        _context.HabitCategoryRelations.Add(new HabitCategoryRelation { HabitId = habit.Id, CategoryId = categoryId });
                    }
                }
            }

            var schedule = new HabitSchedule
            {
                HabitId = habit.Id,
                Type = request.ScheduleType,
                DaysOfWeek = request.ScheduleType == ScheduleType.SpecificDays ? (request.DaysOfWeek ?? "") : "",
                TimesPerWeek = request.TargetFrequency,
                SpecificDates = request.ScheduleType == ScheduleType.SpecificDates ? (request.DaysOfWeek ?? "") : "" 
            };
            _context.HabitSchedules.Add(schedule);

            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetHabitDetails), new { id = habit.Id }, new { habit, message = "📝 Hábito programado." });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateHabit(int id, CreateHabitRequest request)
        {
            var userId = GetUserId();
            var habit = await _context.Habits.FirstOrDefaultAsync(h => h.Id == id && h.UserId == userId);
            
            if (habit == null) return NotFound();
            // Evitar editar hábitos borrados
            if (!habit.IsActive && habit.DeletedAt != null) return BadRequest(new { message = "No se puede editar un hábito eliminado." });

            habit.Name = request.Name;
            habit.Description = request.Description;
            habit.Color = request.Color;
            habit.Icon = request.Icon;
            habit.ReminderTime = request.ReminderTime; 

            if (habit.Type == HabitType.Quantifiable || habit.Type == HabitType.Timer)
            {
                habit.TargetValue = request.TargetValue;
                habit.Unit = request.Unit;
            }

            var schedule = await _context.HabitSchedules.FirstOrDefaultAsync(hs => hs.HabitId == id);
            if (schedule == null)
            {
                schedule = new HabitSchedule { HabitId = id };
                _context.HabitSchedules.Add(schedule);
            }
            
            schedule.Type = request.ScheduleType;
            schedule.DaysOfWeek = request.ScheduleType == ScheduleType.SpecificDays ? (request.DaysOfWeek ?? "") : "";
            schedule.TimesPerWeek = request.TargetFrequency;
            schedule.SpecificDates = request.ScheduleType == ScheduleType.SpecificDates ? (request.DaysOfWeek ?? "") : "";

            var existingRelations = await _context.HabitCategoryRelations.Where(hcr => hcr.HabitId == id).ToListAsync();
            if (existingRelations.Any()) _context.HabitCategoryRelations.RemoveRange(existingRelations);

            if (request.CategoryIds != null && request.CategoryIds.Any()) 
            {
                foreach (var categoryId in request.CategoryIds)
                {
                    if (await _context.HabitCategories.AnyAsync(hc => hc.Id == categoryId && hc.UserId == userId))
                    {
                        _context.HabitCategoryRelations.Add(new HabitCategoryRelation { HabitId = habit.Id, CategoryId = categoryId });
                    }
                }
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Hábito actualizado correctamente." });
        }

        // --- SOFT DELETE IMPLEMENTADO ---
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteHabit(int id)
        {
            var userId = GetUserId();
            var habit = await _context.Habits.FirstOrDefaultAsync(h => h.Id == id && h.UserId == userId);
            
            if (habit == null) return NotFound();
            
            // Soft Delete: Marcamos como inactivo y guardamos la fecha
            habit.IsActive = false;
            habit.DeletedAt = DateTime.UtcNow; // Fecha/Hora actual
            
            // Opcional: Eliminar recordatorios futuros si existieran lógica de jobs, 
            // pero el frontend ya lo maneja cancelando notificaciones.

            await _context.SaveChangesAsync();
            return Ok(new { message = "Hábito eliminado (archivado del historial)." });
        }

        private int GetUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdClaim, out int userId)) return userId;
            throw new UnauthorizedAccessException("Invalid user ID");
        }
    }
}