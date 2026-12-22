using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SportsClub.Api.Data;
using SportsClub.Api.Models;

namespace SportsClub.Api.Controllers;

[ApiController]
[Route("api/contact")]
public sealed class ContactController : ControllerBase
{
    private readonly SportsClubDbContext _db;
    public ContactController(SportsClubDbContext db) => _db = db;

    [HttpPost]
    [AllowAnonymous]
    public async Task<IActionResult> Submit(ContactRequest request)
    {
        var entry = new ContactMessage
        {
            Name = request.Name.Trim(), Email = request.Email.Trim().ToLowerInvariant(),
            Mobile = request.Mobile.Trim(), Subject = request.Subject.Trim(), Message = request.Message.Trim()
        };
        _db.ContactMessages.Add(entry);
        await _db.SaveChangesAsync();
        return Accepted(new { id = entry.Id, message = "Your message has been received." });
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAll([FromQuery] string? search)
    {
        var query = _db.ContactMessages.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(message => message.Name.Contains(search) || message.Email.Contains(search) || message.Subject.Contains(search));
        return Ok(await query.OrderByDescending(message => message.CreatedAtUtc).ToListAsync());
    }

    [HttpGet("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Get(int id)
    {
        var message = await _db.ContactMessages.FindAsync(id);
        return message is null ? NotFound() : Ok(message);
    }

    [HttpPut("{id:int}/read")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> MarkRead(int id)
    {
        var message = await _db.ContactMessages.FindAsync(id);
        if (message is null) return NotFound();
        message.IsRead = true;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var message = await _db.ContactMessages.FindAsync(id);
        if (message is null) return NotFound();
        _db.ContactMessages.Remove(message);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    public sealed class ContactRequest
    {
        [Required, StringLength(120, MinimumLength = 2)] public string Name { get; set; } = string.Empty;
        [Required, EmailAddress, StringLength(254)] public string Email { get; set; } = string.Empty;
        [Required, Phone, StringLength(20)] public string Mobile { get; set; } = string.Empty;
        [Required, StringLength(160, MinimumLength = 2)] public string Subject { get; set; } = string.Empty;
        [Required, StringLength(2000, MinimumLength = 5)] public string Message { get; set; } = string.Empty;
    }
}
