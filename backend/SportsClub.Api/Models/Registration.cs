
namespace SportsClub.Api.Models;

public class Registration
{
    public int Id { get; set; }

    public int MemberId { get; set; }
    public Member Member { get; set; } = null!;

    public int? EventId { get; set; }
    public ClubEvent? Event { get; set; }

    // Membership or Event
    public string Type { get; set; } = string.Empty;

    public DateTime RegisteredAtUtc { get; set; } = DateTime.UtcNow;
}
