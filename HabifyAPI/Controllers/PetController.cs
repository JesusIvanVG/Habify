using HabifyAPI.Data;
using HabifyAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace HabifyAPI.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class PetController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public PetController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetPet()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            
            var pet = await _context.Pets.FirstOrDefaultAsync(p => p.UserId == userId);
            
            if (pet == null)
            {
                // Auto-create pet if missing (first time)
                pet = new Pet { UserId = userId };
                _context.Pets.Add(pet);
                await _context.SaveChangesAsync();
            }

            return Ok(pet);
        }

        [HttpPost("sync")]
        public async Task<IActionResult> SyncPet([FromBody] Pet updatedPet)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            
            var pet = await _context.Pets.FirstOrDefaultAsync(p => p.UserId == userId);
            if (pet == null) return NotFound("Pet not found");

            // Update stats
            pet.Level = updatedPet.Level;
            pet.Experience = updatedPet.Experience;
            pet.Happiness = updatedPet.Happiness;
            pet.Hunger = updatedPet.Hunger;
            pet.LastInteraction = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return Ok(pet);
        }
    }
}
