using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace WebApp.API.Infrastructure.Health;

public static class StartupExtensions
{
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(10);

    public static IServiceCollection AddHealthMonitoring(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSettings<HealthSettings>(configuration);
        services.AddSingleton<HealthMonitor>();
        services.AddHostedService(provider => provider.GetRequiredService<HealthMonitor>());

        services.AddHealthChecks()
            .AddCheck<DatabaseHealthCheck>("Database", timeout: Timeout)
            .AddCheck<WorkerHealthCheck>("Worker", timeout: Timeout)
            .AddCheck<VirusScannerHealthCheck>("Virus scanner", timeout: Timeout)
            .AddCheck<StorageHealthCheck>("Storage", HealthStatus.Degraded, timeout: Timeout)
            .AddCheck<UploadsHealthCheck>("Uploads", HealthStatus.Degraded, timeout: Timeout)
            .AddCheck<BackupHealthCheck>("Backup", HealthStatus.Degraded, timeout: Timeout);
        return services;
    }

    /// <summary>For monitoring services on the internet. It tells whether something is wrong, but not what.</summary>
    public static void MapHealth(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/health", (HealthMonitor monitor) =>
        {
            var status = monitor.Latest?.Status ?? HealthStatus.Unhealthy;
            return Results.Text(
                status.ToString(),
                statusCode: status == HealthStatus.Unhealthy
                    ? StatusCodes.Status503ServiceUnavailable
                    : StatusCodes.Status200OK);
        });
    }
}
