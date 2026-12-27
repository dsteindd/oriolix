using Microsoft.AspNetCore.Identity;
using WebApp.API.Configuration;
using WebApp.API.Models;
using WebApp.API.Models.LabelSets;

namespace WebApp.API.Data.Seed;

/// <summary>Creates the roles, the admin and the public label sets if they are missing. Safe to run every time.</summary>
public class DatabaseSeeder(
    ApplicationDbContext context,
    UserManager<ApplicationUser> userManager,
    RoleManager<ApplicationRole> roleManager,
    AdminConfiguration adminConfiguration,
    IWebHostEnvironment environment)
{
    public async Task SeedAsync()
    {
        await SeedRole(Roles.User);
        await SeedRole(Roles.Admin);
        await SeedAdmin();

        await SeedLabelSet(LabelSetsSeed.ReadBirds(environment.ContentRootPath));
        await SeedLabelSet(LabelSetsSeed.SoundTypes);
        await context.SaveChangesAsync();
    }

    private async Task SeedRole(string name)
    {
        if (await roleManager.RoleExistsAsync(name)) return;

        EnsureSucceeded(await roleManager.CreateAsync(new ApplicationRole(name)), $"creating the role {name}");
    }

    private async Task SeedAdmin()
    {
        if (string.IsNullOrEmpty(adminConfiguration.Mail) || string.IsNullOrEmpty(adminConfiguration.Password))
        {
            throw new InvalidOperationException("No Admin User or Password specified!");
        }

        var admin = await userManager.FindByEmailAsync(adminConfiguration.Mail);
        if (admin == null)
        {
            admin = new ApplicationUser
            {
                Email = adminConfiguration.Mail,
                UserName = adminConfiguration.Mail,
                EmailConfirmed = true,
                FirstName = "admin",
                LastName = "admin",
                Address = Address.NewAddress("admin", null, "admin", "admin")
            };
            EnsureSucceeded(
                await userManager.CreateAsync(admin, adminConfiguration.Password),
                "creating the admin user");
        }

        if (!await userManager.IsInRoleAsync(admin, Roles.Admin))
        {
            EnsureSucceeded(await userManager.AddToRoleAsync(admin, Roles.Admin), "assigning the admin role");
        }
    }

    private async Task SeedLabelSet(LabelSetData data)
    {
        var labelSet = await context.LabelSets
            .Include(ls => ls.Labels)
            .SingleOrDefaultAsync(ls =>
                ls.Name == data.Name &&
                ls.Description == data.Description &&
                ls.IsPublic &&
                ls.CreatorId == null);

        if (labelSet == null)
        {
            labelSet = LabelSet.New(data.Name, data.Description, isPublic: true);
            context.LabelSets.Add(labelSet);
        }

        var existingNames = labelSet.Labels.Select(l => l.Name).ToHashSet();
        foreach (var label in data.Labels.Where(l => existingNames.Add(l.Name)))
        {
            context.Labels.Add(labelSet.AddLabel(label.Name, label.AltName));
        }
    }

    private static void EnsureSucceeded(IdentityResult result, string action)
    {
        if (result.Succeeded) return;

        throw new InvalidOperationException(
            $"Something went wrong {action}. Errors: {string.Join(", ", result.Errors.Select(e => e.Code))}");
    }
}
