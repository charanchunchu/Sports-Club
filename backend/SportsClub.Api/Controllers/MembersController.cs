
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using SportsClub.Api.Data;
using SportsClub.Api.Models;

namespace SportsClub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MembersController : ControllerBase
{
    private readonly SportsClubDbContext _context;

    public MembersController(SportsClubDbContext context)
    {
        _context = context;
    }

    // GET: api/members
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetMembers()
    {
        var members = await _context.Members
            .Include(m => m.Sport)
            .Select(m => new
            {
                m.Id,
                m.Name,
                m.Email,
                m.Mobile,
                m.SportId,
                Sport = m.Sport.Name,
                JoinDate = m.JoinDate.ToString("yyyy-MM-dd"),
                m.Status
            })
            .ToListAsync();

        return Ok(members);
    }

    // GET: api/members/1
    [HttpGet("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetMember(int id)
    {
        var member = await _context.Members
            .Include(m => m.Sport)
            .Where(m => m.Id == id)
            .Select(m => new
            {
                m.Id,
                m.Name,
                m.Email,
                m.Mobile,
                m.SportId,
                Sport = m.Sport.Name,
                JoinDate = m.JoinDate.ToString("yyyy-MM-dd"),
                m.Status
            })
            .FirstOrDefaultAsync();

        if (member == null)
            return NotFound(new { message = "Member not found." });

        return Ok(member);
    }

    // POST: api/members
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateMember(CreateMemberRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name) ||
            string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrWhiteSpace(request.Mobile))
        {
            return BadRequest(new { message = "Name, email and mobile are required." });
        }

        var email = request.Email.Trim().ToLower();

        if (await _context.Members.AnyAsync(m => m.Email == email))
            return Conflict(new { message = "Email already exists." });

        if (await _context.Members.AnyAsync(m => m.Mobile == request.Mobile.Trim()))
            return Conflict(new { message = "Mobile number already exists." });

        var sportExists = await _context.Sports
            .AnyAsync(s => s.Id == request.SportId);

        if (!sportExists)
            return BadRequest(new { message = "Invalid sport selected." });

        if (request.Status != "Active" && request.Status != "Inactive")
            return BadRequest(new { message = "Invalid member status." });

        var member = new Member
        {
            Name = request.Name.Trim(),
            Email = email,
            Mobile = request.Mobile.Trim(),
            SportId = request.SportId,
            JoinDate = request.JoinDate ?? DateTime.UtcNow,
            Status = request.Status
        };

        _context.Members.Add(member);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetMember),
            new { id = member.Id },
            new { id = member.Id, message = "Member created successfully." }
        );
    }

    // PUT: api/members/1
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateMember(
        int id,
        UpdateMemberRequest request)
    {
        var member = await _context.Members.FindAsync(id);

        if (member == null)
            return NotFound(new { message = "Member not found." });

        if (string.IsNullOrWhiteSpace(request.Name) ||
            string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrWhiteSpace(request.Mobile))
        {
            return BadRequest(new { message = "Name, email and mobile are required." });
        }

        var email = request.Email.Trim().ToLower();

        if (await _context.Members.AnyAsync(
            m => m.Email == email && m.Id != id))
        {
            return Conflict(new { message = "Email already exists." });
        }

        if (await _context.Members.AnyAsync(m => m.Mobile == request.Mobile.Trim() && m.Id != id))
            return Conflict(new { message = "Mobile number already exists." });

        var sportExists = await _context.Sports
            .AnyAsync(s => s.Id == request.SportId);

        if (!sportExists)
            return BadRequest(new { message = "Invalid sport selected." });

        if (request.Status != "Active" && request.Status != "Inactive")
            return BadRequest(new { message = "Invalid member status." });

        member.Name = request.Name.Trim();
        member.Email = email;
        member.Mobile = request.Mobile.Trim();
        member.SportId = request.SportId;
        member.Status = request.Status;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Member updated successfully." });
    }

    // DELETE: api/members/1
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteMember(int id)
    {
        var member = await _context.Members.FindAsync(id);

        if (member == null)
            return NotFound(new { message = "Member not found." });

        member.Status = "Inactive";
        await _context.SaveChangesAsync();

        return Ok(new { message = "Member deactivated. Historical registrations were preserved." });
    }
}

public class CreateMemberRequest
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Mobile { get; set; } = string.Empty;
    public int SportId { get; set; }
    public DateTime? JoinDate { get; set; }
    public string Status { get; set; } = "Active";
}

public class UpdateMemberRequest
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Mobile { get; set; } = string.Empty;
    public int SportId { get; set; }
    public string Status { get; set; } = "Active";
}
