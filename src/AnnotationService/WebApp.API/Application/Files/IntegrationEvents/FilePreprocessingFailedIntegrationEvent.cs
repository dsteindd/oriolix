using WebApp.API.EventBus;

namespace WebApp.API.Application.Files.IntegrationEvents;

public record FilePreprocessingFailedIntegrationEvent(Guid FileId) : IntegrationEvent;

public class FilePreprocessingFailedIntegrationEventHandler(
    ApplicationDbContext context,
    ILogger<FilePreprocessingFailedIntegrationEventHandler> logger
) : IIntegrationEventHandler<FilePreprocessingFailedIntegrationEvent>
{
    public async Task Handle(FilePreprocessingFailedIntegrationEvent @event, CancellationToken cancellationToken)
    {
        var file = await context.AudioFiles.SingleOrDefaultAsync(f => f.Id == @event.FileId, cancellationToken);
        if (file == null) return;

        logger.LogWarning("Preprocessing of file {FileId} failed. It can be tried again", @event.FileId);

        file.FailPreprocessing();
        await context.SaveChangesAsync(cancellationToken);
    }
}
