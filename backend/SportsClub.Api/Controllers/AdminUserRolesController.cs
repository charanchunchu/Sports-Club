using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SportsClub.Api.Data;
using SportsClub.Api.Models;

namespace SportsClub.Api.Controllers;

[ApiController]
[Route("api/admin/users")]
[Authorize(Roles = "Admin")]
public sealed class AdminUserRolesController : ControllerBase
{
    private readonly SportsClubDbContext _db;
    private readonly UserManager<ApplicationUser> _users;

    public AdminUserRolesController(SportsClubDbContext db, UserManager<ApplicationUser> users)
    {
        _db = db;
        _users = users;
    }

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string? search, [FromQuery] int page = 1, [FromQuery] int pageSize = 25)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var members = _db.Members.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            members = members.Where(member => member.Name.Contains(term) || member.Email.Contains(term));
        }

        var totalCount = await members.CountAsync();
        var pageRows = await members.OrderBy(member => member.Name)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(member => new { member.Id, member.Name, member.Email, member.Status, member.ApplicationUserId })
            .ToListAsync();

        var users = new List<object>(pageRows.Count);
        foreach (var member in pageRows)
        {
            var user = member.ApplicationUserId is null ? null : await _users.FindByIdAsync(member.ApplicationUserId);
            if (user is null)
            {
                users.Add(new { member.Id, userId = (string?)null, member.Name, member.Email, member.Status, role = "Unlinked" });
                continue;
            }
            var roles = await _users.GetRolesAsync(user);
            users.Add(new
            {
                member.Id,
                userId = user.Id,
                member.Name,
                member.Email,
                member.Status,
                role = roles.Contains("Admin", StringComparer.OrdinalIgnoreCase) ? "Admin" : "Member"
            });
        }

        return Ok(new { page, pageSize, totalCount, items = users });
    }

    [HttpPut("{userId}/role")]
    public async Task<IActionResult> SetRole(string userId, SetRoleRequest request)
    {
        var requestedRole = request.Role.Trim();
        if (requestedRole is not ("Admin" or "Member"))
            return BadRequest(new { message = "Role must be Admin or Member." });

        var actorId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (string.IsNullOrWhiteSpace(actorId)) return Unauthorized();
        if (actorId == userId && requestedRole != "Admin")
            return Conflict(new { message = "You cannot revoke your own Admin access." });

        await using var transaction = await _db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var target = await _users.FindByIdAsync(userId);
        if (target is null) return NotFound(new { message = "User not found." });
        if (!await _db.Members.AnyAsync(member => member.ApplicationUserId == target.Id))
            return Conflict(new { message = "Role management is limited to Identity accounts linked to a registered Member." });

        var currentRoles = await _users.GetRolesAsync(target);
        var previousRole = currentRoles.Contains("Admin", StringComparer.OrdinalIgnoreCase) ? "Admin" : "Member";
        if (previousRole == requestedRole)
            return Ok(new { message = "No role change was needed.", role = previousRole });

        if (previousRole == "Admin" && requestedRole == "Member")
        {
            var adminUsers = await _users.GetUsersInRoleAsync("Admin");
            if (adminUsers.Count <= 1)
                return Conflict(new { message = "The final Admin cannot be revoked." });
        }

        var removeResult = currentRoles.Count == 0
            ? IdentityResult.Success
            : await _users.RemoveFromRolesAsync(target, currentRoles);
        if (!removeResult.Succeeded)
            return BadRequest(new { message = "Existing roles could not be updated.", errors = removeResult.Errors.Select(error => error.Description) });

        var addResult = await _users.AddToRoleAsync(target, requestedRole);
        if (!addResult.Succeeded)
        {
            await transaction.RollbackAsync();
            return BadRequest(new { message = "The requested role could not be assigned.", errors = addResult.Errors.Select(error => error.Description) });
        }

        var now = DateTime.UtcNow;
        var activeRefreshTokens = await _db.RefreshTokens
            .Where(token => token.UserId == target.Id && token.RevokedAtUtc == null)
            .ToListAsync();
        foreach (var token in activeRefreshTokens) token.RevokedAtUtc = now;
        await _users.UpdateSecurityStampAsync(target);
        _db.RoleChangeAudits.Add(new RoleChangeAudit
        {
            ActorUserId = actorId,
            TargetUserId = target.Id,
            PreviousRole = previousRole,
            NewRole = requestedRole,
            ChangedAtUtc = now
        });
        await _db.SaveChangesAsync();
        await transaction.CommitAsync();
        return Ok(new { message = "Role updated. The target user must sign in again.", role = requestedRole });
    }

    [HttpGet("role-audit")]
    public async Task<IActionResult> Audit([FromQuery] int limit = 50)
    {
        limit = Math.Clamp(limit, 1, 200);
        var records = await _db.RoleChangeAudits.AsNoTracking()
            .OrderByDescending(audit => audit.ChangedAtUtc).Take(limit)
            .Select(audit => new
            {
                audit.Id,
                audit.ActorUserId,
                audit.TargetUserId,
                audit.PreviousRole,
                audit.NewRole,
                audit.ChangedAtUtc
            }).ToListAsync();
        return Ok(records);
    }

    public sealed class SetRoleRequest
    {
        [Required, StringLength(20)] public string Role { get; set; } = string.Empty;
    }
}
