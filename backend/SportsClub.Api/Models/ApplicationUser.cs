using Microsoft.AspNetCore.Identity;

namespace SportsClub.Api.Models;

public sealed class ApplicationUser : IdentityUser
{
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
