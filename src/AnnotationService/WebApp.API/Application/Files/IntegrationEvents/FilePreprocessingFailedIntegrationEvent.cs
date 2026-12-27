using WebApp.API.EventBus;
using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Files.IntegrationEvents;

public record FilePreprocessingFailedIntegrationEvent(Guid FileId) : IntegrationEvent;

public class FilePreprocessingFailedIntegrationEventHandler(
    ApplicationDbContext context,
    IAudioFileStorage storage,
    ILogger<FilePreprocessingFailedIntegrationEventHandler> logger
) : IIntegrationEventHandler<FilePreprocessingFailedIntegrationEvent>
{
    public async Task Handle(FilePreprocessingFailedIntegrationEvent @event, CancellationToken cancellationToken)
    {
        var file = await context.AudioFiles.SingleOrDefaultAsync(f => f.Id == @event.FileId, cancellationToken);
        if (file == null) return;

        logger.LogWarning("Preprocessing of file {FileId} failed. The file is removed", @event.FileId);

        context.AudioFiles.Remove(file);
        await context.SaveChangesAsync(cancellationToken);
        storage.DeleteAudioFile(file.Id, file.Format);
    }
}
