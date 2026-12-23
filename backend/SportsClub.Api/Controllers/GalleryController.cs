
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using SportsClub.Api.Data;
using SportsClub.Api.Models;
using SportsClub.Api.Services;
using System.ComponentModel.DataAnnotations;

namespace SportsClub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GalleryController : ControllerBase
{
    private readonly SportsClubDbContext _context;
    private readonly CloudinaryService _cloudinaryService;

    public GalleryController(
        SportsClubDbContext context,
        CloudinaryService cloudinaryService)
    {
        _context = context;
        _cloudinaryService = cloudinaryService;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll()
    {
        var galleryItems = await _context.GalleryItems
            .OrderByDescending(g => g.CreatedAtUtc)
            .ToListAsync();

        return Ok(galleryItems);
    }

    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetById(int id)
    {
        var galleryItem = await _context.GalleryItems.FindAsync(id);

        if (galleryItem == null)
            return NotFound(new { message = "Gallery item not found." });

        return Ok(galleryItem);
    }

    // Upload actual image file to Cloudinary
    [HttpPost("upload")]
    [Authorize(Roles = "Admin")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> UploadImage(
        [FromForm] GalleryUploadRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
            return BadRequest(new { message = "Title is required." });

        if (string.IsNullOrWhiteSpace(request.Category))
            return BadRequest(new { message = "Category is required." });

        if (request.Image == null || request.Image.Length == 0)
            return BadRequest(new { message = "Please select an image." });

        if (request.Image.Length > 5 * 1024 * 1024)
            return BadRequest(new { message = "Image size cannot exceed 5 MB." });

        if (!await HasSupportedImageSignatureAsync(request.Image))
            return BadRequest(new { message = "Upload a valid JPEG, PNG, GIF or WebP image." });

        var uploadedImage = await _cloudinaryService.UploadImageAsync(request.Image);

        var galleryItem = new GalleryItem
        {
            Title = request.Title.Trim(),
            Category = request.Category.Trim(),
            ImageUrl = uploadedImage.Url,
            CloudinaryPublicId = uploadedImage.PublicId,
            CreatedAtUtc = DateTime.UtcNow
        };

        _context.GalleryItems.Add(galleryItem);
        await _context.SaveChangesAsync();

        return Ok(galleryItem);
    }

    // Existing URL-based endpoint
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create(GalleryItemRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
            return BadRequest(new { message = "Title is required." });

        if (string.IsNullOrWhiteSpace(request.Category))
            return BadRequest(new { message = "Category is required." });

        if (string.IsNullOrWhiteSpace(request.ImageUrl) ||
            !Uri.TryCreate(request.ImageUrl, UriKind.Absolute, out var imageUri) ||
            (imageUri.Scheme != Uri.UriSchemeHttp &&
             imageUri.Scheme != Uri.UriSchemeHttps))
        {
            return BadRequest(new { message = "A valid image URL is required." });
        }

        var galleryItem = new GalleryItem
        {
            Title = request.Title.Trim(),
            Category = request.Category.Trim(),
            ImageUrl = request.ImageUrl.Trim(),
            CreatedAtUtc = DateTime.UtcNow
        };

        _context.GalleryItems.Add(galleryItem);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById),
            new { id = galleryItem.Id }, galleryItem);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, UpdateGalleryItemRequest request)
    {
        var item = await _context.GalleryItems.FindAsync(id);
        if (item is null) return NotFound(new { message = "Gallery item not found." });
        item.Title = request.Title.Trim();
        item.Category = request.Category.Trim();
        await _context.SaveChangesAsync();
        return Ok(item);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var galleryItem = await _context.GalleryItems.FindAsync(id);

        if (galleryItem == null)
            return NotFound(new { message = "Gallery item not found." });

        if (!string.IsNullOrWhiteSpace(galleryItem.CloudinaryPublicId))
        {
            try
            {
                await _cloudinaryService.DeleteImageAsync(galleryItem.CloudinaryPublicId);
            }
            catch (Exception exception)
            {
                return Problem(detail: exception.Message,
                    title: "The Cloudinary image could not be deleted; the gallery record was retained.",
                    statusCode: StatusCodes.Status502BadGateway);
            }
        }

        _context.GalleryItems.Remove(galleryItem);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Gallery photo deleted successfully." });
    }

    private static async Task<bool> HasSupportedImageSignatureAsync(IFormFile file)
    {
        var signature = new byte[12];
        await using var stream = file.OpenReadStream();
        var count = await stream.ReadAsync(signature);
        if (count >= 8 && signature.AsSpan(0, 8).SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 })) return true;
        if (count >= 3 && signature[0] == 0xFF && signature[1] == 0xD8 && signature[2] == 0xFF) return true;
        if (count >= 6 && (System.Text.Encoding.ASCII.GetString(signature, 0, 6) is "GIF87a" or "GIF89a")) return true;
        return count >= 12 && System.Text.Encoding.ASCII.GetString(signature, 0, 4) == "RIFF" &&
               System.Text.Encoding.ASCII.GetString(signature, 8, 4) == "WEBP";
    }
}

public class GalleryItemRequest
{
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
}

public class GalleryUploadRequest
{
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public IFormFile? Image { get; set; }
}

public sealed class UpdateGalleryItemRequest
{
    [Required, StringLength(120, MinimumLength = 1)] public string Title { get; set; } = string.Empty;
    [Required, StringLength(80, MinimumLength = 1)] public string Category { get; set; } = string.Empty;
}
