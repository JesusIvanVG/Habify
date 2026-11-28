using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using HabifyAPI.Data;
using HabifyAPI.Models;
using HabifyAPI.DTOs;

namespace HabifyAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class CategoriesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public CategoriesController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<HabitCategory>>> GetCategories()
        {
            var userId = GetUserId();
            var categories = await _context.HabitCategories
                .Where(hc => hc.UserId == userId)
                .ToListAsync();

            return Ok(categories);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<HabitCategory>> GetCategory(int id)
        {
            var userId = GetUserId();
            var category = await _context.HabitCategories
                .FirstOrDefaultAsync(hc => hc.Id == id && hc.UserId == userId);

            if (category == null)
                return NotFound();

            return category;
        }

        [HttpPost]
        public async Task<ActionResult<HabitCategory>> CreateCategory(CreateCategoryRequest request)
        {
            var userId = GetUserId();

            var category = new HabitCategory
            {
                UserId = userId,
                Name = request.Name,
                Color = request.Color,
                CreatedAt = DateTime.UtcNow
            };

            _context.HabitCategories.Add(category);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetCategory), new { id = category.Id }, new {
                category,
                message = "📂 Categoría creada exitosamente. Ahora puedes organizar tus hábitos."
            });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCategory(int id, CreateCategoryRequest request)
        {
            var userId = GetUserId();
            var category = await _context.HabitCategories
                .FirstOrDefaultAsync(hc => hc.Id == id && hc.UserId == userId);

            if (category == null)
                return NotFound();

            category.Name = request.Name;
            category.Color = request.Color;

            await _context.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCategory(int id)
        {
            var userId = GetUserId();
            var category = await _context.HabitCategories
                .FirstOrDefaultAsync(hc => hc.Id == id && hc.UserId == userId);

            if (category == null)
                return NotFound(new { message = "❌ Categoría no encontrada." });

            // Verificar si hay hábitos usando esta categoría
            var habitsUsingCategory = await _context.HabitCategoryRelations
                .AnyAsync(hcr => hcr.CategoryId == id);

            if (habitsUsingCategory)
                return BadRequest(new { message = "⚠️ No se puede eliminar la categoría: está siendo usada por uno o más hábitos." });

            _context.HabitCategories.Remove(category);
            await _context.SaveChangesAsync();

            return Ok(new { message = "🗑️ Categoría eliminada exitosamente." });
        }

        [HttpGet("{id}/habits")]
        public async Task<ActionResult<IEnumerable<Habit>>> GetHabitsByCategory(int id)
        {
            var userId = GetUserId();

            // Verificar que la categoría pertenezca al usuario
            var category = await _context.HabitCategories
                .FirstOrDefaultAsync(hc => hc.Id == id && hc.UserId == userId);

            if (category == null)
                return NotFound("Category not found");

            var habits = await _context.HabitCategoryRelations
                .Where(hcr => hcr.CategoryId == id)
                .Include(hcr => hcr.Habit)
                .Where(hcr => hcr.Habit.IsActive)
                .Select(hcr => hcr.Habit)
                .ToListAsync();

            return Ok(habits);
        }

        private int GetUserId()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdClaim, out int userId))
            {
                return userId;
            }
            throw new UnauthorizedAccessException("Invalid user ID");
        }
    }
}