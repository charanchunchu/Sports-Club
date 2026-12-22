using System.Security.Claims;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SportsClub.Api.Data;
using SportsClub.Api.Models;

namespace SportsClub.Api.Controllers;

[ApiController]
[Route("api/registrations/me")]
[Authorize(Roles = "Member")]
public sealed class MyRegistrationsController : ControllerBase
{
    private readonly SportsClubDbContext _db;
    public MyRegistrationsController(SportsClubDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetMine()
    {
        var memberId = GetMemberId();
        if (memberId is null) return NotFound();
        var rows = await _db.Registrations.AsNoTracking().Where(item => item.MemberId == memberId)
            .OrderByDescending(item => item.RegisteredAtUtc)
            .Select(item => new { item.Id, item.MemberId, item.Type, item.EventId, eventName = item.Event == null ? null : item.Event.Title, item.RegisteredAtUtc })
            .ToListAsync();
        return Ok(rows);
    }

    [HttpPost]
    public async Task<IActionResult> RegisterForEvent(RegisterForEventRequest request)
    {
        var memberId = GetMemberId();
        if (memberId is null) return NotFound();
        if (!await _db.Members.AnyAsync(member => member.Id == memberId && member.Status == "Active"))
            return Forbid();
        var eventItem = await _db.Events.SingleOrDefaultAsync(item => item.Id == request.EventId);
        if (eventItem is null) return NotFound(new { message = "Event not found." });
        if (eventItem.Status != "Upcoming" || eventItem.EventDate < DateOnly.FromDateTime(DateTime.UtcNow))
            return Conflict(new { message = "This event is no longer accepting registrations." });
        if (await _db.Registrations.AnyAsync(item => item.MemberId == memberId && item.EventId == request.EventId && item.Type == "Event"))
            return Conflict(new { message = "You are already registered for this event." });
        var registration = new Registration { MemberId = memberId.Value, EventId = request.EventId, Type = "Event", RegisteredAtUtc = DateTime.UtcNow };
        _db.Registrations.Add(registration);
        try { await _db.SaveChangesAsync(); }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "You are already registered for this event." });
        }
        return CreatedAtAction(nameof(GetMine), new { id = registration.Id }, new { registration.Id, message = "Event registration complete." });
    }

    private int? GetMemberId() => int.TryParse(User.FindFirstValue("member_id"), out var id) ? id : null;

    public sealed class RegisterForEventRequest
    {
        [Range(1, int.MaxValue)] public int EventId { get; set; }
    }
}
