
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using SportsClub.Api.Data;
using SportsClub.Api.Models;
using System.ComponentModel.DataAnnotations;

namespace SportsClub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EventsController : ControllerBase
{
    private readonly SportsClubDbContext _context;

    public EventsController(SportsClubDbContext context)
    {
        _context = context;
    }

    // GET: api/events
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<object>>> GetEvents()
    {
        var eventsQuery = _context.Events.AsNoTracking();
        if (!User.IsInRole("Admin")) eventsQuery = eventsQuery.Where(item => item.Status != "Cancelled");
        var events = await eventsQuery
            .Include(e => e.Sport)
            .OrderBy(e => e.EventDate)
            .Select(e => new
            {
                e.Id,
                e.Title,
                SportId = e.SportId,
                Sport = e.Sport.Name,
                Date = e.EventDate.ToString("yyyy-MM-dd"),
                Time = e.EventTime.ToString("HH:mm"),
                e.Location,
                e.Description,
                e.Status,
                e.CreatedAtUtc
            })
            .ToListAsync();

        return Ok(events);
    }

    // GET: api/events/1
    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetEvent(int id)
    {
        var isAdmin = User.IsInRole("Admin");
        var eventItem = await _context.Events
            .Include(e => e.Sport)
            .FirstOrDefaultAsync(e => e.Id == id && (isAdmin || e.Status != "Cancelled"));

        if (eventItem == null)
            return NotFound(new { message = "Event not found." });

        return Ok(new
        {
            eventItem.Id,
            eventItem.Title,
            eventItem.SportId,
            Sport = eventItem.Sport.Name,
            Date = eventItem.EventDate.ToString("yyyy-MM-dd"),
            Time = eventItem.EventTime.ToString("HH:mm"),
            eventItem.Location,
            eventItem.Description,
            eventItem.Status,
            eventItem.CreatedAtUtc
        });
    }

    // POST: api/events
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateEvent(CreateEventRequest request)
    {
        var sport = await _context.Sports
            .FindAsync(request.SportId);

        if (sport == null)
            return BadRequest(new { message = "Selected sport does not exist." });

        var eventItem = new ClubEvent
        {
            Title = request.Title.Trim(),
            SportId = request.SportId,
            EventDate = request.EventDate,
            EventTime = request.EventTime,
            Location = request.Location.Trim(),
            Description = request.Description.Trim(),
            Status = request.Status,
            CreatedAtUtc = DateTime.UtcNow
        };

        _context.Events.Add(eventItem);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetEvent),
            new { id = eventItem.Id },
            new { id = eventItem.Id, message = "Event created successfully." }
        );
    }

    // PUT: api/events/1
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateEvent(
        int id,
        UpdateEventRequest request)
    {
        var eventItem = await _context.Events.FindAsync(id);

        if (eventItem == null)
            return NotFound(new { message = "Event not found." });

        var sportExists = await _context.Sports
            .AnyAsync(s => s.Id == request.SportId);

        if (!sportExists)
            return BadRequest(new { message = "Selected sport does not exist." });

        eventItem.Title = request.Title.Trim();
        eventItem.SportId = request.SportId;
        eventItem.EventDate = request.EventDate;
        eventItem.EventTime = request.EventTime;
        eventItem.Location = request.Location.Trim();
        eventItem.Description = request.Description.Trim();
        eventItem.Status = request.Status;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/events/1
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteEvent(int id)
    {
        var eventItem = await _context.Events.FindAsync(id);

        if (eventItem == null)
            return NotFound(new { message = "Event not found." });

        if (await _context.Registrations.AnyAsync(registration => registration.EventId == id))
            return Conflict(new { message = "This event has registrations and cannot be deleted. Cancel the event to preserve its history." });

        _context.Events.Remove(eventItem);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}

public class CreateEventRequest
{
    [Required]
    [MaxLength(150)]
    public string Title { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int SportId { get; set; }

    public DateOnly EventDate { get; set; }

    public TimeOnly EventTime { get; set; }

    [Required]
    [MaxLength(200)]
    public string Location { get; set; } = string.Empty;

    [Required]
    [MaxLength(1000)]
    public string Description { get; set; } = string.Empty;

    [Required]
    [RegularExpression("^(Upcoming|Completed|Cancelled)$")]
    public string Status { get; set; } = "Upcoming";
}

public class UpdateEventRequest : CreateEventRequest
{
}
