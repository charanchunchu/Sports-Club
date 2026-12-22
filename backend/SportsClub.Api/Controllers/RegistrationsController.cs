
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using SportsClub.Api.Data;
using SportsClub.Api.Models;

namespace SportsClub.Api.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/[controller]")]
public class RegistrationsController : ControllerBase
{
    private readonly SportsClubDbContext _context;

    public RegistrationsController(SportsClubDbContext context)
    {
        _context = context;
    }

    // GET: api/registrations
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var registrations = await _context.Registrations
            .Include(r => r.Member)
                .ThenInclude(m => m.Sport)
            .Include(r => r.Event)
            .OrderByDescending(r => r.RegisteredAtUtc)
            .Select(r => new
            {
                id = r.Id,
                memberId = r.MemberId,
                name = r.Member.Name,
                email = r.Member.Email,
                mobile = r.Member.Mobile,
                sport = r.Member.Sport.Name,
                type = r.Type,
                eventId = r.EventId,
                eventName = r.Event != null ? r.Event.Title : null,
                registeredAtUtc = r.RegisteredAtUtc
            })
            .ToListAsync();

        return Ok(registrations);
    }

    // GET: api/registrations/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var registration = await _context.Registrations
            .Include(r => r.Member)
                .ThenInclude(m => m.Sport)
            .Include(r => r.Event)
            .Where(r => r.Id == id)
            .Select(r => new
            {
                id = r.Id,
                memberId = r.MemberId,
                name = r.Member.Name,
                email = r.Member.Email,
                mobile = r.Member.Mobile,
                sport = r.Member.Sport.Name,
                type = r.Type,
                eventId = r.EventId,
                eventName = r.Event != null ? r.Event.Title : null,
                registeredAtUtc = r.RegisteredAtUtc
            })
            .FirstOrDefaultAsync();

        if (registration == null)
            return NotFound(new { message = "Registration not found." });

        return Ok(registration);
    }

    // POST: api/registrations
    [HttpPost]
    public async Task<IActionResult> Create(CreateRegistrationRequest request)
    {
        var type = request.Type?.Trim();

        if (type != "Membership" && type != "Event")
            return BadRequest(new
            {
                message = "Type must be Membership or Event."
            });

        var memberExists = await _context.Members
            .AnyAsync(m => m.Id == request.MemberId);

        if (!memberExists)
            return BadRequest(new { message = "Member not found." });

        if (type == "Membership" && request.EventId != null)
            return BadRequest(new
            {
                message = "Membership registration cannot have an EventId."
            });

        if (type == "Event" && request.EventId == null)
            return BadRequest(new
            {
                message = "EventId is required for event registration."
            });

        if (type == "Event")
        {
            var eventExists = await _context.Events
                .AnyAsync(e => e.Id == request.EventId);

            if (!eventExists)
                return BadRequest(new { message = "Event not found." });

            var duplicateEventRegistration = await _context.Registrations
                .AnyAsync(r =>
                    r.MemberId == request.MemberId &&
                    r.EventId == request.EventId &&
                    r.Type == "Event");

            if (duplicateEventRegistration)
                return Conflict(new
                {
                    message = "Member is already registered for this event."
                });
        }

        if (type == "Membership")
        {
            var existingMembership = await _context.Registrations
                .AnyAsync(r =>
                    r.MemberId == request.MemberId &&
                    r.Type == "Membership");

            if (existingMembership)
                return Conflict(new
                {
                    message = "Membership registration already exists."
                });
        }

        var registration = new Registration
        {
            MemberId = request.MemberId,
            EventId = request.EventId,
            Type = type,
            RegisteredAtUtc = DateTime.UtcNow
        };

        _context.Registrations.Add(registration);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetById),
            new { id = registration.Id },
            new
            {
                id = registration.Id,
                message = "Registration created successfully."
            });
    }

    // DELETE: api/registrations/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var registration = await _context.Registrations
            .FindAsync(id);

        if (registration == null)
            return NotFound(new { message = "Registration not found." });

        _context.Registrations.Remove(registration);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Registration deleted successfully."
        });
    }
}

public class CreateRegistrationRequest
{
    public int MemberId { get; set; }
    public int? EventId { get; set; }
    public string Type { get; set; } = string.Empty;
}
