using Microsoft.AspNetCore.Identity.UI.Services;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using WebApp.API.Data.Seed;

namespace WebApp.API.Infrastructure.Health;

public record ServiceHealth(string Name, HealthStatus Status, string? Description);

public record HealthSnapshot(HealthStatus Status, DateTime CheckedOn, IReadOnlyList<ServiceHealth> Services);

/// <summary>
///     Checks everything that the application depends on in fixed intervals and sends a mail when a problem comes or
///     goes. Whoever asks gets the latest result, so frequent questions put no load on the services.
/// </summary>
public class HealthMonitor(
    HealthCheckService healthChecks,
    HealthSettings settings,
    AdminConfiguration admin,
    IEmailSender mails,
    ILogger<HealthMonitor> logger
) : BackgroundService
{
    // By name: the checks in a row that contradict what has been reported.
    private readonly Dictionary<string, int> _contradictions = [];
    private readonly HashSet<string> _reportedProblems = [];
    private HealthSnapshot? _latest;

    /// <summary>Null until the first check is done, or if checking has stopped.</summary>
    public HealthSnapshot? Latest =>
        _latest is { } latest && DateTime.UtcNow - latest.CheckedOn < 5 * settings.Interval ? latest : null;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(settings.Interval);
        do
        {
            try
            {
                await CheckAsync(stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Could not check the health of the services or send a mail about it");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    public async Task CheckAsync(CancellationToken cancellationToken)
    {
        var report = await healthChecks.CheckHealthAsync(cancellationToken);
        var services = report.Entries
            .Select(e => new ServiceHealth(e.Key, e.Value.Status, e.Value.Description ?? e.Value.Exception?.Message))
            .ToList();
        _latest = new HealthSnapshot(report.Status, DateTime.UtcNow, services);

        await Alert(services);
    }

    private async Task Alert(List<ServiceHealth> services)
    {
        foreach (var service in services)
        {
            var isContradiction = IsProblem(service) != _reportedProblems.Contains(service.Name);
            _contradictions[service.Name] = isContradiction ? _contradictions.GetValueOrDefault(service.Name) + 1 : 0;
        }

        var changes = services.Where(s => _contradictions[s.Name] >= settings.ChecksBeforeAlert).ToList();
        if (changes.Count == 0) return;

        var problems = changes.Where(IsProblem).ToList();
        var subject = problems.Count > 0
            ? $"Oriolix: problem with {Names(problems)}"
            : $"Oriolix: {Names(changes)} working again";
        await mails.SendEmailAsync(
            string.IsNullOrEmpty(settings.AlertMail) ? admin.Mail : settings.AlertMail,
            subject,
            $"<p>State of all services:</p><ul>{string.Concat(services.Select(ToHtml))}</ul>");

        // Only now, so that a mail that could not be sent is tried again with the next check.
        foreach (var change in changes)
        {
            if (IsProblem(change)) _reportedProblems.Add(change.Name);
            else _reportedProblems.Remove(change.Name);
        }
    }

    private static bool IsProblem(ServiceHealth service) => service.Status != HealthStatus.Healthy;

    private static string Names(IEnumerable<ServiceHealth> services) => string.Join(", ", services.Select(s => s.Name));

    private static string ToHtml(ServiceHealth service)
    {
        var state = IsProblem(service) ? "<b>problem</b>" : "OK";
        return $"<li>{service.Name}: {state} {System.Net.WebUtility.HtmlEncode(service.Description)}</li>";
    }
}
