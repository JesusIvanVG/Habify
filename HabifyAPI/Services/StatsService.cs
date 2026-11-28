using HabifyAPI.Data;
using HabifyAPI.Models;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;
using System.Threading.Tasks;
using System.Collections.Generic;

namespace HabifyAPI.Services
{
    public class StatsService : IStatsService
    {
        private readonly ApplicationDbContext _context;

        public StatsService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task UpdateStreakAsync(int habitId, DateTime? currentEntryDate = null)
        {
            var habit = await _context.Habits.FindAsync(habitId);
            if (habit == null) return;

            // 1. Obtener configuración de horario
            var schedule = await _context.HabitSchedules
                .FirstOrDefaultAsync(hs => hs.HabitId == habitId);

            var distinctDates = await _context.HabitEntries
                .Where(he => he.HabitId == habitId && he.Completed)
                .Select(he => he.EntryDate)
                .Distinct()
                .ToListAsync();

            // Ordenamos en memoria para evitar conflictos de traducción SQL
            var completedDates = distinctDates
                .OrderByDescending(d => d)
                .ToList();

            if (!completedDates.Any())
            {
                UpdateHabitStreak(habit, 0);
                await _context.SaveChangesAsync();
                return;
            }

            // 3. Fecha de referencia (Hoy)
            var referenceDate = currentEntryDate?.Date ?? DateTime.UtcNow.Date;
            
            // Última vez que se completó
            var lastCompletionDate = completedDates.First().Date;
            
            // Verificamos si la racha sigue viva naturalmente
            if (IsStreakAlive(schedule, referenceDate, lastCompletionDate))
            {
                // Todo bien, calculamos la racha normal
                int currentStreak = CalculateStreakLength(schedule, completedDates);
                UpdateHabitStreak(habit, currentStreak);
            }
            else
            {

                
                var freeze = await _context.StreakFreezes
                    .FirstOrDefaultAsync(sf => sf.UserId == habit.UserId && sf.HabitId == habitId && !sf.IsUsed);

                if (freeze != null)
                {
                    // 🧊 ¡SALVADO POR EL CONGELADOR!
                    freeze.IsUsed = true;
                    freeze.FreezeDate = referenceDate.AddDays(-1); // Registramos que se usó para cubrir el hueco
                    
                    // Lógica: Mantenemos la racha que tenía + 1 (por el día de hoy si es que cumplió hoy)
                    int savedStreak = habit.CurrentStreak + 1;
                    UpdateHabitStreak(habit, savedStreak);
                }
                else
                {
                    // No hay escudo, racha a 0 :(
                    UpdateHabitStreak(habit, 0);
                }
            }

            await _context.SaveChangesAsync();
        }

        private void UpdateHabitStreak(Habit habit, int streak)
        {
            habit.CurrentStreak = streak;
            if (streak > habit.LongestStreak)
            {
                habit.LongestStreak = streak;
            }
        }

        private bool IsStreakAlive(HabitSchedule? schedule, DateTime today, DateTime lastCompletion)
        {
            // Si se hizo hoy o ayer, siempre está viva
            if ((today - lastCompletion).Days <= 1) return true;

            // Si no hay horario, asumimos diario
            if (schedule == null) return false; 

            // Revisamos los días intermedios
            var currentDate = today.AddDays(-1); 
            
            while (currentDate > lastCompletion)
            {
                if (IsHabitScheduledForDate(schedule, currentDate))
                {
                    // Hubo un día obligatorio que se saltó -> Racha Rota
                    return false; 
                }
                currentDate = currentDate.AddDays(-1);
            }

            return true;
        }

        private int CalculateStreakLength(HabitSchedule? schedule, List<DateTime> completedDates)
        {
            int streak = 1;
            if (completedDates.Count == 0) return 0;

            var currentDate = completedDates[0]; 

            for (int i = 1; i < completedDates.Count; i++)
            {
                var previousDate = completedDates[i];
                
                // Revisar huecos entre fechas
                var gapDay = currentDate.AddDays(-1);
                bool streakBroken = false;

                while (gapDay > previousDate)
                {
                    if (IsHabitScheduledForDate(schedule, gapDay))
                    {
                        streakBroken = true;
                        break;
                    }
                    gapDay = gapDay.AddDays(-1);
                }

                if (streakBroken) break;

                streak++;
                currentDate = previousDate;
            }

            return streak;
        }

        private bool IsHabitScheduledForDate(HabitSchedule? schedule, DateTime date)
        {
            if (schedule == null || schedule.Type == ScheduleType.Daily) return true;

            if (schedule.Type == ScheduleType.SpecificDays)
            {
                int dayOfWeek = (int)date.DayOfWeek;
                if (string.IsNullOrEmpty(schedule.DaysOfWeek)) return false;
                
                var allowedDays = schedule.DaysOfWeek.Split(',').Select(int.Parse);
                return allowedDays.Contains(dayOfWeek);
            }

            return true; 
        }

        public async Task UpdateDailyStatsAsync(int userId, DateTime date)
        {
            var totalHabits = await _context.Habits.CountAsync(h => h.UserId == userId && h.IsActive);
            
            var completedHabits = await _context.HabitEntries
                .CountAsync(he => he.Habit.UserId == userId && he.EntryDate == date.Date && he.Completed);

            decimal completionRate = totalHabits > 0 ? (decimal)completedHabits / totalHabits * 100 : 0;

            var dailyStat = await _context.DailyStats
                .FirstOrDefaultAsync(ds => ds.UserId == userId && ds.StatDate == date.Date);

            if (dailyStat == null)
            {
                dailyStat = new DailyStats
                {
                    UserId = userId,
                    StatDate = date.Date,
                    TotalHabits = totalHabits,
                    CompletedHabits = completedHabits,
                    CompletionRate = completionRate
                };
                _context.DailyStats.Add(dailyStat);
            }
            else
            {
                dailyStat.TotalHabits = totalHabits;
                dailyStat.CompletedHabits = completedHabits;
                dailyStat.CompletionRate = completionRate;
            }
            await _context.SaveChangesAsync();
        }

        public async Task<object> GetWeeklyStatsAsync(int userId)
        {
             var startDate = DateTime.UtcNow.Date.AddDays(-6);
             var stats = await _context.DailyStats
                .Where(ds => ds.UserId == userId && ds.StatDate >= startDate)
                .OrderBy(ds => ds.StatDate)
                .ToListAsync();

            return stats.Select(s => new
            {
                s.StatDate,
                s.CompletionRate,
                s.CompletedHabits,
                s.TotalHabits
            });
        }

        public async Task<object> GetMonthlyStatsAsync(int userId)
        {
            var startDate = DateTime.UtcNow.Date.AddDays(-29);
            var stats = await _context.DailyStats
                .Where(ds => ds.UserId == userId && ds.StatDate >= startDate)
                .ToListAsync();

            var weeklyStats = stats
                .GroupBy(ds => System.Globalization.ISOWeek.GetWeekOfYear(ds.StatDate))
                .Select(g => new
                {
                    Week = g.Key,
                    AverageCompletionRate = g.Average(ds => (double)ds.CompletionRate),
                    TotalCompletedHabits = g.Sum(ds => ds.CompletedHabits)
                })
                .ToList();

            return weeklyStats;
        }
    }
}