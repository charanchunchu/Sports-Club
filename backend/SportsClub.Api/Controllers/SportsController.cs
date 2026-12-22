
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SportsClub.Api.Data;
using SportsClub.Api.Models;

namespace SportsClub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SportsController : ControllerBase
{
    private readonly SportsClubDbContext _context;

    public SportsController(SportsClubDbContext context)
    {
        _context = context;
    }

    // GET: api/sports
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<Sport>>> GetSports()
    {
        var query = _context.Sports.AsNoTracking();
        if (!User.IsInRole("Admin")) query = query.Where(sport => sport.IsActive);
        var sports = await query
            .OrderBy(s => s.Name)
            .ToListAsync();

        return Ok(sports);
    }

    // GET: api/sports/1
    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<ActionResult<Sport>> GetSport(int id)
    {
        var sport = await _context.Sports.FindAsync(id);

        if (sport == null)
            return NotFound(new { message = "Sport not found." });

        return Ok(sport);
    }

    // POST: api/sports
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<Sport>> CreateSport(
        CreateSportRequest request)
    {
        var name = request.Name.Trim();

        if (await _context.Sports.AnyAsync(s => s.Name == name))
            return Conflict(new { message = "Sport already exists." });

        var sport = new Sport
        {
            Name = name,
            Description = request.Description?.Trim() ?? "",
            Icon = request.Icon?.Trim() ?? "",
            IsActive = true,
            CreatedAtUtc = DateTime.UtcNow
        };

        _context.Sports.Add(sport);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetSport),
            new { id = sport.Id },
            sport);
    }

    // PUT: api/sports/1
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateSport(
        int id,
        UpdateSportRequest request)
    {
        var sport = await _context.Sports.FindAsync(id);

        if (sport == null)
            return NotFound(new { message = "Sport not found." });

        var name = request.Name.Trim();

        if (await _context.Sports.AnyAsync(
            s => s.Name == name && s.Id != id))
        {
            return Conflict(new { message = "Sport name already exists." });
        }

        sport.Name = name;
        sport.Description = request.Description?.Trim() ?? "";
        sport.Icon = request.Icon?.Trim() ?? "";
        sport.IsActive = request.IsActive;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/sports/1
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteSport(int id)
    {
        var sport = await _context.Sports.FindAsync(id);

        if (sport == null)
            return NotFound(new { message = "Sport not found." });

        var hasMembers = await _context.Members.AnyAsync(member => member.SportId == id);
        var hasEvents = await _context.Events.AnyAsync(eventItem => eventItem.SportId == id);
        if (hasMembers || hasEvents)
            return Conflict(new { message = "This sport is referenced by members or events. Deactivate it instead of deleting it." });

        _context.Sports.Remove(sport);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}

public class CreateSportRequest
{
    [Required]
    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Description { get; set; }

    [MaxLength(20)]
    public string? Icon { get; set; }
}

public class UpdateSportRequest
{
    [Required]
    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Description { get; set; }

    [MaxLength(20)]
    public string? Icon { get; set; }

    public bool IsActive { get; set; }
}
