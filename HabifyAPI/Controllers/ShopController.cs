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
    public class ShopController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ShopController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetShopItems()
        {
            var items = await _context.ShopItems
                .Where(i => i.IsActive)
                .ToListAsync();
            return Ok(items);
        }

        [HttpPost("buy/{itemId}")]
        public async Task<IActionResult> BuyItem(int itemId)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            
            var userStats = await _context.UserStats.FirstOrDefaultAsync(u => u.UserId == userId);
            if (userStats == null) return BadRequest("User stats not found");

            var item = await _context.ShopItems.FindAsync(itemId);
            if (item == null) return NotFound("Item not found");

            if (userStats.Coins < item.Cost)
            {
                return BadRequest("Not enough coins");
            }

            // Deduct coins
            userStats.Coins -= item.Cost;

            // Add to inventory
            var existingItem = await _context.UserItems
                .FirstOrDefaultAsync(ui => ui.UserId == userId && ui.ShopItemId == itemId);

            if (existingItem != null)
            {
                existingItem.Quantity++;
            }
            else
            {
                var newItem = new UserItem
                {
                    UserId = userId,
                    ShopItemId = itemId,
                    Quantity = 1,
                    AcquiredAt = DateTime.UtcNow
                };
                _context.UserItems.Add(newItem);
            }

            await _context.SaveChangesAsync();

            return Ok(new { message = $"Successfully purchased {item.Name}", newBalance = userStats.Coins });
        }

        [HttpGet("inventory")]
        public async Task<IActionResult> GetInventory()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0"); // Corrected line
            
            var inventory = await _context.UserItems
                .Where(ui => ui.UserId == userId)
                .Include(ui => ui.ShopItem)
                .Select(ui => new 
                {
                    ui.Id,
                    ui.ShopItemId,
                    Name = ui.ShopItem.Name,
                    Description = ui.ShopItem.Description,
                    ui.Quantity,
                    Icon = ui.ShopItem.Icon,
                    Type = ui.ShopItem.Type
                })
                .ToListAsync();

            return Ok(inventory);
        }
    }
}
