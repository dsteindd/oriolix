using System.Net;
using Microsoft.AspNetCore.Identity.UI.Services;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Logging.Abstractions;
using WebApp.API.Data.Seed;
using WebApp.API.Infrastructure.Health;

namespace WebApp.API.Tests;

public class HealthTests
{
    [Fact]
    public async Task Mails_are_sent_once_when_a_problem_lasts_and_once_when_it_is_solved()
    {
        var worker = HealthCheckResult.Healthy();
        var mails = new FakeMails();
        var monitor = new HealthMonitor(
            Checks(checks => checks.AddCheck("Database", () => HealthCheckResult.Healthy()).AddCheck("Worker", () => worker)),
            new HealthSettings(),
            new AdminConfiguration { Mail = "admin@test.de" },
            mails,
            NullLogger<HealthMonitor>.Instance);
        async Task Check(int times)
        {
            for (var i = 0; i < times; i++) await monitor.CheckAsync(CancellationToken.None);
        }

        // Neither the normal state nor a short interruption is worth a mail.
        await Check(5);
        worker = HealthCheckResult.Unhealthy("It <stopped>");
        await Check(2);
        worker = HealthCheckResult.Healthy();
        await Check(1);
        worker = HealthCheckResult.Unhealthy("It <stopped>");
        await Check(2);
        Assert.Empty(mails.Sent);
        Assert.Equal(HealthStatus.Unhealthy, monitor.Latest!.Status);

        // A mail that cannot be sent is sent later.
        mails.IsAvailable = false;
        await Assert.ThrowsAsync<IOException>(() => Check(1));
        mails.IsAvailable = true;
        await Check(10);
        var (to, subject, body) = Assert.Single(mails.Sent);
        Assert.Equal(("admin@test.de", "Oriolix: problem with Worker"), (to, subject));
        Assert.Contains("It &lt;stopped&gt;", body);

        worker = HealthCheckResult.Healthy();
        await Check(10);
        Assert.Equal("Oriolix: Worker working again", mails.Sent[1].Subject);
        Assert.Equal(2, mails.Sent.Count);
    }

    [Fact]
    public async Task Visitors_learn_whether_something_is_wrong_and_only_administrators_what()
    {
        await using var app = new TestApplication();
        var user = await app.AddUser("user");
        var visitor = app.CreateClient();
        var client = await app.SignIn(user.Email!);

        // The background service is not running in tests, so nothing has been checked.
        var health = await visitor.GetAsync("/health");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, health.StatusCode);
        Assert.Equal("Unhealthy", await health.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.Unauthorized, (await visitor.GetAsync("/api/status")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.Http.GetAsync("/api/status")).StatusCode);
    }

    [Fact]
    public async Task An_old_or_missing_backup_is_a_problem()
    {
        var marker = Path.GetTempFileName();
        async Task<HealthStatus> Check(string? path) =>
            (await new BackupHealthCheck(new HealthSettings { BackupMarker = path })
                .CheckHealthAsync(new HealthCheckContext(), CancellationToken.None)).Status;

        Assert.Equal(HealthStatus.Healthy, await Check(null));
        Assert.Equal(HealthStatus.Healthy, await Check(marker));
        File.SetLastWriteTimeUtc(marker, DateTime.UtcNow.AddDays(-2));
        Assert.Equal(HealthStatus.Degraded, await Check(marker));
        File.Delete(marker);
        Assert.Equal(HealthStatus.Degraded, await Check(marker));
    }

    private static HealthCheckService Checks(Action<IHealthChecksBuilder> add)
    {
        var services = new ServiceCollection().AddLogging();
        add(services.AddHealthChecks());
        return services.BuildServiceProvider().GetRequiredService<HealthCheckService>();
    }

    private sealed class FakeMails : IEmailSender
    {
        public bool IsAvailable { get; set; } = true;
        public List<(string To, string Subject, string Body)> Sent { get; } = [];

        public Task SendEmailAsync(string email, string subject, string htmlMessage)
        {
            if (!IsAvailable) throw new IOException();
            Sent.Add((email, subject, htmlMessage));
            return Task.CompletedTask;
        }
    }
}
