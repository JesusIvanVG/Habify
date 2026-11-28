namespace HabifyAPI.DTOs
{
    public class BuyItemRequest
    {
        public string ItemName { get; set; } = string.Empty;
        public int Price { get; set; }
    }
}