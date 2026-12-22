using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SportsClub.Api.Data;

namespace SportsClub.Api.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize(Roles = "Admin")]
public sealed class DashboardController : ControllerBase
{
    private readonly SportsClubDbContext _db;
    public DashboardController(SportsClubDbContext db) => _db = db;

    [HttpGet("statistics")]
    public async Task<IActionResult> Statistics()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var result = new
        {
            totalMembers = await _db.Members.CountAsync(),
            activeMembers = await _db.Members.CountAsync(member => member.Status == "Active"),
            inactiveMembers = await _db.Members.CountAsync(member => member.Status != "Active"),
            totalSports = await _db.Sports.CountAsync(),
            totalEvents = await _db.Events.CountAsync(),
            upcomingEvents = await _db.Events.CountAsync(item => item.EventDate >= today && item.Status == "Upcoming"),
            totalRegistrations = await _db.Registrations.CountAsync(),
            membershipRegistrations = await _db.Registrations.CountAsync(item => item.Type == "Membership"),
            eventRegistrations = await _db.Registrations.CountAsync(item => item.Type == "Event"),
            unreadContactMessages = await _db.ContactMessages.CountAsync(message => !message.IsRead)
        };
        return Ok(result);
    }

    [HttpGet("reports")]
    public async Task<IActionResult> Reports([FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var start = DateTime.SpecifyKind(from?.Date ?? DateTime.UtcNow.AddMonths(-11).Date, DateTimeKind.Utc);
        var end = DateTime.SpecifyKind((to?.Date ?? DateTime.UtcNow.Date).AddDays(1), DateTimeKind.Utc);
        if (start >= end) return BadRequest(new { message = "The start date must be before the end date." });

        var registrations = _db.Registrations.AsNoTracking().Where(item => item.RegisteredAtUtc >= start && item.RegisteredAtUtc < end);
        var monthly = await registrations
            .GroupBy(item => new { item.RegisteredAtUtc.Year, item.RegisteredAtUtc.Month, item.Type })
            .Select(group => new { group.Key.Year, group.Key.Month, group.Key.Type, count = group.Count() })
            .OrderBy(item => item.Year).ThenBy(item => item.Month)
            .ToListAsync();
        var sportDistribution = await _db.Members.AsNoTracking()
            .GroupBy(member => member.Sport.Name)
            .Select(group => new { sport = group.Key, count = group.Count() })
            .OrderByDescending(item => item.count)
            .ToListAsync();
        var eventParticipation = await _db.Registrations.AsNoTracking()
            .Where(item => item.Type == "Event" && item.EventId != null && item.RegisteredAtUtc >= start && item.RegisteredAtUtc < end)
            .GroupBy(item => item.Event!.Title)
            .Select(group => new { eventName = group.Key, count = group.Count() })
            .OrderByDescending(item => item.count).Take(20)
            .ToListAsync();
        return Ok(new { from = start, to = end.AddDays(-1), monthlyRegistrations = monthly, sportDistribution, eventParticipation });
    }

    [HttpGet("recent-registrations")]
    public async Task<IActionResult> RecentRegistrations([FromQuery] int limit = 8)
    {
        limit = Math.Clamp(limit, 1, 50);
        var rows = await _db.Registrations.AsNoTracking()
            .OrderByDescending(item => item.RegisteredAtUtc).Take(limit)
            .Select(item => new
            {
                item.Id, item.MemberId, memberName = item.Member.Name, item.Type,
                eventName = item.Event == null ? null : item.Event.Title,
                item.RegisteredAtUtc
            }).ToListAsync();
        return Ok(rows);
    }
}
