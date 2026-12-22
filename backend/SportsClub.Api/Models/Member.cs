namespace SportsClub.Api.Models;

public class Member
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string Mobile { get; set; } = string.Empty;

    public int SportId { get; set; }

    public Sport Sport { get; set; } = null!;

    public DateTime JoinDate { get; set; } = DateTime.UtcNow;

    public string Status { get; set; } = "Active";

    public string? ApplicationUserId { get; set; }
    public ApplicationUser? ApplicationUser { get; set; }
}