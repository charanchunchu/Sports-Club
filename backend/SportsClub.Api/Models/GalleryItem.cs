
namespace SportsClub.Api.Models;

public class GalleryItem
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Category { get; set; } = string.Empty;

    public string ImageUrl { get; set; } = string.Empty;

    public string? CloudinaryPublicId { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
