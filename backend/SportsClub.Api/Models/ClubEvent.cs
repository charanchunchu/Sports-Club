
namespace SportsClub.Api.Models;

public class ClubEvent
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public int SportId { get; set; }

    public Sport Sport { get; set; } = null!;

    public DateOnly EventDate { get; set; }

    public TimeOnly EventTime { get; set; }

    public string Location { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string Status { get; set; } = "Upcoming";

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
