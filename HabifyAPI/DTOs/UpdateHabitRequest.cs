namespace HabifyAPI.DTOs
{
    public class UpdateHabitRequest
    {
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Color { get; set; } = "#8B0000";
        public string Icon { get; set; } = "🌟";
        public int TargetFrequency { get; set; } = 7;
        public List<int> CategoryIds { get; set; } = new();
    }
}