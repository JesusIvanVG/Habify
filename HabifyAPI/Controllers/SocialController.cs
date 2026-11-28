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
    public class SocialController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public SocialController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet("leaderboard")]
        public async Task<IActionResult> GetLeaderboard()
        {
            var leaderboard = await _context.UserStats
                .Include(us => us.User)
                .OrderByDescending(us => us.Level)
                .ThenByDescending(us => us.Experience)
                .Take(10)
                .Select(us => new 
                {
                    UserId = us.UserId,
                    Username = us.User.Username,
                    Avatar = us.User.Avatar,
                    Level = us.Level,
                    Experience = us.Experience
                })
                .ToListAsync();

            return Ok(leaderboard);
        }
        
        // Future: Friend requests implementation
    }
}
