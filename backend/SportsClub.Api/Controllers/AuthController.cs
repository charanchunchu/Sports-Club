using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using SportsClub.Api.Data;
using SportsClub.Api.Models;
using System.ComponentModel.DataAnnotations;

namespace SportsClub.Api.Controllers;

[ApiController]
[Route("api/auth")]
[EnableRateLimiting("auth")]
public sealed class AuthController : ControllerBase
{
    private const string RefreshCookie = "sportsclub_refresh";
    private readonly UserManager<ApplicationUser> _users;
    private readonly SignInManager<ApplicationUser> _signIn;
    private readonly SportsClubDbContext _db;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;

    public AuthController(UserManager<ApplicationUser> users, SignInManager<ApplicationUser> signIn,
        SportsClubDbContext db, IConfiguration configuration, IWebHostEnvironment environment)
    {
        _users = users;
        _signIn = signIn;
        _db = db;
        _configuration = configuration;
        _environment = environment;
    }

    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await _users.FindByEmailAsync(email) is not null || await _db.Members.AnyAsync(m => m.Email == email))
            return Conflict(new { message = "An account with this email already exists." });
        if (await _db.Members.AnyAsync(m => m.Mobile == request.Mobile.Trim()))
            return Conflict(new { message = "A member with this mobile number already exists." });
        if (!await _db.Sports.AnyAsync(s => s.Id == request.SportId && s.IsActive))
            return BadRequest(new { message = "Select an active sport." });

        await using var transaction = await _db.Database.BeginTransactionAsync();
        var user = new ApplicationUser { UserName = email, Email = email, PhoneNumber = request.Mobile.Trim(), EmailConfirmed = false };
        var created = await _users.CreateAsync(user, request.Password);
        if (!created.Succeeded)
            return BadRequest(new { message = "The account could not be created.", errors = created.Errors.Select(e => e.Description) });

        var assignedRole = await _users.AddToRoleAsync(user, "Member");
        if (!assignedRole.Succeeded)
        {
            await transaction.RollbackAsync();
            return StatusCode(StatusCodes.Status500InternalServerError, new { message = "Member role setup is unavailable." });
        }

        var member = new Member
        {
            Name = request.Name.Trim(), Email = email, Mobile = request.Mobile.Trim(), SportId = request.SportId,
            JoinDate = DateTime.UtcNow, Status = "Active", ApplicationUserId = user.Id
        };
        _db.Members.Add(member);
        await _db.SaveChangesAsync();
        _db.Registrations.Add(new Registration { MemberId = member.Id, Type = "Membership", RegisteredAtUtc = DateTime.UtcNow });
        await _db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(await IssueTokensAsync(user, member));
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var user = await _users.FindByEmailAsync(request.Email.Trim());
        if (user is null) return Unauthorized(new { message = "Invalid email or password." });
        var result = await _signIn.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);
        if (!result.Succeeded)
            return Unauthorized(new { message = result.IsLockedOut ? "Account is temporarily locked. Try again later." : "Invalid email or password." });

        var member = await _db.Members.SingleOrDefaultAsync(m => m.ApplicationUserId == user.Id);
        return Ok(await IssueTokensAsync(user, member));
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<IActionResult> Refresh()
    {
        if (!Request.Cookies.TryGetValue(RefreshCookie, out var rawToken) || string.IsNullOrWhiteSpace(rawToken))
            return Unauthorized();
        var hash = Hash(rawToken);
        var current = await _db.RefreshTokens.Include(t => t.User).SingleOrDefaultAsync(t => t.TokenHash == hash);
        if (current is null || current.RevokedAtUtc is not null || current.ExpiresAtUtc <= DateTime.UtcNow)
        {
            if (current is not null && current.RevokedAtUtc is not null)
                await RevokeAllAsync(current.UserId);
            ClearRefreshCookie();
            return Unauthorized();
        }

        var member = await _db.Members.SingleOrDefaultAsync(m => m.ApplicationUserId == current.UserId);
        var (accessToken, tokenValue, refreshExpiry) = CreateTokenPair(current.User,
            await _users.GetRolesAsync(current.User), member);
        var tokenHash = Hash(tokenValue);
        current.RevokedAtUtc = DateTime.UtcNow;
        current.ReplacedByTokenHash = tokenHash;
        _db.RefreshTokens.Add(new RefreshToken { UserId = current.UserId, TokenHash = tokenHash, ExpiresAtUtc = refreshExpiry });
        await _db.SaveChangesAsync();
        SetRefreshCookie(tokenValue, refreshExpiry);
        return Ok(new { accessToken, user = UserResponse(current.User, member, await _users.GetRolesAsync(current.User)) });
    }

    [HttpPost("logout")]
    [AllowAnonymous]
    public async Task<IActionResult> Logout()
    {
        if (Request.Cookies.TryGetValue(RefreshCookie, out var rawToken))
        {
            var token = await _db.RefreshTokens.SingleOrDefaultAsync(t => t.TokenHash == Hash(rawToken));
            if (token is not null && token.RevokedAtUtc is null)
            {
                token.RevokedAtUtc = DateTime.UtcNow;
                await _db.SaveChangesAsync();
            }
        }
        ClearRefreshCookie();
        return NoContent();
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var user = await _users.GetUserAsync(User);
        if (user is null) return Unauthorized();
        var member = await _db.Members.SingleOrDefaultAsync(m => m.ApplicationUserId == user.Id);
        return Ok(UserResponse(user, member, await _users.GetRolesAsync(user)));
    }

    [HttpPut("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var user = await _users.GetUserAsync(User);
        if (user is null) return Unauthorized();
        var result = await _users.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        return result.Succeeded ? NoContent() : BadRequest(new { message = "Password change failed.", errors = result.Errors.Select(e => e.Description) });
    }

    [HttpPost("forgot-password")]
    [AllowAnonymous]
    public IActionResult ForgotPassword(ForgotPasswordRequest request)
    {
        // No email sender is configured yet: do not claim a reset email was sent.
        return Problem("Password reset email delivery is not configured for this deployment.", statusCode: StatusCodes.Status503ServiceUnavailable);
    }

    [HttpPost("reset-password")]
    [AllowAnonymous]
    public IActionResult ResetPassword(ResetPasswordRequest request)
    {
        return Problem("Password reset verification is unavailable until a secure email delivery service is configured.",
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }

    private async Task<object> IssueTokensAsync(ApplicationUser user, Member? member)
    {
        var roles = await _users.GetRolesAsync(user);
        var (accessToken, refreshToken, refreshExpiry) = CreateTokenPair(user, roles, member);
        _db.RefreshTokens.Add(new RefreshToken { UserId = user.Id, TokenHash = Hash(refreshToken), ExpiresAtUtc = refreshExpiry });
        await _db.SaveChangesAsync();
        SetRefreshCookie(refreshToken, refreshExpiry);
        return new { accessToken, user = UserResponse(user, member, roles) };
    }

    private (string AccessToken, string RefreshToken, DateTime RefreshExpiry) CreateTokenPair(
        ApplicationUser user, IList<string> roles, Member? member)
    {
        var now = DateTime.UtcNow;
        var expiry = now.AddMinutes(_configuration.GetValue("Authentication:Jwt:AccessTokenMinutes", 10));
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id),
            new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };
        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));
        if (member is not null) claims.Add(new Claim("member_id", member.Id.ToString()));
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Authentication:Jwt:SigningKey"]!));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(_configuration["Authentication:Jwt:Issuer"], _configuration["Authentication:Jwt:Audience"],
            claims, now, expiry, credentials);
        return (new JwtSecurityTokenHandler().WriteToken(token), Convert.ToBase64String(RandomNumberGenerator.GetBytes(64)),
            now.AddDays(_configuration.GetValue("Authentication:Jwt:RefreshTokenDays", 14)));
    }

    private object UserResponse(ApplicationUser user, Member? member, IList<string> roles) => new
    {
        id = user.Id, email = user.Email, roles, memberId = member?.Id, name = member?.Name
    };

    private void SetRefreshCookie(string value, DateTime expires) => Response.Cookies.Append(RefreshCookie, value,
        new CookieOptions { HttpOnly = true, Secure = Request.IsHttps || !_environment.IsDevelopment(), SameSite = SameSiteMode.Strict, Expires = expires, IsEssential = true, Path = "/api/auth" });

    private void ClearRefreshCookie() => Response.Cookies.Delete(RefreshCookie,
        new CookieOptions { HttpOnly = true, Secure = Request.IsHttps || !_environment.IsDevelopment(), SameSite = SameSiteMode.Strict, Path = "/api/auth" });

    private async Task RevokeAllAsync(string userId)
    {
        var active = await _db.RefreshTokens.Where(t => t.UserId == userId && t.RevokedAtUtc == null).ToListAsync();
        foreach (var token in active) token.RevokedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync();
    }

    private static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));

    public sealed class RegisterRequest
    {
        [Required, StringLength(120, MinimumLength = 2)] public string Name { get; set; } = string.Empty;
        [Required, EmailAddress, StringLength(254)] public string Email { get; set; } = string.Empty;
        [Required, Phone, StringLength(20)] public string Mobile { get; set; } = string.Empty;
        [Range(1, int.MaxValue)] public int SportId { get; set; }
        [Required, StringLength(128, MinimumLength = 10)] public string Password { get; set; } = string.Empty;
    }

    public sealed class LoginRequest
    {
        [Required, EmailAddress] public string Email { get; set; } = string.Empty;
        [Required] public string Password { get; set; } = string.Empty;
    }

    public sealed class ChangePasswordRequest
    {
        [Required] public string CurrentPassword { get; set; } = string.Empty;
        [Required, StringLength(128, MinimumLength = 10)] public string NewPassword { get; set; } = string.Empty;
    }

    public sealed class ForgotPasswordRequest
    {
        [Required, EmailAddress] public string Email { get; set; } = string.Empty;
    }

    public sealed class ResetPasswordRequest
    {
        [Required, EmailAddress] public string Email { get; set; } = string.Empty;
        [Required] public string Token { get; set; } = string.Empty;
        [Required, StringLength(128, MinimumLength = 10)] public string NewPassword { get; set; } = string.Empty;
    }
}
