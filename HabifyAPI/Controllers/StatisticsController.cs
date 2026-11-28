using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using HabifyAPI.Services;
using HabifyAPI.Data;
using Microsoft.EntityFrameworkCore;

namespace HabifyAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class StatisticsController : ControllerBase
    {
        private readonly IStatsService _statsService;
        private readonly ApplicationDbContext _context;

        public StatisticsController(IStatsService statsService, ApplicationDbContext context)
        {
            _statsService = statsService;
            _context = context;
        }

        [HttpGet("weekly")]
        public async Task<ActionResult> GetWeeklyStats()
        {
            var userId = GetUserId();
            var stats = await _statsService.GetWeeklyStatsAsync(userId);
            return Ok(stats);
        }

        [HttpGet("monthly")]
        public async Task<ActionResult> GetMonthlyStats()
        {
            var userId = GetUserId();
            var stats = await _statsService.GetMonthlyStatsAsync(userId);
            return Ok(stats);
        }

        [HttpGet("streaks")]
        public ActionResult GetCurrentStreaks()
        {
            var userId = GetUserId();
            return Ok(new { message = "Streaks data endpoint" });
        }

        [HttpGet("heatmap/{year}")]
        public async Task<ActionResult> GetHeatmapData(int year)
        {
            var userId = GetUserId();
            
            var startDate = new DateTime(year, 1, 1);
            var endDate = new DateTime(year, 12, 31);
            
            // Obtener el número total de hábitos activos del usuario
            var totalHabits = await _context.Habits
                .CountAsync(h => h.UserId == userId && h.IsActive);

            var entries = await _context.HabitEntries
                .Where(he => he.Habit.UserId == userId && 
                            he.EntryDate >= startDate && 
                            he.EntryDate <= endDate &&
                            he.Completed)
                .GroupBy(he => he.EntryDate)
                .Select(g => new
                {
                    Date = g.Key,
                    Count = g.Count()
                })
                .ToListAsync();

            var heatmapData = entries.Select(e => new
            {
                date = e.Date.ToString("yyyy-MM-dd"),
                count = e.Count,
                intensity = totalHabits > 0 ? (double)e.Count / totalHabits : 0
            });

            return Ok(heatmapData);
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