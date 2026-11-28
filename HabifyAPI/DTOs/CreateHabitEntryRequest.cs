using System;

namespace HabifyAPI.DTOs
{
    public class CreateHabitEntryRequest
    {
        public int HabitId { get; set; }
        public bool Completed { get; set; }
        public string? Notes { get; set; }
        public decimal? Value { get; set; } 
        public DateTime? Date { get; set; }
    }
}