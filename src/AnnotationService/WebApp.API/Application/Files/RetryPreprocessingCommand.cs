using WebApp.API.Application.Files.IntegrationEvents;
using WebApp.API.EventBus;
using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Files;

public record RetryPreprocessingCommand(Guid FileId) : IRequest;

public class RetryPreprocessingCommandHandler(
    ApplicationDbContext context,
    IProjectAccess access,
    IAudioFileStorage storage,
    IEventBus eventBus,
    PreprocessingSettings settings
) : IRequestHandler<RetryPreprocessingCommand>
{
    public async Task Handle(RetryPreprocessingCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureFileAsync(request.FileId, ProjectPermission.Contribute, cancellationToken);

        var file = await context.AudioFiles
            .Where(f => f.Id == request.FileId)
            .SingleOrNotFoundAsync("File", request.FileId, cancellationToken);

        var isOverdue = !file.IsPreprocessingFinished && file.PreprocessingRequestedOn < settings.OverdueBefore;
        if (!file.HasPreprocessingFailed && !isOverdue)
        {
            throw new InvalidCommandException("Only files that failed or take too long can be processed again");
        }

        // Saved first, because the worker's answer must not be overwritten.
        file.RestartPreprocessing();
        await context.SaveChangesAsync(cancellationToken);

        try
        {
            await eventBus.PublishAsync(FileUploadedIntegrationEvent.For(file, storage), CancellationToken.None);
        }
        catch (ServiceUnavailableException)
        {
            file.FailPreprocessing();
            await context.SaveChangesAsync(CancellationToken.None);
            throw;
        }
    }
}
