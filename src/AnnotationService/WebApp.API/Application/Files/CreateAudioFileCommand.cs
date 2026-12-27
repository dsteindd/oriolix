using WebApp.API.Application.Files.IntegrationEvents;
using WebApp.API.EventBus;
using WebApp.API.Models.AudioFiles;

namespace WebApp.API.Application.Files;

public record CreateAudioFileCommand(
    Guid ProjectId,
    IFormFile Content,
    double? Latitude = null,
    double? Longitude = null,
    DateTime? StartedOn = null
) : IRequest;

public class CreateAudioFileCommandHandler(
    ApplicationDbContext context,
    IUserContextAccessor user,
    IProjectAccess access,
    IVirusScanner virusScanner,
    IAudioFileStorage storage,
    IEventBus eventBus
) : IRequestHandler<CreateAudioFileCommand>
{
    public async Task Handle(CreateAudioFileCommand request, CancellationToken cancellationToken)
    {
        await access.EnsureProjectAsync(request.ProjectId, ProjectPermission.Contribute, cancellationToken);

        // The form file is buffered on disk, so it can be read twice without holding it in memory.
        await using (var scanStream = request.Content.OpenReadStream())
        {
            var scanResult = await virusScanner.ScanFile(scanStream, cancellationToken);
            if (!scanResult.Ok) throw new InvalidCommandException(scanResult.Message!);
        }

        var audioFile = AudioFile.New(
            user.UserId,
            request.ProjectId,
            request.Content.FileName,
            request.Latitude,
            request.Longitude,
            request.StartedOn);

        try
        {
            await using (var content = request.Content.OpenReadStream())
            {
                await storage.SaveAudioFileAsync(content, audioFile.Id, audioFile.Format, cancellationToken);
            }

            context.AudioFiles.Add(audioFile);
            await context.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            storage.DeleteAudioFile(audioFile.Id, audioFile.Format);
            throw;
        }

        await RequestPreprocessing(audioFile);
    }

    /// <summary>
    ///     Without its preprocessing a file never becomes usable, so a failed request takes the upload back.
    ///     This deliberately ignores the request's cancellation: the file is stored already.
    /// </summary>
    private async Task RequestPreprocessing(AudioFile audioFile)
    {
        try
        {
            await eventBus.PublishAsync(new FileUploadedIntegrationEvent(
                audioFile.Id,
                storage.GetAudioFileUri(audioFile.Id, audioFile.Format),
                storage.GetSpectrogramUri(audioFile.Id),
                storage.GetDenoisedAudioFileUri(audioFile.Id, audioFile.Format),
                storage.GetDenoisedSpectrogramUri(audioFile.Id)
            ), CancellationToken.None);
        }
        catch (ServiceUnavailableException)
        {
            context.AudioFiles.Remove(audioFile);
            await context.SaveChangesAsync(CancellationToken.None);
            storage.DeleteAudioFile(audioFile.Id, audioFile.Format);
            throw;
        }
    }
}
