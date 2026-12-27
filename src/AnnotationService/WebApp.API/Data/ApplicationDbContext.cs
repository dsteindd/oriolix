using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using WebApp.API.Data.Constants;
using WebApp.API.Models;
using WebApp.API.Models.Annotations;
using WebApp.API.Models.AudioFiles;
using WebApp.API.Models.Classification;
using WebApp.API.Models.LabelSets;
using WebApp.API.Models.Projects;

namespace WebApp.API.Data;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
    : IdentityDbContext<ApplicationUser, ApplicationRole, Guid>(options)
{
    public DbSet<AudioFile> AudioFiles => Set<AudioFile>();
    public DbSet<Annotation> Annotations => Set<Annotation>();
    public DbSet<NetworkModel> NetworkModels => Set<NetworkModel>();
    public DbSet<ClassificationReport> ClassificationReports => Set<ClassificationReport>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<LabelSet> LabelSets => Set<LabelSet>();
    public DbSet<Label> Labels => Set<Label>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<ApplicationUser>().ToTable(TableNames.Users);
        builder.Entity<ApplicationRole>().ToTable(TableNames.Roles);
        builder.Entity<IdentityUserLogin<Guid>>().ToTable(TableNames.UserLogins);
        builder.Entity<IdentityUserToken<Guid>>().ToTable(TableNames.UserTokens);
        builder.Entity<IdentityUserClaim<Guid>>().ToTable(TableNames.UserClaims);
        builder.Entity<IdentityUserRole<Guid>>().ToTable(TableNames.UserRoles);
        builder.Entity<IdentityRoleClaim<Guid>>().ToTable(TableNames.RoleClaims);

        builder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
    }
}
