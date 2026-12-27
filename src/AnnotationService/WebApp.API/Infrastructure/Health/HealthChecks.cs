using Microsoft.Extensions.Diagnostics.HealthChecks;
using nClam;
using RabbitMQ.Client.Exceptions;
using WebApp.API.Application.Files;
using WebApp.API.EventBus;
using WebApp.API.Infrastructure.FileSystem;

namespace WebApp.API.Infrastructure.Health;

public class DatabaseHealthCheck(ApplicationDbContext context) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext check, CancellationToken cancellationToken)
    {
        return await context.Database.CanConnectAsync(cancellationToken)
            ? HealthCheckResult.Healthy()
            : HealthCheckResult.Unhealthy("The database cannot be reached");
    }
}

public class WorkerHealthCheck(RabbitMqConnection connection, HealthSettings settings) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext check, CancellationToken cancellationToken)
    {
        await using var channel = await connection.OpenChannelAsync(options: null, cancellationToken);
        try
        {
            var queue = await channel.QueueDeclarePassiveAsync(settings.WorkerQueue, cancellationToken);
            return queue.ConsumerCount > 0
                ? HealthCheckResult.Healthy($"{queue.MessageCount} waiting jobs")
                : HealthCheckResult.Unhealthy($"The worker is not running. {queue.MessageCount} jobs are waiting");
        }
        catch (OperationInterruptedException)
        {
            return HealthCheckResult.Unhealthy("The worker has never been connected");
        }
    }
}

public class VirusScannerHealthCheck(IClamClient client) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext check, CancellationToken cancellationToken)
    {
        return await client.PingAsync(cancellationToken)
            ? HealthCheckResult.Healthy()
            : HealthCheckResult.Unhealthy("ClamAV does not answer. Uploads are rejected");
    }
}

public class StorageHealthCheck(
    FileSystemSettings fileSystem,
    HealthSettings settings,
    IWebHostEnvironment environment
) : IHealthCheck
{
    private const double Gigabyte = 1024 * 1024 * 1024;

    public Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext check, CancellationToken cancellationToken)
    {
        var drive = new DriveInfo(Path.GetFullPath(Path.Join(environment.ContentRootPath, fileSystem.PathPrefix)));
        var free = drive.AvailableFreeSpace / Gigabyte;
        var description = $"{free:0.0} GB free";

        return Task.FromResult(free >= settings.MinFreeDiskGigabytes
            ? HealthCheckResult.Healthy(description)
            : HealthCheckResult.Degraded($"The disk for uploads is almost full: {description}"));
    }
}

public class UploadsHealthCheck(ApplicationDbContext context, PreprocessingSettings settings) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext check, CancellationToken cancellationToken)
    {
        var overdue = await context.AudioFiles
            .CountAsync(AudioFileQueries.IsOverdue(settings.OverdueBefore), cancellationToken);

        return overdue == 0
            ? HealthCheckResult.Healthy()
            : HealthCheckResult.Degraded($"{overdue} files have been waiting to be processed for too long");
    }
}

public class BackupHealthCheck(HealthSettings settings) : IHealthCheck
{
    public Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext check, CancellationToken cancellationToken)
    {
        return Task.FromResult(Check());
    }

    private HealthCheckResult Check()
    {
        if (string.IsNullOrEmpty(settings.BackupMarker)) return HealthCheckResult.Healthy("Not set up");
        if (!File.Exists(settings.BackupMarker)) return HealthCheckResult.Degraded("There is no backup yet");

        var lastBackup = File.GetLastWriteTimeUtc(settings.BackupMarker);
        var description = $"Last backup on {lastBackup:yyyy-MM-dd HH:mm} UTC";
        return DateTime.UtcNow - lastBackup <= settings.MaxBackupAge
            ? HealthCheckResult.Healthy(description)
            : HealthCheckResult.Degraded($"The backup is overdue. {description}");
    }
}
