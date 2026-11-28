using Microsoft.EntityFrameworkCore;
using HabifyAPI.Models;

namespace HabifyAPI.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<Habit> Habits { get; set; }
        public DbSet<HabitEntry> HabitEntries { get; set; }
        public DbSet<HabitCategory> HabitCategories { get; set; }
        public DbSet<HabitCategoryRelation> HabitCategoryRelations { get; set; }
        public DbSet<DailyStats> DailyStats { get; set; }
        public DbSet<UserStats> UserStats { get; set; }
        public DbSet<Achievement> Achievements { get; set; }
        public DbSet<UserAchievement> UserAchievements { get; set; }
        public DbSet<StreakFreeze> StreakFreezes { get; set; }

        public DbSet<HabitSchedule> HabitSchedules { get; set; }
        
        // --- NEW GAMIFICATION TABLES ---
        public DbSet<ShopItem> ShopItems { get; set; }
        public DbSet<UserItem> UserItems { get; set; }
        public DbSet<Pet> Pets { get; set; }
        public DbSet<FriendRequest> FriendRequests { get; set; }
        public DbSet<Friendship> Friendships { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // User configuration
            modelBuilder.Entity<User>(entity =>
            {
                entity.HasIndex(u => u.Username).IsUnique();
                entity.HasIndex(u => u.Email).IsUnique();
                entity.Property(u => u.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            });

            // Habit configuration
            modelBuilder.Entity<Habit>(entity =>
            {
                entity.HasOne(h => h.User)
                    .WithMany()
                    .HasForeignKey(h => h.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.Property(h => h.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
                entity.Property(h => h.Color).HasDefaultValue("#8B0000");
                entity.Property(h => h.Icon).HasDefaultValue("🌟");
                entity.Property(h => h.TargetFrequency).HasDefaultValue(7);
                entity.Property(h => h.CurrentStreak).HasDefaultValue(0);
                entity.Property(h => h.LongestStreak).HasDefaultValue(0);
                entity.Property(h => h.IsActive).HasDefaultValue(true);
            });

            // HabitEntry configuration
            modelBuilder.Entity<HabitEntry>(entity =>
            {
                entity.HasIndex(he => new { he.HabitId, he.EntryDate }).IsUnique();
                
                entity.HasOne(he => he.Habit)
                    .WithMany(h => h.HabitEntries)
                    .HasForeignKey(he => he.HabitId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.Property(he => he.Completed).HasDefaultValue(false);
                entity.Property(he => he.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            });

            // HabitCategory configuration
            modelBuilder.Entity<HabitCategory>(entity =>
            {
                entity.HasOne(hc => hc.User)
                    .WithMany()
                    .HasForeignKey(hc => hc.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.Property(hc => hc.Color).HasDefaultValue("#6c757d");
                entity.Property(hc => hc.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            });

            // HabitCategoryRelation configuration
            modelBuilder.Entity<HabitCategoryRelation>(entity =>
            {
                entity.HasKey(hcr => new { hcr.HabitId, hcr.CategoryId });
                
                entity.HasOne(hcr => hcr.Habit)
                    .WithMany(h => h.HabitCategoryRelations)
                    .HasForeignKey(hcr => hcr.HabitId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.HasOne(hcr => hcr.Category)
                    .WithMany()
                    .HasForeignKey(hcr => hcr.CategoryId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // DailyStats configuration
            modelBuilder.Entity<DailyStats>(entity =>
            {
                entity.HasIndex(ds => new { ds.UserId, ds.StatDate }).IsUnique();
                entity.HasOne(ds => ds.User)
                    .WithMany()
                    .HasForeignKey(ds => ds.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.Property(ds => ds.CompletionRate).HasPrecision(5, 2);
                entity.Property(ds => ds.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            });

            // UserStats
            modelBuilder.Entity<UserStats>(entity =>
            {
                entity.HasKey(us => us.Id);
                entity.HasIndex(us => us.UserId).IsUnique();
                entity.HasOne(us => us.User)
                    .WithMany()
                    .HasForeignKey(us => us.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // Achievements
            modelBuilder.Entity<Achievement>(entity =>
            {
                entity.HasKey(a => a.Id);
                entity.Property(a => a.Type).HasConversion<string>();
            });

            // UserAchievements
            modelBuilder.Entity<UserAchievement>(entity =>
            {
                entity.HasKey(ua => ua.Id);
                entity.HasIndex(ua => new { ua.UserId, ua.AchievementId }).IsUnique();
                entity.HasOne(ua => ua.User)
                    .WithMany()
                    .HasForeignKey(ua => ua.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
                entity.HasOne(ua => ua.Achievement)
                    .WithMany()
                    .HasForeignKey(ua => ua.AchievementId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // StreakFreezes
            modelBuilder.Entity<StreakFreeze>(entity =>
            {
                entity.HasKey(sf => sf.Id);
                entity.HasOne(sf => sf.User)
                    .WithMany()
                    .HasForeignKey(sf => sf.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
                entity.HasOne(sf => sf.Habit)
                    .WithMany()
                    .HasForeignKey(sf => sf.HabitId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // HabitSchedules
            modelBuilder.Entity<HabitSchedule>(entity =>
            {
                entity.HasKey(hs => hs.Id);
                entity.HasOne(hs => hs.Habit)
                    .WithMany()
                    .HasForeignKey(hs => hs.HabitId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // Pet configuration
            modelBuilder.Entity<Pet>(entity =>
            {
                entity.HasIndex(p => p.UserId).IsUnique(); 
                entity.HasOne(p => p.User)
                    .WithMany()
                    .HasForeignKey(p => p.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // Shop configurations
            modelBuilder.Entity<UserItem>(entity =>
            {
                entity.HasOne(ui => ui.User)
                    .WithMany()
                    .HasForeignKey(ui => ui.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.HasOne(ui => ui.ShopItem)
                    .WithMany()
                    .HasForeignKey(ui => ui.ShopItemId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            // Social configurations
            modelBuilder.Entity<FriendRequest>(entity =>
            {
                entity.HasOne(fr => fr.Sender)
                    .WithMany()
                    .HasForeignKey(fr => fr.SenderId)
                    .OnDelete(DeleteBehavior.NoAction); 

                entity.HasOne(fr => fr.Receiver)
                    .WithMany()
                    .HasForeignKey(fr => fr.ReceiverId)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            modelBuilder.Entity<Friendship>(entity =>
            {
                entity.HasOne(f => f.User1)
                    .WithMany()
                    .HasForeignKey(f => f.User1Id)
                    .OnDelete(DeleteBehavior.NoAction); 

                entity.HasOne(f => f.User2)
                    .WithMany()
                    .HasForeignKey(f => f.User2Id)
                    .OnDelete(DeleteBehavior.NoAction);
            });
        }
    }
}