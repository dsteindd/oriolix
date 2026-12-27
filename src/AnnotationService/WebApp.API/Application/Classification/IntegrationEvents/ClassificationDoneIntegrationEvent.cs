using WebApp.API.EventBus;

namespace WebApp.API.Application.Classification.IntegrationEvents;

public record ClassifiedFrame(string Label, double Confidence, double FromTime, double ToTime);

public record ClassificationDoneIntegrationEvent(Guid NetworkId, Guid FileId, List<ClassifiedFrame> Report)
    : IntegrationEvent;

public class ClassificationDoneIntegrationEventHandler(
    ApplicationDbContext context,
    ILogger<ClassificationDoneIntegrationEventHandler> logger
) : IIntegrationEventHandler<ClassificationDoneIntegrationEvent>
{
    public async Task Handle(ClassificationDoneIntegrationEvent @event, CancellationToken cancellationToken)
    {
        var report = await context.ClassificationReports.FirstOrDefaultAsync(
            r => r.ClassifierId == @event.NetworkId && r.FileId == @event.FileId,
            cancellationToken);

        if (report == null)
        {
            logger.LogWarning(
                "No report for network {NetworkId} and file {FileId}. The file or network was probably deleted",
                @event.NetworkId,
                @event.FileId);
            return;
        }

        foreach (var frame in @event.Report)
        {
            report.AddClassification(frame.FromTime, frame.ToTime, frame.Confidence, frame.Label);
        }

        report.MarkDone();
        await context.SaveChangesAsync(cancellationToken);
    }
}
