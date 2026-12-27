using WebApp.API.Data.Seed;

namespace WebApp.API.Infrastructure.Persistence;

public static class StartupExtensions
{
    public static IServiceCollection AddDatabaseContext(
        this IServiceCollection services,
        IConfiguration configuration,
        IWebHostEnvironment environment)
    {
        services.AddDbContext<ApplicationDbContext>(options =>
        {
            options.UseMySql(
                configuration.GetConnectionString("DefaultConnection"),
                new MariaDbServerVersion(new Version(10, 5)));

            if (environment.IsDevelopment())
            {
                options.EnableDetailedErrors();
                options.EnableSensitiveDataLogging();
            }
        });

        if (environment.IsDevelopment()) services.AddDatabaseDeveloperPageExceptionFilter();

        services.AddSettings<AdminConfiguration>(configuration);
        services.AddScoped<DatabaseSeeder>();
        return services;
    }

    /// <summary>Applies pending migrations and creates the data the application cannot do without.</summary>
    public static async Task InitializeDatabaseAsync(this IHost app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

        // The migrations are written for MySQL. Any other provider, such as the one of the tests, starts empty.
        if (context.Database.IsMySql()) await context.Database.MigrateAsync();
        else await context.Database.EnsureCreatedAsync();

        await scope.ServiceProvider.GetRequiredService<DatabaseSeeder>().SeedAsync();
    }
}
