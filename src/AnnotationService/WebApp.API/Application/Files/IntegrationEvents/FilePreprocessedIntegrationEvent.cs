using WebApp.API.EventBus;

namespace WebApp.API.Application.Files.IntegrationEvents;

public record FilePreprocessedIntegrationEvent(Guid FileId, double DurationSeconds, int SampleRate) : IntegrationEvent;

public class FilePreprocessedIntegrationEventHandler(
    ApplicationDbContext context,
    ILogger<FilePreprocessedIntegrationEventHandler> logger
) : IIntegrationEventHandler<FilePreprocessedIntegrationEvent>
{
    public async Task Handle(FilePreprocessedIntegrationEvent @event, CancellationToken cancellationToken)
    {
        var file = await context.AudioFiles
            .Where(f => f.Id == @event.FileId)
            .SingleOrNotFoundAsync("File", @event.FileId, cancellationToken);

        file.FinishPreProcessing((float)@event.DurationSeconds, @event.SampleRate);
        await context.SaveChangesAsync(cancellationToken);

        logger.LogInformation(
            "File with id {FileId} preprocessed. Duration = {Duration}. SampleRate = {SampleRate}",
            @event.FileId,
            @event.DurationSeconds,
            @event.SampleRate);
    }
}
