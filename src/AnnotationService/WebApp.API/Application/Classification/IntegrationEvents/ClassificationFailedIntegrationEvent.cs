using WebApp.API.EventBus;

namespace WebApp.API.Application.Classification.IntegrationEvents;

public record ClassificationFailedIntegrationEvent(Guid NetworkId, Guid FileId, string Error) : IntegrationEvent;

/// <summary>Removes the pending report, so that the classification can be requested again.</summary>
public class ClassificationFailedIntegrationEventHandler(
    ApplicationDbContext context,
    ILogger<ClassificationFailedIntegrationEventHandler> logger
) : IIntegrationEventHandler<ClassificationFailedIntegrationEvent>
{
    public async Task Handle(ClassificationFailedIntegrationEvent @event, CancellationToken cancellationToken)
    {
        logger.LogWarning(
            "Classification of file {FileId} with network {NetworkId} failed: {Error}",
            @event.FileId,
            @event.NetworkId,
            @event.Error);

        var report = await context.ClassificationReports.FirstOrDefaultAsync(
            r => r.ClassifierId == @event.NetworkId && r.FileId == @event.FileId,
            cancellationToken);

        if (report == null) return;

        context.ClassificationReports.Remove(report);
        await context.SaveChangesAsync(cancellationToken);
    }
}
