using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SportsClub.Api.Data;
using SportsClub.Api.Models;

namespace SportsClub.Api.Controllers;

[ApiController]
[Route("api/members/me")]
[Authorize(Roles = "Member")]
public sealed class MemberPortalController : ControllerBase
{
    private readonly SportsClubDbContext _db;
    private readonly UserManager<ApplicationUser> _users;
    public MemberPortalController(SportsClubDbContext db, UserManager<ApplicationUser> users) { _db = db; _users = users; }

    [HttpGet]
    public async Task<IActionResult> GetMine()
    {
        var memberId = GetMemberId();
        if (memberId is null) return NotFound(new { message = "No member profile is linked to this account." });
        var member = await _db.Members.AsNoTracking().Include(item => item.Sport).SingleOrDefaultAsync(item => item.Id == memberId);
        return member is null ? NotFound() : Ok(new { member.Id, member.Name, member.Email, member.Mobile, member.SportId, sport = member.Sport.Name, member.JoinDate, member.Status });
    }

    [HttpPut]
    public async Task<IActionResult> UpdateMine(UpdateProfileRequest request)
    {
        var memberId = GetMemberId();
        if (memberId is null) return NotFound();
        var member = await _db.Members.Include(item => item.ApplicationUser).SingleOrDefaultAsync(item => item.Id == memberId);
        if (member is null) return NotFound();
        var mobile = request.Mobile.Trim();
        if (await _db.Members.AnyAsync(item => item.Id != member.Id && item.Mobile == mobile))
            return Conflict(new { message = "This mobile number is already in use." });
        member.Name = request.Name.Trim();
        member.Mobile = mobile;
        if (member.ApplicationUser is not null) member.ApplicationUser.PhoneNumber = mobile;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private int? GetMemberId()
    {
        var claim = User.FindFirstValue("member_id");
        return int.TryParse(claim, out var memberId) ? memberId : null;
    }

    public sealed class UpdateProfileRequest
    {
        [Required, StringLength(120, MinimumLength = 2)] public string Name { get; set; } = string.Empty;
        [Required, Phone, StringLength(20)] public string Mobile { get; set; } = string.Empty;
    }
}
