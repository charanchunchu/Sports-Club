
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using SportsClub.Api.Models;

namespace SportsClub.Api.Data;

public class SportsClubDbContext : IdentityDbContext<ApplicationUser>
{
    public SportsClubDbContext(DbContextOptions<SportsClubDbContext> options)
        : base(options)
    {
    }

    public DbSet<Sport> Sports => Set<Sport>();
    public DbSet<ClubEvent> Events => Set<ClubEvent>();
    public DbSet<Member> Members => Set<Member>();
    public DbSet<Registration> Registrations => Set<Registration>();
    public DbSet<GalleryItem> GalleryItems => Set<GalleryItem>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
    public DbSet<RoleChangeAudit> RoleChangeAudits => Set<RoleChangeAudit>();
    public DbSet<ClubSetting> ClubSettings => Set<ClubSetting>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Sport>()
            .HasIndex(s => s.Name)
            .IsUnique();

        modelBuilder.Entity<ClubEvent>()
            .HasOne(e => e.Sport)
            .WithMany()
            .HasForeignKey(e => e.SportId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Member>()
            .HasOne(m => m.Sport)
            .WithMany()
            .HasForeignKey(m => m.SportId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Member>()
            .HasIndex(m => m.Email)
            .IsUnique();

        modelBuilder.Entity<Member>()
            .HasIndex(m => m.Mobile)
            .IsUnique();

        modelBuilder.Entity<Member>()
            .HasIndex(m => m.ApplicationUserId)
            .IsUnique();

        modelBuilder.Entity<Member>()
            .HasOne(m => m.ApplicationUser)
            .WithOne()
            .HasForeignKey<Member>(m => m.ApplicationUserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<RefreshToken>()
            .HasIndex(token => token.TokenHash)
            .IsUnique();

        modelBuilder.Entity<RefreshToken>()
            .HasOne(token => token.User)
            .WithMany()
            .HasForeignKey(token => token.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<RoleChangeAudit>()
            .HasIndex(audit => audit.ChangedAtUtc);
        modelBuilder.Entity<RoleChangeAudit>()
            .HasIndex(audit => audit.TargetUserId);

        modelBuilder.Entity<ClubSetting>()
            .HasKey(setting => setting.Key);
        modelBuilder.Entity<ClubSetting>()
            .Property(setting => setting.Key)
            .HasMaxLength(80);
        modelBuilder.Entity<ClubSetting>()
            .Property(setting => setting.Value)
            .HasMaxLength(4000);

        modelBuilder.Entity<Registration>()
            .HasOne(r => r.Member)
            .WithMany()
            .HasForeignKey(r => r.MemberId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Registration>()
            .HasOne(r => r.Event)
            .WithMany()
            .HasForeignKey(r => r.EventId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Registration>()
            .HasIndex(r => r.MemberId)
            .IsUnique()
            .HasFilter("\"Type\" = 'Membership'");

        modelBuilder.Entity<Registration>()
            .HasIndex(r => new { r.MemberId, r.EventId })
            .IsUnique()
            .HasFilter("\"Type\" = 'Event'");

        modelBuilder.Entity<Registration>()
            .ToTable(table => table.HasCheckConstraint(
                "CK_Registrations_Type_EventId",
                "(\"Type\" = 'Membership' AND \"EventId\" IS NULL) OR (\"Type\" = 'Event' AND \"EventId\" IS NOT NULL)"));
    }
}
