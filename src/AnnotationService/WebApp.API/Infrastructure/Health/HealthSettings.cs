namespace WebApp.API.Infrastructure.Health;

public class HealthSettings
{
    public TimeSpan Interval { get; set; } = TimeSpan.FromMinutes(1);

    /// <summary>How many checks in a row have to agree before a mail is sent. Restarts should not cause any.</summary>
    public int ChecksBeforeAlert { get; set; } = 3;

    /// <summary>Who is told about problems. The administrator from the configuration if it is empty.</summary>
    public string? AlertMail { get; set; }

    /// <summary>The queue of the worker, which is known by listening to it.</summary>
    public string WorkerQueue { get; set; } = "python-worker";

    public double MinFreeDiskGigabytes { get; set; } = 5;

    /// <summary>A file that the backup touches whenever it succeeds. Without it backups are not checked.</summary>
    public string? BackupMarker { get; set; }

    public TimeSpan MaxBackupAge { get; set; } = TimeSpan.FromHours(26);
}
