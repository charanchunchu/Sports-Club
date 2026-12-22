using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SportsClub.Api.Data;
using SportsClub.Api.Models;

namespace SportsClub.Api.Controllers;

[ApiController]
[Route("api/site-content")]
public sealed class SiteContentController : ControllerBase
{
    private static readonly string[] EditableKeys =
    [
        "ClubName", "ClubDescription", "ClubAddress", "ClubPhone", "ClubEmail", "ClubHours",
        "HomeHeroTitle", "HomeHeroDescription", "AboutDescription", "FooterText"
    ];

    private readonly SportsClubDbContext _db;
    public SiteContentController(SportsClubDbContext db) => _db = db;

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetPublicContent()
    {
        var values = await _db.ClubSettings.AsNoTracking()
            .Where(setting => EditableKeys.Contains(setting.Key))
            .ToDictionaryAsync(setting => setting.Key, setting => setting.Value);
        return Ok(values);
    }

    [HttpPut("{key}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(string key, UpdateSettingRequest request)
    {
        if (!EditableKeys.Contains(key, StringComparer.Ordinal))
            return BadRequest(new { message = "This site-content key cannot be edited." });
        var setting = await _db.ClubSettings.FindAsync(key);
        if (setting is null)
        {
            setting = new ClubSetting { Key = key, Value = request.Value.Trim(), UpdatedAtUtc = DateTime.UtcNow };
            _db.ClubSettings.Add(setting);
        }
        else
        {
            setting.Value = request.Value.Trim();
            setting.UpdatedAtUtc = DateTime.UtcNow;
        }
        await _db.SaveChangesAsync();
        return Ok(new { key = setting.Key, value = setting.Value, setting.UpdatedAtUtc });
    }

    public sealed class UpdateSettingRequest
    {
        [Required, StringLength(4000)] public string Value { get; set; } = string.Empty;
    }
}
