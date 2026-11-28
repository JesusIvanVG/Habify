using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using HabifyAPI.Data;
using HabifyAPI.Models;
using HabifyAPI.Services;
using Xunit;

namespace HabifyAPI.Tests
{
    public class GamificationServiceTests
    {
        private DbContextOptions<ApplicationDbContext> CreateNewContextOptions()
        {
            // Crea un proveedor de base de datos en memoria único para cada prueba
            return new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .ConfigureWarnings(x => x.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning))
                .Options;
        }

        [Fact]
        public async Task DetermineDifficultyRewards_ShouldAwardMoreXpAndCoinsForHardKeywords()
        {
            // Arrange
            var options = CreateNewContextOptions();
            using var context = new ApplicationDbContext(options);
            
            var user = new User { Id = 1, Username = "testuser", Email = "test@test.com", PasswordHash = "hash" };
            context.Users.Add(user);
            
            // "Gimnasio" es una palabra clave Difícil (Hard) -> 15 XP, 5 Monedas
            var hardHabit = new Habit { Id = 10, UserId = 1, Name = "Ir al gimnasio hoy", IsActive = true };
            context.Habits.Add(hardHabit);
            
            await context.SaveChangesAsync();
            
            var service = new GamificationService(context, NullLogger<GamificationService>.Instance);

            // Act
            var (xp, coins, _) = await service.CalculateRewardsAsync(hardHabit.Id, isPerfectDay: false);

            // Assert
            Assert.Equal(15, xp);
            Assert.Equal(5, coins);
        }

        [Fact]
        public async Task DetermineDifficultyRewards_ShouldAwardLessXpAndCoinsForEasyKeywords()
        {
            // Arrange
            var options = CreateNewContextOptions();
            using var context = new ApplicationDbContext(options);
            
            var user = new User { Id = 1, Username = "testuser", Email = "test@test.com", PasswordHash = "hash" };
            context.Users.Add(user);
            
            // "Agua" es una palabra clave Fácil (Easy) -> 5 XP, 1 Moneda
            var easyHabit = new Habit { Id = 11, UserId = 1, Name = "Tomar 2L de agua", IsActive = true };
            context.Habits.Add(easyHabit);
            
            await context.SaveChangesAsync();
            
            var service = new GamificationService(context, NullLogger<GamificationService>.Instance);

            // Act
            var (xp, coins, _) = await service.CalculateRewardsAsync(easyHabit.Id, isPerfectDay: false);

            // Assert
            Assert.Equal(5, xp);
            Assert.Equal(1, coins);
        }

        [Fact]
        public async Task DetermineDifficultyRewards_ShouldAwardDefaultValuesForStandardHabit()
        {
            // Arrange
            var options = CreateNewContextOptions();
            using var context = new ApplicationDbContext(options);
            
            var user = new User { Id = 1, Username = "testuser", Email = "test@test.com", PasswordHash = "hash" };
            context.Users.Add(user);
            
            // "Limpiar casa" es un hábito Estándar -> 10 XP, 3 Monedas
            var normalHabit = new Habit { Id = 12, UserId = 1, Name = "Limpiar casa", IsActive = true };
            context.Habits.Add(normalHabit);
            
            await context.SaveChangesAsync();
            
            var service = new GamificationService(context, NullLogger<GamificationService>.Instance);

            // Act
            var (xp, coins, _) = await service.CalculateRewardsAsync(normalHabit.Id, isPerfectDay: false);

            // Assert
            Assert.Equal(10, xp);
            Assert.Equal(3, coins);
        }

        [Fact]
        public async Task CalculateRewards_ShouldIncludeStreakBonus_WhenStreakIsFiveOrMore()
        {
            // Arrange
            var options = CreateNewContextOptions();
            using var context = new ApplicationDbContext(options);
            
            var user = new User { Id = 1, Username = "testuser", Email = "test@test.com", PasswordHash = "hash" };
            context.Users.Add(user);
            
            // Hábito estándar con racha de 6 -> Debe tener 10 XP base + 5 XP de racha = 15 XP
            var habitWithStreak = new Habit { Id = 13, UserId = 1, Name = "Hábito normal", CurrentStreak = 6, IsActive = true };
            context.Habits.Add(habitWithStreak);
            
            await context.SaveChangesAsync();
            
            var service = new GamificationService(context, NullLogger<GamificationService>.Instance);

            // Act
            var (xp, coins, bonusMsg) = await service.CalculateRewardsAsync(habitWithStreak.Id, isPerfectDay: false);

            // Assert
            Assert.Equal(15, xp); // 10 base + 5 de racha
            Assert.Contains("+Racha", bonusMsg);
        }

        [Fact]
        public async Task CalculateRewards_ShouldIncludePerfectDayBonus_WhenIsPerfectDayIsTrue()
        {
            // Arrange
            var options = CreateNewContextOptions();
            using var context = new ApplicationDbContext(options);
            
            var user = new User { Id = 1, Username = "testuser", Email = "test@test.com", PasswordHash = "hash" };
            context.Users.Add(user);
            
            // Creamos 3 hábitos activos para el usuario
            var h1 = new Habit { Id = 14, UserId = 1, Name = "Hábito 1", IsActive = true };
            var h2 = new Habit { Id = 15, UserId = 1, Name = "Hábito 2", IsActive = true };
            var h3 = new Habit { Id = 16, UserId = 1, Name = "Hábito 3", IsActive = true };
            context.Habits.AddRange(h1, h2, h3);
            
            await context.SaveChangesAsync();
            
            var service = new GamificationService(context, NullLogger<GamificationService>.Instance);

            // Act
            // El bono de día perfecto es activeHabitsCount * 5 XP (3 * 5 = 15 XP) y +10 Monedas
            var (xp, coins, bonusMsg) = await service.CalculateRewardsAsync(h1.Id, isPerfectDay: true);

            // Assert
            Assert.Equal(25, xp); // 10 base + 15 de día perfecto
            Assert.Equal(13, coins); // 3 base + 10 de día perfecto
            Assert.Contains("DÍA PERFECTO", bonusMsg);
        }

        [Fact]
        public async Task UpdateUserStats_ShouldAccumulateExperienceAndCoinsCorrectly()
        {
            // Arrange
            var options = CreateNewContextOptions();
            using var context = new ApplicationDbContext(options);
            
            var user = new User { Id = 2, Username = "anotheruser", Email = "another@test.com", PasswordHash = "hash" };
            context.Users.Add(user);
            
            var stats = new UserStats { UserId = 2, Experience = 50, Coins = 20, Level = 1 };
            context.UserStats.Add(stats);
            
            await context.SaveChangesAsync();
            
            var service = new GamificationService(context, NullLogger<GamificationService>.Instance);

            // Act
            await service.UpdateUserStats(2, xpChange: 40, coinsChange: 15);

            // Assert
            var updatedStats = await context.UserStats.FirstOrDefaultAsync(us => us.UserId == 2);
            Assert.NotNull(updatedStats);
            Assert.Equal(90, updatedStats.Experience);
            Assert.Equal(35, updatedStats.Coins);
        }

        [Fact]
        public async Task UpdateUserStats_ShouldLevelUpUser_WhenXpExceedsRequirement()
        {
            // Arrange
            var options = CreateNewContextOptions();
            using var context = new ApplicationDbContext(options);
            
            var user = new User { Id = 3, Username = "levelupuser", Email = "level@test.com", PasswordHash = "hash" };
            context.Users.Add(user);
            
            // Nivel 1 requiere 100 + (1*50) + (1*1*10) = 160 XP para subir a Nivel 2
            var stats = new UserStats { UserId = 3, Experience = 100, Coins = 10, Level = 1 };
            context.UserStats.Add(stats);
            
            await context.SaveChangesAsync();
            
            var service = new GamificationService(context, NullLogger<GamificationService>.Instance);

            // Act
            // Le damos 80 XP, sumando 180 XP en total (excede los 160 XP requeridos).
            // Subir de nivel otorga +50 monedas de bonificación en GamificationService
            await service.UpdateUserStats(3, xpChange: 80, coinsChange: 5);

            // Assert
            var updatedStats = await context.UserStats.FirstOrDefaultAsync(us => us.UserId == 3);
            Assert.NotNull(updatedStats);
            Assert.Equal(2, updatedStats.Level);
            Assert.Equal(65, updatedStats.Coins); // 10 iniciales + 5 ganados + 50 de bono de nivel
        }

        [Fact]
        public async Task PurchaseStreakFreeze_ShouldDeductCoinsAndCreateFreezeItem_WhenCoinsAreSufficient()
        {
            // Arrange
            var options = CreateNewContextOptions();
            using var context = new ApplicationDbContext(options);
            
            var user = new User { Id = 4, Username = "freezeruser", Email = "freeze@test.com", PasswordHash = "hash" };
            context.Users.Add(user);
            
            var habit = new Habit { Id = 20, UserId = 4, Name = "Hábito a congelar", IsActive = true };
            context.Habits.Add(habit);
            
            // El Streak Freeze cuesta 75 monedas
            var stats = new UserStats { UserId = 4, Experience = 10, Coins = 100, Level = 1 };
            context.UserStats.Add(stats);
            
            await context.SaveChangesAsync();
            
            var service = new GamificationService(context, NullLogger<GamificationService>.Instance);

            // Act
            var success = await service.PurchaseStreakFreeze(4, 20);

            // Assert
            Assert.True(success);
            
            var updatedStats = await context.UserStats.FirstOrDefaultAsync(us => us.UserId == 4);
            Assert.Equal(25, updatedStats.Coins); // 100 - 75 = 25
            
            var freezeCreated = await context.StreakFreezes.FirstOrDefaultAsync(sf => sf.UserId == 4 && sf.HabitId == 20);
            Assert.NotNull(freezeCreated);
            Assert.False(freezeCreated.IsUsed);
        }

        [Fact]
        public async Task PurchaseStreakFreeze_ShouldFailAndNotDeductCoins_WhenCoinsAreInsufficient()
        {
            // Arrange
            var options = CreateNewContextOptions();
            using var context = new ApplicationDbContext(options);
            
            var user = new User { Id = 5, Username = "pooruser", Email = "poor@test.com", PasswordHash = "hash" };
            context.Users.Add(user);
            
            var habit = new Habit { Id = 21, UserId = 5, Name = "Hábito a congelar", IsActive = true };
            context.Habits.Add(habit);
            
            // Saldo insuficiente (50 monedas, cuesta 75)
            var stats = new UserStats { UserId = 5, Experience = 10, Coins = 50, Level = 1 };
            context.UserStats.Add(stats);
            
            await context.SaveChangesAsync();
            
            var service = new GamificationService(context, NullLogger<GamificationService>.Instance);

            // Act
            var success = await service.PurchaseStreakFreeze(5, 21);

            // Assert
            Assert.False(success);
            
            var updatedStats = await context.UserStats.FirstOrDefaultAsync(us => us.UserId == 5);
            Assert.Equal(50, updatedStats.Coins); // Se mantiene igual
            
            var freezeCreated = await context.StreakFreezes.FirstOrDefaultAsync(sf => sf.UserId == 5 && sf.HabitId == 21);
            Assert.Null(freezeCreated); // No se debe haber creado
        }
    }
}
